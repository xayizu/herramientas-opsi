// Cloudflare Pages Function: /api/biblioteca
// Biblioteca del equipo del Estudio de Mapa (estilos, rótulos, plantillas, calendario, logotipo y escudo) en D1.
// El código de la biblioteca es la llave: quien lo tiene puede leer y actualizar. Solo acepta el mismo origen.
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
const MAX = 1_800_000;
const mismoOrigen = req => {
  const o = req.headers.get('Origin');
  return !o || o === new URL(req.url).origin;
};
const codigo = () => {
  const a = new Uint8Array(15);
  crypto.getRandomValues(a);
  return [...a].map(b => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');
};
async function tabla(db) {
  await db.prepare('CREATE TABLE IF NOT EXISTS biblioteca (code TEXT PRIMARY KEY, kit TEXT NOT NULL, actualizado INTEGER NOT NULL)').run();
}
async function cuerpoKit(req) {
  const t = await req.text();
  if (t.length > MAX) throw new Error('el kit pasa de 1,8 MB (revisa el tamaño del logotipo)');
  const j = JSON.parse(t);
  if (!j?.kit || j.kit.tipo !== 'kit-estudio-mapa') throw new Error('no es un kit del estudio');
  return JSON.stringify(j.kit);
}
export async function onRequest({ request, env }) {
  if (!env.DB) return json({ ok: false, error: 'falta la base de datos' }, 500);
  if (!mismoOrigen(request)) return json({ ok: false, error: 'origen no permitido' }, 403);
  const db = env.DB,
    c = new URL(request.url).searchParams.get('c') || '';
  try {
    await tabla(db);
    if (request.method === 'GET') {
      if (!/^[a-z0-9]{12,40}$/i.test(c)) return json({ ok: false, error: 'código inválido' }, 400);
      const r = await db.prepare('SELECT kit, actualizado FROM biblioteca WHERE code = ?').bind(c).first();
      if (!r) return json({ ok: false, error: 'no existe esa biblioteca' }, 404);
      return json({ ok: true, kit: JSON.parse(r.kit), actualizado: r.actualizado });
    }
    if (request.method === 'POST') {
      const kit = await cuerpoKit(request),
        code = codigo();
      await db.prepare('INSERT INTO biblioteca (code, kit, actualizado) VALUES (?, ?, ?)').bind(code, kit, Date.now()).run();
      return json({ ok: true, code });
    }
    if (request.method === 'PUT') {
      if (!/^[a-z0-9]{12,40}$/i.test(c)) return json({ ok: false, error: 'código inválido' }, 400);
      const kit = await cuerpoKit(request),
        r = await db.prepare('UPDATE biblioteca SET kit = ?, actualizado = ? WHERE code = ?').bind(kit, Date.now(), c).run();
      if (!r.meta.changes) return json({ ok: false, error: 'no existe esa biblioteca' }, 404);
      return json({ ok: true });
    }
    return json({ ok: false, error: 'método no permitido' }, 405);
  } catch (e) {
    return json({ ok: false, error: e.message || 'error' }, 400);
  }
}
