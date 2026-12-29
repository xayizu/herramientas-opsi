// Cloudflare Pages Function: /api/resolve
// Extrae metadatos de video directo (og:video, twitter:player:stream, <video src>, .mp4/.m3u8) desde portales de noticias sin restricciones CORS.

export async function onRequestPost(context) {
  try {
    const body = await context.request.json();
    const rawUrl = (body && typeof body.url === 'string') ? body.url.trim() : '';

    if (!rawUrl || !/^https?:\/\//i.test(rawUrl)) {
      return jsonResponse({ ok: false, error: 'URL inválida' }, 400);
    }

    const parsed = new URL(rawUrl);
    const blockedHosts = ['localhost', '127.0.0.1', '0.0.0.0', '::1'];
    if (blockedHosts.includes(parsed.hostname) || parsed.hostname.endsWith('.local')) {
      return jsonResponse({ ok: false, error: 'Host no permitido' }, 403);
    }

    // Si ya es un archivo multimedia directo, verificar cabeceras con HEAD
    if (/\.(mp4|webm|mov|m4v|mp3|m4a|ogg|wav)(\?.*)?$/i.test(parsed.pathname)) {
      return jsonResponse({
        ok: true,
        url: rawUrl,
        filename: decodeURIComponent(parsed.pathname.split('/').pop() || 'multimedia.mp4'),
        isAudio: /\.(mp3|m4a|ogg|wav)(\?.*)?$/i.test(parsed.pathname),
        source: 'direct'
      });
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);

    const resp = await fetch(rawUrl, {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; OpsicMediaResolver/1.0)',
        'Accept': 'text/html,application/xhtml+xml,video/*,audio/*'
      }
    });
    clearTimeout(timer);

    const contentType = (resp.headers.get('content-type') || '').toLowerCase();
    if (contentType.startsWith('video/') || contentType.startsWith('audio/')) {
      return jsonResponse({
        ok: true,
        url: resp.url || rawUrl,
        filename: 'video_portal.' + (contentType.includes('audio') ? 'mp3' : 'mp4'),
        isAudio: contentType.startsWith('audio/'),
        source: 'content-type'
      });
    }

    if (!contentType.includes('text/html')) {
      return jsonResponse({ ok: false, error: 'No se encontró flujo multimedia directo' }, 404);
    }

    const html = (await resp.text()).slice(0, 250000);
    const titleMatch = html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i)
      || html.match(/<title[^>]*>([^<]+)<\/title>/i);
    const pageTitle = titleMatch ? titleMatch[1].trim().slice(0, 90) : 'video_noticia';

    const candidates = [
      /<meta[^>]+property=["']og:video:secure_url["'][^>]+content=["']([^"']+)["']/i,
      /<meta[^>]+property=["']og:video:url["'][^>]+content=["']([^"']+)["']/i,
      /<meta[^>]+property=["']og:video["'][^>]+content=["']([^"']+)["']/i,
      /<meta[^>]+name=["']twitter:player:stream["'][^>]+content=["']([^"']+)["']/i,
      /<(?:video|source)[^>]+src=["']([^"']+\.(?:mp4|webm|m4v)[^"']*)["']/i,
      /(https?:\/\/[^"'\\\s<>]+\.(?:mp4|webm)(?:\?[^"'\\\s<>]*)?)/i
    ];

    for (const rx of candidates) {
      const m = html.match(rx);
      if (m && m[1]) {
        const resolved = new URL(m[1].replace(/&amp;/g, '&'), resp.url || rawUrl).href;
        return jsonResponse({
          ok: true,
          url: resolved,
          title: pageTitle,
          filename: pageTitle.replace(/[^a-zA-Z0-9áéíóúÁÉÍÓÚñÑ_-]+/g, '_').slice(0, 50) + '.mp4',
          isAudio: false,
          source: 'portal-meta'
        });
      }
    }

    return jsonResponse({ ok: false, error: 'Sin etiqueta de video directo en la página' }, 404);
  } catch (err) {
    return jsonResponse({ ok: false, error: 'No se pudo analizar el enlace' }, 500);
  }
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    }
  });
}
