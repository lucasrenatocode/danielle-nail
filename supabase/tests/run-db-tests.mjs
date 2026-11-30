// Testes de banco: sobem um PostgreSQL real (embedded), aplicam as migrations
// e verificam regras de reserva, concorrência e RLS.
//
//   npm run test:db
//
// Observação: o Postgres se recusa a rodar como root. Em ambientes root (ex.: containers)
// execute com um usuário comum: `runuser -u <usuario> -- npm run test:db`.
import EmbeddedPostgres from 'embedded-postgres';
import pg from 'pg';
import { readFileSync, readdirSync, mkdtempSync, rmSync, chownSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const PORT = 54329;
const dataDir = mkdtempSync(join(tmpdir(), 'dn-pg-'));

// O PostgreSQL se recusa a rodar como root. Em contêineres rodando como root, o
// embedded-postgres usa o usuário "postgres"; a pasta temporária precisa ser dele.
if (typeof process.getuid === 'function' && process.getuid() === 0) {
  try {
    const uid = Number(execSync('id -u postgres').toString().trim());
    const gid = Number(execSync('id -g postgres').toString().trim());
    chownSync(dataDir, uid, gid);
  } catch {
    /* sem usuário "postgres": segue e deixa o erro original aparecer */
  }
}

const server = new EmbeddedPostgres({
  databaseDir: dataDir,
  user: 'postgres',
  password: 'postgres',
  port: PORT,
  persistent: false,
});

const results = [];
let failed = 0;
async function test(name, fn) {
  try {
    await fn();
    results.push(`  ✓ ${name}`);
  } catch (err) {
    failed++;
    results.push(`  ✗ ${name}\n      ${err.message}`);
  }
}
function assert(cond, msg) {
  if (!cond) throw new Error(msg ?? 'assertion failed');
}
function eq(actual, expected, msg) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(`${msg ?? 'not equal'}: esperado ${JSON.stringify(expected)}, recebido ${JSON.stringify(actual)}`);
  }
}

let pool;

/** Executa fn dentro de uma transação com o papel (e usuário JWT) informados. */
async function as(role, sub, fn, { commit = true } = {}) {
  const c = await pool.connect();
  try {
    await c.query('begin');
    await c.query(`set local role ${role}`);
    await c.query(`select set_config('request.jwt.claim.sub', $1, true)`, [sub ?? '']);
    const out = await fn(c);
    await c.query(commit ? 'commit' : 'rollback');
    return out;
  } catch (e) {
    await c.query('rollback').catch(() => {});
    throw e;
  } finally {
    c.release();
  }
}
const asService = (fn) => as('service_role', null, fn);

async function book(serviceId, date, time, name, phone) {
  return asService((c) =>
    c.query('select * from public.book_appointment($1,$2,$3,$4,$5)', [serviceId, date, time, name, phone]),
  );
}
async function bookErr(...args) {
  try {
    await book(...args);
    return null;
  } catch (e) {
    return e.message;
  }
}
async function slots(serviceId, date) {
  const r = await asService((c) => c.query('select t::text from public.get_available_slots($1,$2) t', [serviceId, date]));
  return r.rows.map((x) => x.t.slice(0, 5));
}

let phoneSeq = 0;
const phone = () => `81988${String(100000 + ++phoneSeq).slice(-6)}`; // 11 dígitos, 3º dígito 9

try {
  await server.initialise();
  await server.start();
  await server.createDatabase('dn_test');

  const admin = new pg.Client({ host: 'localhost', port: PORT, user: 'postgres', password: 'postgres', database: 'dn_test' });
  await admin.connect();
  await admin.query(readFileSync(join(here, 'stubs.sql'), 'utf8'));
  for (const f of readdirSync(join(root, 'migrations')).sort()) {
    await admin.query(readFileSync(join(root, 'migrations', f), 'utf8'));
  }
  pool = new pg.Pool({ host: 'localhost', port: PORT, user: 'postgres', password: 'postgres', database: 'dn_test', max: 24 });

  const q = async (sql, params) => (await admin.query(sql, params)).rows;
  const [{ today }] = await q(`select ((now() at time zone 'America/Recife')::date)::text as today`);
  const day = async (n) => (await q(`select ($1::date + $2::int)::text as d`, [today, n]))[0].d;

  const [{ id: adminId }] = await q(`insert into auth.users (email) values ('danielle@example.com') returning id`);
  const [{ id: strangerId }] = await q(`insert into auth.users (email) values ('outra@example.com') returning id`);
  await q(`insert into public.profiles (id, role) values ($1, 'admin')`, [adminId]);

  const [{ id: svc60 }] = await q(
    `insert into public.services (name, duration_minutes, application_price) values ('Serviço 60', 60, 100) returning id`,
  );
  const [{ id: svc30 }] = await q(
    `insert into public.services (name, duration_minutes) values ('Serviço 30', 30) returning id`,
  );
  const [{ id: svc120 }] = await q(
    `insert into public.services (name, duration_minutes) values ('Serviço 120', 120) returning id`,
  );
  const [{ id: svcNoDuration }] = await q(`insert into public.services (name) values ('Sem duração') returning id`);
  const [{ id: svcInactive }] = await q(
    `insert into public.services (name, duration_minutes, active) values ('Inativo', 60, false) returning id`,
  );

  // ------------------------------------------------------------------ configuração
  await test('agenda não configurada: nenhum horário é oferecido e a reserva é recusada', async () => {
    const d = await day(2);
    eq(await slots(svc60, d), [], 'slots');
    eq(await bookErr(svc60, d, '10:00', 'Maria Souza', phone()), 'not_configured');
    const win = await asService((c) => c.query('select * from public.get_booking_window()'));
    eq(win.rows[0].configured, false);
  });

  await q(
    `update public.business_settings
        set opening_time='09:00', closing_time='18:00', business_days='{0,1,2,3,4,5,6}',
            slot_step_minutes=30, buffer_minutes=0, min_notice_minutes=0`,
  );

  await test('limite diário no banco não aceita mais que 10', async () => {
    let err = null;
    try {
      await q(`update public.business_settings set max_daily_appointments = 11`);
    } catch (e) {
      err = e.message;
    }
    assert(err && /check/i.test(err), `esperava violação de check, veio: ${err}`);
  });

  // ------------------------------------------------------------------ disponibilidade
  await test('horários respeitam abertura/fechamento e duração do serviço', async () => {
    const s = await slots(svc60, await day(3));
    eq(s[0], '09:00');
    eq(s[s.length - 1], '17:00', 'último início de 60min antes das 18:00');
    const s30 = await slots(svc30, await day(3));
    eq(s30[s30.length - 1], '17:30');
  });

  await test('serviço inativo ou sem duração não gera horários nem reserva', async () => {
    const d = await day(3);
    eq(await slots(svcInactive, d), []);
    eq(await slots(svcNoDuration, d), []);
    eq(await bookErr(svcInactive, d, '10:00', 'Maria Souza', phone()), 'service_unavailable');
    eq(await bookErr(svcNoDuration, d, '10:00', 'Maria Souza', phone()), 'service_unavailable');
  });

  await test('datas passadas e horários que já passaram são recusados', async () => {
    eq(await slots(svc60, await day(-1)), []);
    eq(await bookErr(svc60, await day(-1), '10:00', 'Maria Souza', phone()), 'slot_unavailable');
    // hoje às 09:00 só é válido se ainda não passou — em qualquer caso 00:00 nunca é oferecido
    const todays = await slots(svc60, today);
    assert(!todays.includes('00:00'));
    const [{ now_local }] = await q(`select to_char(now() at time zone 'America/Recife', 'HH24:MI') as now_local`);
    assert(todays.every((t) => t >= now_local), 'nenhum slot de hoje pode ser anterior a agora');
  });

  await test('dias fora do funcionamento, datas bloqueadas e horários bloqueados', async () => {
    const d = await day(5);
    const [{ dow }] = await q(`select extract(dow from $1::date)::int as dow`, [d]);

    await q(`update public.business_settings set business_days = array_remove('{0,1,2,3,4,5,6}'::smallint[], $1::smallint)`, [dow]);
    eq(await slots(svc60, d), [], 'dia fechado');
    eq(await bookErr(svc60, d, '10:00', 'Maria Souza', phone()), 'slot_unavailable');
    await q(`update public.business_settings set business_days = '{0,1,2,3,4,5,6}'`);

    await q(`insert into public.blocked_dates (blocked_date) values ($1)`, [d]);
    eq(await slots(svc60, d), [], 'data bloqueada');
    eq(await bookErr(svc60, d, '10:00', 'Maria Souza', phone()), 'slot_unavailable');
    await q(`delete from public.blocked_dates`);

    await q(`insert into public.blocked_times (blocked_date, start_time, end_time) values ($1,'12:00','14:00')`, [d]);
    const s = await slots(svc60, d);
    assert(!s.includes('12:00') && !s.includes('12:30') && !s.includes('13:00') && !s.includes('13:30'), 'bloqueio 12–14 invade slots');
    assert(!s.includes('11:30'), '11:30+60min invade o bloqueio');
    assert(s.includes('11:00') && s.includes('14:00'), '11:00 e 14:00 continuam livres');
    eq(await bookErr(svc60, d, '12:30', 'Maria Souza', phone()), 'slot_unavailable');
    await q(`delete from public.blocked_times`);
  });

  // ------------------------------------------------------------------ reserva
  const D1 = await day(7);
  await test('reserva válida grava e o horário deixa de ser oferecido', async () => {
    const r = await book(svc60, D1, '09:00', '  Maria  Souza ', '(81) 98588-4202');
    eq(r.rows[0].start_time, '09:00:00');
    eq(r.rows[0].end_time, '10:00:00');
    eq(r.rows[0].status, 'pending');
    const stored = await q(`select customer_name, customer_phone from public.appointments`);
    eq(stored[0].customer_phone, '81985884202', 'telefone normalizado');
    eq(stored[0].customer_name, 'Maria  Souza', 'nome com trim');
    const s = await slots(svc60, D1);
    assert(!s.includes('09:00') && !s.includes('09:30'), '09:00 e 09:30 (sobreposto) somem');
    assert(s.includes('10:00'), '10:00 continua livre');
  });

  await test('entradas inválidas são recusadas pelo banco', async () => {
    eq(await bookErr(svc60, D1, '11:00', 'Maria', phone()), 'invalid_name', 'nome sem sobrenome');
    eq(await bookErr(svc60, D1, '11:00', 'Ma', phone()), 'invalid_name');
    eq(await bookErr(svc60, D1, '11:00', 'Maria Souza', '12345'), 'invalid_phone');
    eq(await bookErr(svc60, D1, '11:00', 'Maria Souza', '8198558420a'), 'invalid_phone');
    eq(await bookErr(svc60, D1, '11:15', 'Maria Souza', phone()), 'slot_unavailable', 'fora da grade de 30 min');
    eq(await bookErr(svc60, D1, '09:00', 'Ana Paula', phone()), 'slot_unavailable', 'mesmo horário');
    eq(await bookErr(svc60, D1, '09:30', 'Ana Paula', phone()), 'slot_unavailable', 'sobreposição parcial');
    const [{ n }] = await q(`select count(*)::int as n from public.appointments`);
    eq(n, 1, 'nada extra foi gravado');
  });

  await test('mesma cliente não agenda duas vezes no mesmo dia (duplicado)', async () => {
    eq(await bookErr(svc60, D1, '15:00', 'Maria Souza', '81985884202'), 'duplicate_booking');
    eq(await bookErr(svc60, D1, '15:00', 'Maria Souza', '+55 81 98588-4202'), 'duplicate_booking', 'com +55');
  });

  await test('intervalo entre atendimentos (buffer) é respeitado', async () => {
    await q(`update public.business_settings set buffer_minutes = 30`);
    const s = await slots(svc60, D1);
    assert(!s.includes('10:00'), 'buffer: 10:00 colide com 09:00–10:00 + 30');
    assert(s.includes('10:30'), '10:30 livre');
    await q(`update public.business_settings set buffer_minutes = 0`);
  });

  await test('pausa do almoço: nenhum horário invade a pausa e a contagem recomeça depois dela', async () => {
    await q(`update public.business_settings
                set opening_time='08:00', closing_time='21:00', break_start='12:00', break_end='13:00',
                    slot_step_minutes=120`);
    const D = await day(20);
    const s = await slots(svc120, D);
    eq(s, ['08:00', '10:00', '13:00', '15:00', '17:00', '19:00'], 'horários com almoço');
    eq(await bookErr(svc120, D, '12:00', 'Maria Souza', phone()), 'slot_unavailable', '12:00 invade o almoço');
    eq(await bookErr(svc120, D, '11:00', 'Maria Souza', phone()), 'slot_unavailable', '11:00 invade o almoço');
    eq(await bookErr(svc120, D, '13:00', 'Maria Souza', phone()), null, '13:00 é válido');
    // pausa inválida: só início, ou fim antes do início
    let e1 = null;
    try { await q(`update public.business_settings set break_end = null`); } catch (e) { e1 = e.message; }
    assert(e1 && /check/i.test(e1), 'pausa incompleta deve ser barrada');
    await q(`update public.business_settings set break_start=null, break_end=null, opening_time='09:00', closing_time='18:00', slot_step_minutes=30`);
  });

  // ------------------------------------------------------------------ concorrência
  await test('CONCORRÊNCIA: 16 pedidos simultâneos para o mesmo horário → só 1 reserva', async () => {
    const D = await day(8);
    const outcomes = await Promise.all(
      Array.from({ length: 16 }, (_, i) => bookErr(svc60, D, '10:00', `Cliente Numero${i}`, phone())),
    );
    const ok = outcomes.filter((o) => o === null).length;
    eq(ok, 1, `reservas aceitas (resultados: ${[...new Set(outcomes)].join(', ')})`);
    assert(outcomes.filter((o) => o !== null).every((o) => ['slot_unavailable', 'daily_limit'].includes(o)));
    const [{ n }] = await q(`select count(*)::int as n from public.appointments where appointment_date=$1`, [D]);
    eq(n, 1);
  });

  await test('CONCORRÊNCIA: 20 pedidos simultâneos em horários diferentes → no máximo 6 no dia', async () => {
    const D = await day(9);
    const times = [];
    for (let h = 9; h < 18; h++) {
      times.push(`${String(h).padStart(2, '0')}:00`, `${String(h).padStart(2, '0')}:30`);
    }
    const outcomes = await Promise.all(times.slice(0, 18).map((t, i) => bookErr(svc30, D, t, `Cliente Dia${i}`, phone())));
    const ok = outcomes.filter((o) => o === null).length;
    eq(ok, 6, 'exatamente 6 aceitas');
    eq(outcomes.filter((o) => o === 'daily_limit').length, 12, 'o resto recebe daily_limit');
    const [{ n }] = await q(`select count(*)::int as n from public.appointments where appointment_date=$1 and status<>'cancelled'`, [D]);
    eq(n, 6);
    eq(await slots(svc30, D), [], 'dia lotado some da disponibilidade');
    const dates = await asService((c) => c.query('select d::text from public.get_available_dates($1,$2,$3) d', [svc30, D, D]));
    eq(dates.rows.length, 0, 'get_available_dates não lista o dia lotado');
  });

  await test('sétima reserva é recusada mesmo com horários livres (sequencial)', async () => {
    const D = await day(10);
    for (let i = 0; i < 6; i++) {
      const err = await bookErr(svc30, D, `${String(9 + i).padStart(2, '0')}:00`, `Cliente Seq${i}`, phone());
      eq(err, null);
    }
    eq(await bookErr(svc30, D, '16:00', 'Cliente Sete', phone()), 'daily_limit');
  });

  await test('cancelar libera vaga e horário', async () => {
    const D = await day(10);
    await q(`update public.appointments set status='cancelled' where appointment_date=$1 and start_time='09:00'`, [D]);
    assert((await slots(svc30, D)).includes('09:00'), 'horário cancelado volta');
    eq(await bookErr(svc30, D, '16:00', 'Cliente Sete', phone()), null, 'vaga liberada');
  });

  await test('exclusion constraint barra sobreposição mesmo por INSERT direto (sem a função)', async () => {
    const D = await day(11);
    await book(svc60, D, '09:00', 'Maria Souza', phone());
    let err = null;
    try {
      await q(
        `insert into public.appointments (customer_name, customer_phone, service_id, appointment_date, start_time, end_time)
         values ('Fulana Teste', '81977770000', $1, $2, '09:30', '10:30')`,
        [svc60, D],
      );
    } catch (e) {
      err = e.message;
    }
    assert(err && /appointments_no_overlap|conflicting key/i.test(err), `esperava violação de exclusão, veio: ${err}`);
  });

  // ------------------------------------------------------------------ RLS e permissões
  await test('RLS: visitante anônimo não lê nem escreve agendamentos', async () => {
    let denied = 0;
    for (const sql of [
      'select * from public.appointments',
      `insert into public.appointments (customer_name, customer_phone, service_id, appointment_date, start_time, end_time) values ('Fulano Teste','81977770000','${svc60}','${D1}','16:00','17:00')`,
      'select * from public.business_settings',
      'select * from public.profiles',
      'select * from public.rate_limits',
    ]) {
      try {
        await as('anon', null, (c) => c.query(sql));
      } catch (e) {
        if (/permission denied/i.test(e.message)) denied++;
      }
    }
    eq(denied, 5, 'todas as 5 operações devem ser negadas');
  });

  await test('RLS: visitante vê só serviços ativos e não consegue alterar preços', async () => {
    const r = await as('anon', null, (c) => c.query('select name from public.services order by name'));
    assert(!r.rows.some((x) => x.name === 'Inativo'), 'inativo não aparece');
    assert(r.rows.length === 4, `4 serviços ativos, vieram ${r.rows.length}`);
    let err = null;
    try {
      await as('anon', null, (c) => c.query(`update public.services set application_price = 1`));
    } catch (e) {
      err = e.message;
    }
    assert(err && /permission denied/i.test(err), 'anon não atualiza serviços');
  });

  await test('RLS: visitante não executa book_appointment nem funções de disponibilidade direto', async () => {
    let denied = 0;
    for (const sql of [
      `select * from public.book_appointment('${svc60}','${D1}','16:00','Maria Souza','81988880000')`,
      `select * from public.get_available_slots('${svc60}','${D1}')`,
      `select public.rate_limit_hit('x', 1, 60)`,
      `select * from public.admin_available_slots('${svc60}','${D1}')`,
    ]) {
      try {
        await as('anon', null, (c) => c.query(sql));
      } catch (e) {
        if (/permission denied/i.test(e.message)) denied++;
      }
    }
    eq(denied, 4);
  });

  await test('RLS: usuária logada que NÃO é admin não enxerga agendamentos nem altera nada', async () => {
    const r = await as('authenticated', strangerId, (c) => c.query('select * from public.appointments'));
    eq(r.rows.length, 0, 'zero linhas visíveis');
    const u = await as('authenticated', strangerId, (c) => c.query(`update public.appointments set status='confirmed'`));
    eq(u.rowCount, 0, 'nenhuma linha atualizada');
    const s = await as('authenticated', strangerId, (c) => c.query(`update public.services set application_price = 1`));
    eq(s.rowCount, 0, 'serviços intactos');
    let err = null;
    try {
      await as('authenticated', strangerId, (c) =>
        c.query(`select * from public.admin_reschedule_appointment(gen_random_uuid(), '${D1}', '10:00')`),
      );
    } catch (e) {
      err = e.message;
    }
    eq(err, 'forbidden');
  });

  await test('admin: lê agendamentos, confirma, cancela e não reativa', async () => {
    const list = await as('authenticated', adminId, (c) => c.query('select * from public.appointments'));
    assert(list.rows.length > 5, 'admin enxerga as reservas');
    const target = list.rows.find((r) => r.status === 'pending');
    const c1 = await as('authenticated', adminId, (c) =>
      c.query(`update public.appointments set status='confirmed' where id=$1 returning status`, [target.id]),
    );
    eq(c1.rows[0].status, 'confirmed');
    await as('authenticated', adminId, (c) => c.query(`update public.appointments set status='cancelled' where id=$1`, [target.id]));
    let err = null;
    try {
      await as('authenticated', adminId, (c) => c.query(`update public.appointments set status='pending' where id=$1`, [target.id]));
    } catch (e) {
      err = e.message;
    }
    eq(err, 'cannot_reactivate');
  });

  await test('admin: não consegue mudar horário/dados por UPDATE direto', async () => {
    const [row] = await q(`select id from public.appointments where status='pending' limit 1`);
    for (const sql of [
      `update public.appointments set start_time='16:00' where id=$1`,
      `update public.appointments set customer_phone='81911112222' where id=$1`,
    ]) {
      let err = null;
      try {
        await as('authenticated', adminId, (c) => c.query(sql, [row.id]));
      } catch (e) {
        err = e.message;
      }
      assert(err && /permission denied/i.test(err), `UPDATE direto deveria ser negado: ${sql}`);
    }
  });

  await test('admin: reagenda com validação (conflito recusado, horário livre aceito)', async () => {
    const D = await day(12);
    const a = (await book(svc60, D, '09:00', 'Cliente Alfa', phone())).rows[0];
    await book(svc60, D, '11:00', 'Cliente Beta', phone());

    let err = null;
    try {
      await as('authenticated', adminId, (c) =>
        c.query(`select * from public.admin_reschedule_appointment($1,$2,'10:30')`, [a.id, D]),
      );
    } catch (e) {
      err = e.message;
    }
    eq(err, 'slot_unavailable', 'sobrepõe 11:00');

    const free = await as('authenticated', adminId, (c) =>
      c.query(`select t::text from public.admin_available_slots($1,$2,$3) t`, [svc60, D, a.id]),
    );
    assert(free.rows.some((r) => r.t.startsWith('09:00')), 'o próprio horário aparece como livre ao reagendar');

    const ok = await as('authenticated', adminId, (c) =>
      c.query(`select * from public.admin_reschedule_appointment($1,$2,'14:00')`, [a.id, D]),
    );
    eq(ok.rows[0].start_time, '14:00:00');
    eq(ok.rows[0].end_time, '15:00:00');
  });

  await test('rate limit: 3 chamadas passam, a 4ª é barrada', async () => {
    const key = `teste:${Date.now()}`;
    const res = [];
    for (let i = 0; i < 4; i++) {
      const r = await asService((c) => c.query('select public.rate_limit_hit($1, 3, 60) as ok', [key]));
      res.push(r.rows[0].ok);
    }
    eq(res, [true, true, true, false]);
  });

  await pool.end();
  await admin.end();
} catch (err) {
  failed++;
  results.push(`  ✗ falha na infraestrutura de teste: ${err.stack ?? err.message}`);
} finally {
  await server.stop().catch(() => {});
  rmSync(dataDir, { recursive: true, force: true });
}

console.log('\nTestes de banco (PostgreSQL real)\n' + results.join('\n'));
console.log(failed ? `\n${failed} falha(s)\n` : '\nTodos os testes passaram\n');
process.exit(failed ? 1 : 0);
