/* ==========================================================================
   PUENTE SUITE ⇄ ESTUDIO DE MAPA (v19)
   · Publicador Joomla → «Crear mapa de esta noticia»
   · Estudio → Publicador: título, resumen, cuerpo, portada 1200×628 y video
   · Estudio → Compresor <1MB con inicio automático (WhatsApp)
   · Estudio → Formateador de boletines: mapa PNG con su etiqueta <img>
   Todos los mensajes se aceptan solo del mismo origen.
   ========================================================================== */
(function (global) {
    'use strict';
    const OPSIC = global.OPSIC || {};
    const api = OPSIC.api;
    if (!api) return;
    const doc = global.document;
    const $ = id => doc.getElementById(id);
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    const ICO_OK = '<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#42783C"><polyline points="20 6 9 17 4 12"/></svg>';
    const ICO_WARN = '<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#f59e0b"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/></svg>';

    let estudioListo = false;
    let pendiente = null;
    const frame = () => $('mapStudioFrame');

    function aEstudio(msg) {
        const f = frame();
        if (estudioListo && f && f.contentWindow) f.contentWindow.postMessage(msg, global.location.origin);
        else pendiente = msg;
    }

    // Disparar 'input' para que el Publicador recalcule su salida
    function poner(el, v) {
        if (!el) return;
        el.value = v;
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
    }

    function aviso(id, cardId, html) {
        let box = $(id);
        if (!box) {
            box = doc.createElement('div');
            box.id = id;
            box.className = 'puente-aviso';
            box.setAttribute('role', 'status');
            const card = $(cardId);
            const top = card && card.querySelector('.card-topbar');
            if (top) top.after(box); else if (card) card.prepend(box);
        }
        box.innerHTML = html + '<button type="button" class="puente-cerrar" aria-label="Cerrar aviso">×</button>';
        box.hidden = false;
        box.querySelector('.puente-cerrar').onclick = () => { box.hidden = true; };
        return box;
    }

    const urls = new Set();
    function enlace(blob, nombre, texto) {
        const u = URL.createObjectURL(blob);
        urls.add(u);
        return `<a class="btn-tool" href="${u}" download="${esc(nombre)}">${esc(texto)}</a>`;
    }

    // ---- 16. botón «Crear mapa de esta noticia» en el Publicador ----
    function botonCrearMapa() {
        const tit = $('jmTitulo');
        if (!tit || $('btnMapaNoticia')) return;
        const b = doc.createElement('button');
        b.type = 'button';
        b.id = 'btnMapaNoticia';
        b.className = 'btn-field-action is-highlight';
        b.title = 'Abrir el Estudio de Mapa 3D con el título y el texto de esta noticia';
        b.textContent = 'Crear mapa de esta noticia';
        const grupo = $('btnTitleProper') && $('btnTitleProper').parentElement;
        if (grupo) grupo.append(b); else tit.after(b);
        b.addEventListener('click', () => {
            const titulo = (tit.value || '').trim(), texto = (($('jmCuerpo') || {}).value || '').trim();
            if (!titulo && !texto) return api.showToast(ICO_WARN, 'Escribe primero el título o el cuerpo de la noticia');
            api.switchTool('mapstudio');
            aEstudio({ type: 'opsic:new-piece', titulo, texto });
        });
    }

    global.addEventListener('message', async e => {
        if (!e || e.origin !== global.location.origin) return;
        const f = frame();
        if (f && e.source !== f.contentWindow) return;
        const m = e.data;
        if (!m || typeof m !== 'object' || typeof m.type !== 'string') return;

        if (m.type === 'opsic:ready') {
            estudioListo = true;
            if (pendiente) { const p = pendiente; pendiente = null; aEstudio(p); }
            return;
        }

        // ---- 17. paquete directo al Publicador ----
        if (m.type === 'opsic:send-news') {
            api.switchTool('joomla', { silent: true });
            if (m.titulo) poner($('jmTitulo'), String(m.titulo).slice(0, 300));
            if (m.cuerpo && !(($('jmCuerpo') || {}).value || '').trim()) poner($('jmCuerpo'), String(m.cuerpo).slice(0, 20000));
            if (m.resumen) poner($('jmResumen'), String(m.resumen).slice(0, 200));
            if (typeof api.renderJoomlaTool === 'function') api.renderJoomlaTool();
            let links = '';
            if (typeof m.portada === 'string' && m.portada.startsWith('data:image/')) {
                const b = await (await fetch(m.portada)).blob();
                links += enlace(b, m.portadaNombre || '00-mapa.jpg', 'Portada 1200×628');
            }
            if (m.video instanceof Blob) links += enlace(m.video, m.videoNombre || 'mapa.mp4', 'Video del mapa');
            const carpeta = (($('jmCarpeta') || {}).value || '').trim();
            aviso('puenteNoticia', 'cardJoomla', `<b>Del Estudio de Mapa:</b> título y resumen puestos. Sube estos archivos a ${carpeta ? `<code>${esc(carpeta)}</code>` : 'la carpeta de la noticia'} (la portada con «00-» queda primera). <span class="puente-links">${links}</span>`);
            api.showToast(ICO_OK, 'Noticia del Estudio de Mapa cargada en el Publicador');
            return;
        }

        // ---- 18. WhatsApp en un clic ----
        if (m.type === 'opsic:send-whatsapp' && m.blob instanceof Blob) {
            const nombre = (m.filename || 'mapa-ecuador.mp4').replace(/[^a-zA-Z0-9._-]/g, '_');
            const file = new File([m.blob], nombre, { type: m.blob.type || 'video/mp4' });
            api.switchTool('video', { silent: true });
            await api.handleVideoSelection([file]);
            const sel = $('selTopbarMaxLimit');
            if (sel && sel.value !== '950') { sel.value = '950'; sel.dispatchEvent(new Event('change', { bubbles: true })); }
            // esperar a que el compresor habilite el botón y empezar solo
            for (let i = 0; i < 60; i++) {
                const b = $('btnStartCompress');
                if (b && !b.disabled) { b.click(); break; }
                await new Promise(r => setTimeout(r, 250));
            }
            api.showToast(ICO_OK, `Comprimiendo «${nombre}» a menos de 1 MB para WhatsApp`);
            return;
        }

        // ---- 19. mapa estático para Boletines ----
        if (m.type === 'opsic:send-boletin-image' && typeof m.dataUrl === 'string' && m.dataUrl.startsWith('data:image/')) {
            api.switchTool('html', { silent: true });
            const b = await (await fetch(m.dataUrl)).blob();
            const nombre = (m.filename || 'mapa-ecuador.png').replace(/[^a-zA-Z0-9._-]/g, '_');
            const box = aviso('puenteBoletin', 'cardHtmlNews',
                `<b>Mapa del Estudio para el boletín.</b> Descárgalo, súbelo a la carpeta del boletín y pega la etiqueta en el código. ${enlace(b, nombre, 'Descargar ' + nombre)}
                <label class="puente-ruta">Carpeta en el sitio <input type="text" id="puenteRuta" value="/images/IMAGENES/" spellcheck="false"></label>
                <code id="puenteImg"></code> <button type="button" class="btn-tool" id="puenteCopiar">Copiar etiqueta &lt;img&gt;</button>`);
            const etiqueta = () => `<p style="text-align:center"><img src="${esc(($('puenteRuta').value || '/').replace(/\/?$/, '/') + nombre)}" alt="${esc(m.alt || 'Mapa del Ecuador')}" style="max-width:100%;height:auto"></p>`;
            const pinta = () => { $('puenteImg').textContent = etiqueta(); };
            $('puenteRuta').addEventListener('input', pinta);
            pinta();
            $('puenteCopiar').onclick = async () => {
                try { await navigator.clipboard.writeText(etiqueta()); api.showToast(ICO_OK, 'Etiqueta copiada: pégala en el código del boletín'); }
                catch (_) { api.showToast(ICO_WARN, 'No se pudo copiar: selecciónala a mano'); }
            };
            box.scrollIntoView({ block: 'nearest' });
        }
    });

    // si el iframe se recarga, esperar su nuevo «listo»
    const f = frame();
    if (f) f.addEventListener('load', () => { estudioListo = false; });

    if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', botonCrearMapa);
    else botonCrearMapa();
})(window);
