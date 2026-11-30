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
    const body = await readJson(req);
    if (!body) return json(req, { error: 'invalid_request' }, 400);

    // Aquecimento: o site chama isto ao abrir a página para a função já estar "acordada"
    // quando a cliente clicar em agendar. Não toca no banco.
    if (body.action === 'ping') return json(req, { ok: true });

    if (typeof body.service_id !== 'string' || !UUID_RE.test(body.service_id)) {
      return json(req, { error: 'invalid_request' }, 400);
    }
    const serviceId = body.service_id;

    const db = adminClient();

    // As consultas ao banco saem TODAS ao mesmo tempo (limite de uso, janela da agenda e a
    // consulta principal): custa uma ida ao banco em vez de três em sequência.
    let main;
    if (body.action === 'dates') {
      if (!isRealDate(body.from) || !isRealDate(body.to)) return json(req, { error: 'invalid_request' }, 400);
      main = db.rpc('get_available_dates', { p_service_id: serviceId, p_from: body.from, p_to: body.to });
    } else if (body.action === 'slots') {
      if (!isRealDate(body.date)) return json(req, { error: 'invalid_request' }, 400);
      main = db.rpc('get_available_slots', { p_service_id: serviceId, p_date: body.date });
    } else {
      return json(req, { error: 'invalid_request' }, 400);
    }

    const [allowed, win, result] = await Promise.all([
      // 90 consultas por minuto por visitante é muito acima do uso legítimo.
      clientKey(req, 'availability').then((k) => withinRateLimit(db, k, 90, 60)),
      db.rpc('get_booking_window'),
      main,
    ]);

    if (!allowed) return json(req, { error: 'rate_limited' }, 429);
    if (win.error) throw win.error;
    const window = Array.isArray(win.data) ? win.data[0] : win.data;
    if (!window) return json(req, { error: 'not_configured' }, 409);
    if (result.error) throw result.error;

    if (body.action === 'dates') {
      return json(req, {
        dates: result.data ?? [],
        configured: window.configured,
        today: window.today_local,
        horizon_end: window.horizon_end,
      });
    }

    // "14:30:00" -> "14:30"
    const slots = ((result.data ?? []) as string[]).map((t) => t.slice(0, 5));
    return json(req, { slots });
  } catch (err) {
    console.error('availability failed', err instanceof Error ? err.message : err);
    return json(req, { error: 'internal_error' }, 500);
  }
});
