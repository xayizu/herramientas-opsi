/* ==========================================================================
   OPSIC CORE: UTILIDADES, ESCAPE HTML, LAZY-LOADER PDF, ZIP NATIVO Y A11Y
   ========================================================================== */
(function (global) {
    'use strict';

    const OPSIC = (global.OPSIC = global.OPSIC || {});

    // 1. Escape seguro de HTML para evitar ruptura de etiquetas en Joomla/SP Page Builder
    function escapeHtml(str) {
        if (str === null || str === undefined) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function debounce(fn, wait = 200) {
        let t = null;
        return function (...args) {
            clearTimeout(t);
            t = setTimeout(() => fn.apply(this, args), wait);
        };
    }

    // 2. Carga diferida (Lazy Loading) de librerías pesadas de PDF
    const scriptPromises = new Map();

    function loadScriptOnce(src) {
        if (scriptPromises.has(src)) return scriptPromises.get(src);
        const p = new Promise((resolve, reject) => {
            const existing = document.querySelector(`script[src="${src}"]`);
            if (existing && existing.dataset.loaded === 'true') {
                return resolve();
            }
            const s = document.createElement('script');
            s.src = src;
            s.async = true;
            s.onload = () => {
                s.dataset.loaded = 'true';
                resolve();
            };
            s.onerror = () => {
                scriptPromises.delete(src);
                reject(new Error('No se pudo cargar: ' + src));
            };
            document.head.appendChild(s);
        });
        scriptPromises.set(src, p);
        return p;
    }

    const PDF_CDN_LIBS = [
        'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',
        'https://unpkg.com/pdf-lib@1.17.1/dist/pdf-lib.min.js',
        'https://cdnjs.cloudflare.com/ajax/libs/pako/2.1.0/pako.min.js',
        'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'
    ];

    let pdfLibsReadyPromise = null;

    function ensurePdfLibs() {
        if (global.pdfjsLib && global.PDFLib && global.pako && global.jspdf) {
            if (global.pdfjsLib.GlobalWorkerOptions) {
                global.pdfjsLib.GlobalWorkerOptions.workerSrc =
                    'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
            }
            return Promise.resolve();
        }
        if (pdfLibsReadyPromise) return pdfLibsReadyPromise;
        pdfLibsReadyPromise = Promise.all(PDF_CDN_LIBS.map(loadScriptOnce))
            .then(() => {
                if (global.pdfjsLib && global.pdfjsLib.GlobalWorkerOptions) {
                    global.pdfjsLib.GlobalWorkerOptions.workerSrc =
                        'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
                }
            })
            .catch((err) => {
                pdfLibsReadyPromise = null;
                throw err;
            });
        return pdfLibsReadyPromise;
    }

    // 3. Generador ZIP puro en JavaScript (STORE + CRC32 + UTF-8, 0 dependencias, 100% offline)
    const CRC_TABLE = (() => {
        const table = new Uint32Array(256);
        for (let n = 0; n < 256; n++) {
            let c = n;
            for (let k = 0; k < 8; k++) {
                c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
            }
            table[n] = c >>> 0;
        }
        return table;
    })();

    function crc32(bytes) {
        let crc = 0xffffffff;
        for (let i = 0; i < bytes.length; i++) {
            crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
        }
        return (crc ^ 0xffffffff) >>> 0;
    }

    async function createZipBlob(entries) {
        // entries: Array<{ name: string, data: Blob | Uint8Array | string }>
        const encoder = new TextEncoder();
        const localParts = [];
        const centralParts = [];
        let offset = 0;

        const now = new Date();
        const dosTime =
            ((now.getHours() & 0x1f) << 11) |
            ((now.getMinutes() & 0x3f) << 5) |
            ((now.getSeconds() >> 1) & 0x1f);
        const dosDate =
            (((Math.max(1980, now.getFullYear()) - 1980) & 0x7f) << 9) |
            (((now.getMonth() + 1) & 0x0f) << 5) |
            (now.getDate() & 0x1f);

        for (const entry of entries) {
            let bytes;
            if (entry.data instanceof Uint8Array) {
                bytes = entry.data;
            } else if (entry.data instanceof Blob) {
                bytes = new Uint8Array(await entry.data.arrayBuffer());
            } else {
                bytes = encoder.encode(String(entry.data || ''));
            }

            const nameBytes = encoder.encode(entry.name.replace(/^\/+/, ''));
            const crc = crc32(bytes);
            const size = bytes.length;

            // Local file header (30 bytes + name)
            const localHeader = new ArrayBuffer(30 + nameBytes.length);
            const lv = new DataView(localHeader);
            lv.setUint32(0, 0x04034b50, true);
            lv.setUint16(4, 20, true);
            lv.setUint16(6, 0x0800, true); // UTF-8 flag
            lv.setUint16(8, 0, true); // STORE (imágenes WebP/JPG/PNG ya vienen comprimidas)
            lv.setUint16(10, dosTime, true);
            lv.setUint16(12, dosDate, true);
            lv.setUint32(14, crc, true);
            lv.setUint32(18, size, true);
            lv.setUint32(22, size, true);
            lv.setUint16(26, nameBytes.length, true);
            lv.setUint16(28, 0, true);
            new Uint8Array(localHeader, 30).set(nameBytes);

            localParts.push(new Uint8Array(localHeader), bytes);

            // Central directory header (46 bytes + name)
            const centralHeader = new ArrayBuffer(46 + nameBytes.length);
            const cv = new DataView(centralHeader);
            cv.setUint32(0, 0x02014b50, true);
            cv.setUint16(4, 20, true);
            cv.setUint16(6, 20, true);
            cv.setUint16(8, 0x0800, true);
            cv.setUint16(10, 0, true);
            cv.setUint16(12, dosTime, true);
            cv.setUint16(14, dosDate, true);
            cv.setUint32(16, crc, true);
            cv.setUint32(20, size, true);
            cv.setUint32(24, size, true);
            cv.setUint16(28, nameBytes.length, true);
            cv.setUint16(30, 0, true);
            cv.setUint16(32, 0, true);
            cv.setUint16(34, 0, true);
            cv.setUint16(36, 0, true);
            cv.setUint32(38, 0, true);
            cv.setUint32(42, offset, true);
            new Uint8Array(centralHeader, 46).set(nameBytes);

            centralParts.push(new Uint8Array(centralHeader));
            offset += localHeader.byteLength + bytes.length;
        }

        const centralSize = centralParts.reduce((acc, part) => acc + part.length, 0);
        const endRecord = new ArrayBuffer(22);
        const ev = new DataView(endRecord);
        ev.setUint32(0, 0x06054b50, true);
        ev.setUint16(4, 0, true);
        ev.setUint16(6, 0, true);
        ev.setUint16(8, entries.length, true);
        ev.setUint16(10, entries.length, true);
        ev.setUint32(12, centralSize, true);
        ev.setUint32(16, offset, true);
        ev.setUint16(20, 0, true);

        return new Blob([...localParts, ...centralParts, new Uint8Array(endRecord)], {
            type: 'application/zip'
        });
    }

    function downloadBlob(blob, filename) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 5000);
    }

    // 4. Parser de rangos de páginas PDF (ej. "1-3, 5, 8")
    function parsePageRanges(rangeStr, totalPages) {
        const cleaned = String(rangeStr || '').trim();
        if (!cleaned) {
            return Array.from({ length: totalPages }, (_, i) => i + 1);
        }
        const pages = new Set();
        const parts = cleaned.split(',');
        for (const raw of parts) {
            const part = raw.trim();
            if (!part) continue;
            if (part.includes('-')) {
                const [aStr, bStr] = part.split('-');
                const a = Math.max(1, parseInt(aStr, 10) || 1);
                const b = Math.min(totalPages, parseInt(bStr, 10) || totalPages);
                const start = Math.min(a, b);
                const end = Math.max(a, b);
                for (let p = start; p <= end; p++) pages.add(p);
            } else {
                const n = parseInt(part, 10);
                if (!isNaN(n) && n >= 1 && n <= totalPages) pages.add(n);
            }
        }
        const sorted = Array.from(pages).sort((a, b) => a - b);
        return sorted.length > 0 ? sorted : Array.from({ length: totalPages }, (_, i) => i + 1);
    }

    // 5. Detección inteligente de provincia ecuatoriana a partir del texto
    const PROVINCE_KEYWORDS = [
        { code: 'Pichincha', label: '#Pichincha', terms: ['pichincha', 'quito', 'sangolquí', 'sangolqui', 'cayambe', 'mejía', 'mejia', 'rumiñahui'] },
        { code: 'Guayas', label: '#Guayas', terms: ['guayas', 'guayaquil', 'durán', 'duran', 'samborondón', 'samborondon', 'milagro', 'daule', 'playas', 'balzar', 'naranjal'] },
        { code: 'Azuay', label: '#Azuay', terms: ['azuay', 'cuenca', 'gualaceo', 'paute', 'ponce enríquez', 'ponce enriquez', 'santa isabel'] },
        { code: 'Manabi', label: '#Manabí', terms: ['manabí', 'manabi', 'portoviejo', 'manta', 'chone', 'jipijapa', 'montecristi', 'pedernales', 'bahía de caráquez'] },
        { code: 'ElOro', label: '#ElOro', terms: ['el oro', 'machala', 'pasaje', 'santa rosa', 'huaquillas', 'zaruma', 'portovelo', 'piñas', 'arenillas'] },
        { code: 'Esmeraldas', label: '#Esmeraldas', terms: ['esmeraldas', 'san lorenzo', 'atacames', 'quinindé', 'quininde', 'eloy alfaro', 'muisne', 'río verde'] },
        { code: 'Imbabura', label: '#Imbabura', terms: ['imbabura', 'ibarra', 'otavalo', 'cotacachi', 'urcuquí', 'urcuqui', 'atuntaqui', 'antonio ante', 'buenos aires'] },
        { code: 'Carchi', label: '#Carchi', terms: ['carchi', 'tulcán', 'tulcan', 'montúfar', 'montufar', 'san gabriel', 'mira', 'espejo', 'rumichaca'] },
        { code: 'Loja', label: '#Loja', terms: ['loja', 'catamayo', 'macará', 'macara', 'cariamanga', 'zapotillo', 'saraguro', 'puyango'] },
        { code: 'LosRios', label: '#LosRíos', terms: ['los ríos', 'los rios', 'babahoyo', 'quevedo', 'ventanas', 'vinces', 'buena fe', 'valencia', 'baba'] },
        { code: 'Tungurahua', label: '#Tungurahua', terms: ['tungurahua', 'ambato', 'baños', 'pelileo', 'píllaro', 'pillaro', 'cevallos', 'mocha'] },
        { code: 'Chimborazo', label: '#Chimborazo', terms: ['chimborazo', 'riobamba', 'alausí', 'alausi', 'guano', 'colta', 'cumandá', 'chunchi'] },
        { code: 'Cotopaxi', label: '#Cotopaxi', terms: ['cotopaxi', 'latacunga', 'salcedo', 'pujilí', 'pujili', 'la maná', 'la mana', 'saquisilí'] },
        { code: 'SantoDomingo', label: '#SantoDomingo', terms: ['santo domingo', 'tsáchilas', 'tsachilas', 'la concordia'] },
        { code: 'SantaElena', label: '#SantaElena', terms: ['santa elena', 'salinas', 'la libertad', 'montañita'] },
        { code: 'Bolivar', label: '#Bolívar', terms: ['bolívar', 'bolivar', 'guaranda', 'san miguel', 'chimbo', 'echeandía'] },
        { code: 'Cañar', label: '#Cañar', terms: ['cañar', 'canar', 'azogues', 'la troncal', 'biblián', 'biblian'] },
        { code: 'Sucumbios', label: '#Sucumbíos', terms: ['sucumbíos', 'sucumbios', 'lago agrio', 'nueva loja', 'shushufindi', 'putumayo', 'cuyabeno', 'cascales'] },
        { code: 'Orellana', label: '#Orellana', terms: ['orellana', 'el coca', 'puerto francisco de orellana', 'joya de los sachas', 'loreto', 'aguarico'] },
        { code: 'Napo', label: '#Napo', terms: ['napo', 'tena', 'archidona', 'el chaco', 'quijos', 'baeza', 'yutzupino'] },
        { code: 'Pastaza', label: '#Pastaza', terms: ['pastaza', 'puyo', 'mera', 'shell', 'arajuño', 'santa clara'] },
        { code: 'MoronaSantiago', label: '#MoronaSantiago', terms: ['morona santiago', 'macas', 'sucúa', 'sucua', 'gualaquiza', 'méndez', 'taisha', 'palora'] },
        { code: 'ZamoraChinchipe', label: '#ZamoraChinchipe', terms: ['zamora chinchipe', 'zamora', 'yantzaza', 'el pangui', 'nangaritza', 'centinela del cóndor', 'paquisha'] },
        { code: 'Galapagos', label: '#Galápagos', terms: ['galápagos', 'galapagos', 'puerto ayora', 'san cristóbal', 'santa cruz', 'isabela'] }
    ];

    function detectProvinceFromText(text) {
        if (!text) return null;
        const sample = text.slice(0, 700).toLowerCase();
        for (const prov of PROVINCE_KEYWORDS) {
            for (const term of prov.terms) {
                const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                const rx = new RegExp(`(^|[^a-záéíóúñ])${escaped}($|[^a-záéíóúñ])`, 'i');
                if (rx.test(sample)) {
                    return prov;
                }
            }
        }
        return null;
    }

    // 6. Focus Trap accesible para modales y drawer
    function activateFocusTrap(container) {
        if (!container) return () => {};
        const prevFocused = document.activeElement;
        const selector = 'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

        const getFocusables = () =>
            Array.from(container.querySelectorAll(selector)).filter(
                (el) => el.offsetParent !== null && !el.closest('.is-hidden')
            );

        const focusables = getFocusables();
        if (focusables.length > 0) {
            setTimeout(() => focusables[0].focus(), 30);
        }

        function onKeyDown(e) {
            if (e.key !== 'Tab') return;
            const list = getFocusables();
            if (list.length === 0) return;
            const first = list[0];
            const last = list[list.length - 1];
            if (e.shiftKey) {
                if (document.activeElement === first || !container.contains(document.activeElement)) {
                    e.preventDefault();
                    last.focus();
                }
            } else {
                if (document.activeElement === last || !container.contains(document.activeElement)) {
                    e.preventDefault();
                    first.focus();
                }
            }
        }

        container.addEventListener('keydown', onKeyDown);
        return function deactivate() {
            container.removeEventListener('keydown', onKeyDown);
            if (prevFocused && typeof prevFocused.focus === 'function') {
                try { prevFocused.focus(); } catch (_) {}
            }
        };
    }

    OPSIC.utils = {
        escapeHtml,
        debounce,
        loadScriptOnce,
        ensurePdfLibs,
        createZipBlob,
        downloadBlob,
        parsePageRanges,
        detectProvinceFromText,
        activateFocusTrap,
        PROVINCE_KEYWORDS
    };
})(window);
