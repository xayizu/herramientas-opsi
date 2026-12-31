// Cloudflare Pages Function: /api/revision/video?id=… — entrega el video de una revisión (con soporte de rangos para el reproductor)
export async function onRequestGet({ request, env }) {
  const id = new URL(request.url).searchParams.get('id') || '';
  if (!/^[a-z0-9]{10,40}$/i.test(id) || !env.REVISION) return new Response('No encontrado', { status: 404 });
  const { value, metadata } = await env.REVISION.getWithMetadata('v:' + id, { type: 'arrayBuffer' });
  if (!value) return new Response('No encontrado o vencido', { status: 404 });
  const total = value.byteLength,
    tipo = metadata?.tipo || 'video/mp4',
    rango = request.headers.get('Range'),
    base = { 'Content-Type': tipo, 'Accept-Ranges': 'bytes', 'Cache-Control': 'private, max-age=3600', 'X-Robots-Tag': 'noindex' };
  const m = rango && rango.match(/bytes=(\d*)-(\d*)/);
  if (m) {
    let a = m[1] ? +m[1] : total - +m[2],
      b = m[1] && m[2] ? +m[2] : total - 1;
    if (!(a >= 0 && a < total)) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${total}` } });
    b = Math.min(b, total - 1);
    return new Response(value.slice(a, b + 1), { status: 206, headers: { ...base, 'Content-Range': `bytes ${a}-${b}/${total}`, 'Content-Length': String(b - a + 1) } });
  }
  return new Response(value, { headers: { ...base, 'Content-Length': String(total) } });
}
