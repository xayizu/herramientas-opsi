// Cloudflare Pages Function: /api/control — control remoto del modo presentación del Estudio de Mapa.
// POST {accion:'crear'} → código de sesión · POST {s, cmd} desde el celular · GET ?s=&desde= desde el estudio (cada 0,7 s).
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
const CMDS = new Set(['sig', 'ant', 'inicio', 'salir']),
  VIDA = 6 * 3600e3;
const codigo = () => {
  const a = new Uint8Array(6);
  crypto.getRandomValues(a);
  return [...a].map(b => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32]).join('');
};
async function tablas(db) {
  await db.batch([
    db.prepare('CREATE TABLE IF NOT EXISTS control (s TEXT PRIMARY KEY, creado INTEGER)'),
    db.prepare('CREATE TABLE IF NOT EXISTS control_cmd (id INTEGER PRIMARY KEY AUTOINCREMENT, s TEXT NOT NULL, cmd TEXT, creado INTEGER)'),
  ]);
}
export async function onRequest({ request, env }) {
  if (!env.DB) return json({ ok: false, error: 'falta la base de datos' }, 500);
  const o = request.headers.get('Origin');
  if (o && o !== new URL(request.url).origin) return json({ ok: false, error: 'origen no permitido' }, 403);
  const db = env.DB,
    ahora = Date.now();
  await tablas(db);
  if (request.method === 'GET') {
    const q = new URL(request.url).searchParams,
      s = (q.get('s') || '').toUpperCase(),
      desde = Math.max(0, +q.get('desde') || 0);
    const ses = await db.prepare('SELECT creado FROM control WHERE s = ?').bind(s).first();
    if (!ses) return json({ ok: true, cmds: [], fin: true });
    const r = await db.prepare('SELECT id, cmd FROM control_cmd WHERE s = ? AND id > ? ORDER BY id LIMIT 20').bind(s, desde).all();
    return json({ ok: true, cmds: r.results || [], fin: ses.creado + VIDA < ahora });
  }
  if (request.method !== 'POST') return json({ ok: false, error: 'método no permitido' }, 405);
  let j;
  try {
    j = await request.json();
  } catch {
    return json({ ok: false, error: 'datos inválidos' }, 400);
  }
  if (j.accion === 'crear') {
    const s = codigo();
    await db.batch([
      db.prepare('DELETE FROM control_cmd WHERE creado < ?').bind(ahora - VIDA),
      db.prepare('DELETE FROM control WHERE creado < ?').bind(ahora - VIDA),
      db.prepare('INSERT INTO control (s, creado) VALUES (?, ?)').bind(s, ahora),
    ]);
    return json({ ok: true, s });
  }
  const s = String(j.s || '').toUpperCase(),
    cmd = String(j.cmd || '');
  if (!/^[A-Z0-9]{6}$/.test(s) || !CMDS.has(cmd)) return json({ ok: false, error: 'orden inválida' }, 400);
  const ses = await db.prepare('SELECT creado FROM control WHERE s = ?').bind(s).first();
  if (!ses || ses.creado + VIDA < ahora) return json({ ok: false, error: 'la sesión venció: genera otro QR en el estudio' }, 404);
  await db.prepare('INSERT INTO control_cmd (s, cmd, creado) VALUES (?, ?, ?)').bind(s, cmd, ahora).run();
  return json({ ok: true });
}
