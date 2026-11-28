// Reserva pública. Toda a validação de negócio acontece no PostgreSQL
// (função book_appointment, transacional e com lock por dia). Aqui ficam:
// CORS, rate limiting, validação de formato e tradução de erros.
import {
  adminClient,
  clientKey,
  corsHeaders,
  isRealDate,
  json,
  readJson,
  TIME_RE,
  UUID_RE,
  withinRateLimit,
} from '../_shared/http.ts';

// Mensagens estáveis lançadas pelo banco -> status HTTP
const BUSINESS_ERRORS: Record<string, number> = {
  invalid_name: 400,
  invalid_phone: 400,
  invalid_slot: 400,
  not_configured: 409,
  service_unavailable: 409,
  daily_limit: 409,
  duplicate_booking: 409,
  slot_unavailable: 409,
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders(req) });
  if (req.method !== 'POST') return json(req, { error: 'method_not_allowed' }, 405);

  try {
    const db = adminClient();

    // No máximo 5 tentativas a cada 10 minutos por visitante.
    if (!(await withinRateLimit(db, await clientKey(req, 'book'), 5, 600))) {
      return json(req, { error: 'rate_limited' }, 429);
    }

    const body = await readJson(req);
    if (
      !body ||
      typeof body.service_id !== 'string' || !UUID_RE.test(body.service_id) ||
      !isRealDate(body.date) ||
      typeof body.time !== 'string' || !TIME_RE.test(body.time) ||
      typeof body.name !== 'string' || body.name.length > 120 ||
      typeof body.phone !== 'string' || body.phone.length > 30 ||
      body.consent !== true // LGPD: ciência da finalidade do tratamento
    ) {
      return json(req, { error: 'invalid_request' }, 400);
    }

    const { data, error } = await db.rpc('book_appointment', {
      p_service_id: body.service_id,
      p_date: body.date,
      p_start: body.time,
      p_name: body.name,
      p_phone: body.phone,
    });

    if (error) {
      const known = error.message in BUSINESS_ERRORS ? error.message : null;
      if (known) return json(req, { error: known }, BUSINESS_ERRORS[known]);
      throw error;
    }

    const row = Array.isArray(data) ? data[0] : data;
    return json(
      req,
      {
        appointment: {
          id: row.id,
          date: row.appointment_date,
          start_time: String(row.start_time).slice(0, 5),
          end_time: String(row.end_time).slice(0, 5),
          service_name: row.service_name,
          status: row.status,
        },
      },
      201,
    );
  } catch (err) {
    // Nada de detalhes internos para o cliente.
    console.error('book-appointment failed', err instanceof Error ? err.message : err);
    return json(req, { error: 'internal_error' }, 500);
  }
});
