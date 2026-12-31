// Cloudflare Pages Function: /api/revision/comentario — agrega un comentario en un segundo del video
import { tablas } from './index.js';
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({ ok: false, error: 'falta la base de datos' }, 500);
  const o = request.headers.get('Origin');
  if (o && o !== new URL(request.url).origin) return json({ ok: false, error: 'origen no permitido' }, 403);
  let j;
  try {
    j = await request.json();
  } catch {
    return json({ ok: false, error: 'datos inválidos' }, 400);
  }
  const id = String(j.id || ''),
    nombre = String(j.nombre || '').trim().slice(0, 60),
    texto = String(j.texto || '').trim().slice(0, 500),
    t = Math.max(0, Math.min(36000, +j.t || 0));
  if (!/^[a-z0-9]{10,40}$/i.test(id) || !nombre || !texto) return json({ ok: false, error: 'faltan el nombre o el comentario' }, 400);
  await tablas(env.DB);
  const r = await env.DB.prepare('SELECT expira, (SELECT COUNT(*) FROM comentario WHERE rev = ?) AS n FROM revision WHERE id = ?').bind(id, id).first();
  if (!r || r.expira < Date.now()) return json({ ok: false, error: 'la revisión no existe o venció' }, 404);
  if (r.n >= 300) return json({ ok: false, error: 'esta revisión ya tiene 300 comentarios' }, 429);
  await env.DB.prepare('INSERT INTO comentario (rev, t, nombre, texto, creado) VALUES (?, ?, ?, ?, ?)').bind(id, t, nombre, texto, Date.now()).run();
  return json({ ok: true });
}
