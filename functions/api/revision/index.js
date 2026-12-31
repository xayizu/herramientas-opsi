// Cloudflare Pages Function: /api/revision
// POST (multipart: video + meta) guarda un video de revisión por 30 días (KV) y devuelve su id.
// GET ?id= devuelve los datos y los comentarios (D1).
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
const DIAS = 30,
  MAXV = 24_000_000;
const mismoOrigen = req => {
  const o = req.headers.get('Origin');
  return !o || o === new URL(req.url).origin;
};
const nuevoId = () => {
  const a = new Uint8Array(12);
  crypto.getRandomValues(a);
  return [...a].map(b => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');
};
export async function tablas(db) {
  await db.batch([
    db.prepare('CREATE TABLE IF NOT EXISTS revision (id TEXT PRIMARY KEY, titulo TEXT, dur REAL, creado INTEGER, expira INTEGER)'),
    db.prepare('CREATE TABLE IF NOT EXISTS comentario (id INTEGER PRIMARY KEY AUTOINCREMENT, rev TEXT NOT NULL, t REAL, nombre TEXT, texto TEXT, creado INTEGER)'),
    db.prepare('CREATE INDEX IF NOT EXISTS comentario_rev ON comentario (rev)'),
  ]);
}
export async function onRequestPost({ request, env }) {
  if (!env.DB || !env.REVISION) return json({ ok: false, error: 'faltan la base de datos o el almacén' }, 500);
  if (!mismoOrigen(request)) return json({ ok: false, error: 'origen no permitido' }, 403);
  const largo = +(request.headers.get('Content-Length') || 0);
  if (largo > MAXV + 200_000) return json({ ok: false, error: 'el video pasa de 24 MB' }, 413);
  let fd;
  try {
    fd = await request.formData();
  } catch {
    return json({ ok: false, error: 'formulario inválido' }, 400);
  }
  const v = fd.get('video');
  if (!v || typeof v === 'string' || !/^video\//.test(v.type || 'video/mp4')) return json({ ok: false, error: 'falta el video' }, 400);
  if (v.size > MAXV) return json({ ok: false, error: 'el video pasa de 24 MB' }, 413);
  let meta = {};
  try {
    meta = JSON.parse(fd.get('meta') || '{}');
  } catch {}
  const id = nuevoId(),
    ahora = Date.now(),
    expira = ahora + DIAS * 864e5;
  await tablas(env.DB);
  await env.REVISION.put('v:' + id, await v.arrayBuffer(), { expirationTtl: DIAS * 86400, metadata: { tipo: v.type || 'video/mp4' } });
  await env.DB.prepare('INSERT INTO revision (id, titulo, dur, creado, expira) VALUES (?, ?, ?, ?, ?)')
    .bind(id, String(meta.titulo || '').slice(0, 160), +meta.dur || 0, ahora, expira)
    .run();
  // limpieza ocasional de revisiones vencidas
  if (Math.random() < 0.1) {
    await env.DB.batch([
      env.DB.prepare('DELETE FROM comentario WHERE rev IN (SELECT id FROM revision WHERE expira < ?)').bind(ahora),
      env.DB.prepare('DELETE FROM revision WHERE expira < ?').bind(ahora),
    ]);
  }
  return json({ ok: true, id, expira });
}
export async function onRequestGet({ request, env }) {
  if (!env.DB) return json({ ok: false, error: 'falta la base de datos' }, 500);
  const id = new URL(request.url).searchParams.get('id') || '';
  if (!/^[a-z0-9]{10,40}$/i.test(id)) return json({ ok: false, error: 'id inválido' }, 400);
  await tablas(env.DB);
  const r = await env.DB.prepare('SELECT * FROM revision WHERE id = ?').bind(id).first();
  if (!r || r.expira < Date.now()) return json({ ok: false, error: 'no existe o venció' }, 404);
  const c = await env.DB.prepare('SELECT id, t, nombre, texto, creado FROM comentario WHERE rev = ? ORDER BY t, id LIMIT 300').bind(id).all();
  return json({ ok: true, ...r, comentarios: c.results || [] });
}
