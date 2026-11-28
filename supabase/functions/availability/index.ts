// Disponibilidade pública: datas livres e horários livres.
// A resposta nunca contém dados de clientes — somente datas e horários.
import {
  adminClient,
  clientKey,
  corsHeaders,
  isRealDate,
  json,
  readJson,
  UUID_RE,
  withinRateLimit,
} from '../_shared/http.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders(req) });
  if (req.method !== 'POST') return json(req, { error: 'method_not_allowed' }, 405);

  try {
    const db = adminClient();

    // 90 consultas por minuto por visitante é muito acima do uso legítimo.
    if (!(await withinRateLimit(db, await clientKey(req, 'availability'), 90, 60))) {
      return json(req, { error: 'rate_limited' }, 429);
    }

    const body = await readJson(req);
    if (!body || typeof body.service_id !== 'string' || !UUID_RE.test(body.service_id)) {
      return json(req, { error: 'invalid_request' }, 400);
    }
    const serviceId = body.service_id;

    const { data: win, error: winError } = await db.rpc('get_booking_window');
    if (winError) throw winError;
    const window = Array.isArray(win) ? win[0] : win;
    if (!window) return json(req, { error: 'not_configured' }, 409);

    if (body.action === 'dates') {
      if (!isRealDate(body.from) || !isRealDate(body.to)) {
        return json(req, { error: 'invalid_request' }, 400);
      }
      const { data, error } = await db.rpc('get_available_dates', {
        p_service_id: serviceId,
        p_from: body.from,
        p_to: body.to,
      });
      if (error) throw error;
      return json(req, {
        dates: data ?? [],
        configured: window.configured,
        today: window.today_local,
        horizon_end: window.horizon_end,
      });
    }

    if (body.action === 'slots') {
      if (!isRealDate(body.date)) return json(req, { error: 'invalid_request' }, 400);
      const { data, error } = await db.rpc('get_available_slots', {
        p_service_id: serviceId,
        p_date: body.date,
      });
      if (error) throw error;
      // "14:30:00" -> "14:30"
      const slots = ((data ?? []) as string[]).map((t) => t.slice(0, 5));
      return json(req, { slots });
    }

    return json(req, { error: 'invalid_request' }, 400);
  } catch (err) {
    console.error('availability failed', err instanceof Error ? err.message : err);
    return json(req, { error: 'internal_error' }, 500);
  }
});
