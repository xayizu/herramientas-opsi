// Cloudflare Pages Function: /api/noticia?url=…
// Lee una noticia de ejercitoecuatoriano.mil.ec (solo ese dominio) y devuelve título, fecha, resumen y texto,
// para que el Estudio de Mapa arme la pieza.
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
const texto = h =>
  h
    .replace(/<(script|style|noscript)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6])>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n))
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n\n')
    .trim();
const meta = (h, p) => {
  const m = h.match(new RegExp(`<meta[^>]+(?:property|name)=["']${p}["'][^>]*content=["']([^"']*)["']`, 'i')) || h.match(new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${p}["']`, 'i'));
  return m ? texto(m[1]) : '';
};
export async function onRequestGet({ request }) {
  const u = new URL(request.url).searchParams.get('url') || '';
  let p;
  try {
    p = new URL(u);
  } catch {
    return json({ ok: false, error: 'enlace inválido' }, 400);
  }
  if (p.protocol !== 'https:' && p.protocol !== 'http:') return json({ ok: false, error: 'enlace inválido' }, 400);
  if (!/^(www\.)?ejercitoecuatoriano\.mil\.ec$/i.test(p.hostname)) return json({ ok: false, error: 'solo noticias de ejercitoecuatoriano.mil.ec' }, 403);
  const c = new AbortController(),
    t = setTimeout(() => c.abort(), 8000);
  let r;
  try {
    r = await fetch(p.toString(), { redirect: 'follow', signal: c.signal, headers: { 'User-Agent': 'Mozilla/5.0 (compatible; OpsicEstudioMapa/1.0)', Accept: 'text/html' } });
  } catch (e) {
    return json({ ok: false, error: 'el sitio no respondió' }, 502);
  } finally {
    clearTimeout(t);
  }
  if (!r.ok) return json({ ok: false, error: `el sitio respondió ${r.status}` }, 502);
  const fin = new URL(r.url);
  if (!/^(www\.)?ejercitoecuatoriano\.mil\.ec$/i.test(fin.hostname)) return json({ ok: false, error: 'la noticia redirige fuera del sitio' }, 403);
  const h = (await r.text()).slice(0, 600000);
  // plantilla del sitio (noticia.js): campos ocultos data-ee="titulo|fecha|resumen|cuerpo"
  const ee = k => {
    const m = h.match(new RegExp(`data-ee=["']${k}["'][^>]*>([\\s\\S]*?)</div>\\s*(?=<div[^>]+data-ee=|</div>)`, 'i'));
    return m ? texto(m[1]) : '';
  };
  const parrafos = [...h.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)].map(m => texto(m[1])).filter(t => t.length > 50 && !/^https?:\/\//.test(t));
  const titulo0 = ee('titulo'),
    cuerpo0 = ee('cuerpo');
  const titulo = titulo0 || meta(h, 'og:title') || texto((h.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [])[1] || '') || texto((h.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || '');
  const resumen = ee('resumen') || meta(h, 'og:description') || meta(h, 'description');
  const fecha = ee('fecha') || meta(h, 'article:published_time') || ((h.match(/<time[^>]+datetime=["']([^"']+)["']/i) || [])[1] || '');
  const cuerpo =
    (h.match(/itemprop=["']articleBody["'][^>]*>([\s\S]*?)<\/div>\s*(?:<\/div>|<div[^>]+class=["'][^"']*(?:tags|article-info|pager))/i) || [])[1] ||
    (h.match(/class=["'][^"']*(?:com-content-article__body|article-body|item-page)[^"']*["'][^>]*>([\s\S]*?)<\/(?:article|section)>/i) || [])[1] ||
    '';
  return json({ ok: true, url: fin.toString(), titulo, resumen, fecha: /^\d{4}-\d{2}-\d{2}/.test(fecha) ? fecha.slice(0, 10) : fecha.slice(0, 40), texto: (cuerpo0 || parrafos.join('\n\n') || texto(cuerpo)).slice(0, 20000) });
}
