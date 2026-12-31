/* ==========================================================================
   OPSIC ENHANCEMENTS v4.0
   Paleta Ctrl+K, Autoguardado, Historial, Plantillas, Pipeline ZIP,
   Tarjeta WhatsApp, Timeline Video, Ctrl+V Fotos, Cortina & Zoom PDF, PWA
   ========================================================================== */
(function (global) {
    'use strict';

    const OPSIC = global.OPSIC || {};
    const utils = OPSIC.utils;
    const storage = OPSIC.storage;
    const api = OPSIC.api;

    if (!utils || !storage || !api) {
        console.warn('[OPSIC] Módulos core no inicializados.');
        return;
    }

    const VALID_TOOLS = ['joomla', 'html', 'bold', 'video', 'image', 'media', 'pdfclean', 'mapstudio'];
    const ICO_OK = '<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#42783C"><polyline points="20 6 9 17 4 12"/></svg>';
    const ICO_INFO = '<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#0068AD"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>';
    const ICO_WARN = '<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#f59e0b"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>';

    // ======================================================================
    // 1. NAVEGACIÓN POR HASH (#joomla, #image, #pdfclean...) Y ÚLTIMA PESTAÑA
    // ======================================================================
    function resolveInitialTool() {
        const hashTool = (location.hash || '').replace(/^#/, '').toLowerCase();
        if (VALID_TOOLS.includes(hashTool)) return hashTool;
        const saved = storage.getLastTool();
        return VALID_TOOLS.includes(saved) ? saved : 'joomla';
    }

    const initTool = resolveInitialTool();
    if (initTool !== 'joomla') {
        api.switchTool(initTool, { silent: true, skipHash: false });
    }

    global.addEventListener('hashchange', () => {
        const hashTool = (location.hash || '').replace(/^#/, '').toLowerCase();
        if (VALID_TOOLS.includes(hashTool)) {
            api.switchTool(hashTool, { silent: true, skipHash: true });
        }
    });

    // ======================================================================
    // 2. PUBLICADOR JOOMLA: AUTOGUARDADO, STEPPER, FECHA, PLANTILLAS,
    //    HISTORIAL, TARJETA WHATSAPP, AUDITORÍA FIX-ALL Y PAQUETE .ZIP
    // ======================================================================
    const jmTitulo = document.getElementById('jmTitulo');
    const jmFecha = document.getElementById('jmFecha');
    const jmDatePicker = document.getElementById('jmDatePicker');
    const jmResumen = document.getElementById('jmResumen');
    const jmResumenCounter = document.getElementById('jmResumenCounter');
    const jmCarpeta = document.getElementById('jmCarpeta');
    const jmCuerpo = document.getElementById('jmCuerpo');
    const selJmNewsIndex = document.getElementById('selJmNewsIndex');
    const jmDraftStatus = document.getElementById('jmDraftStatus');
    const selMilitaryTemplate = document.getElementById('selMilitaryTemplate');
    const btnSaveCustomTemplate = document.getElementById('btnSaveCustomTemplate');
    const btnOpenJoomlaHistory = document.getElementById('btnOpenJoomlaHistory');
    const jmHistoryCount = document.getElementById('jmHistoryCount');
    const btnAuditFixAll = document.getElementById('btnAuditFixAll');
    const btnJmExportZip = document.getElementById('btnJmExportZip');
    const btnJmClear = document.getElementById('btnJmClear');
    const btnJmCopy = document.getElementById('btnJmCopy');
    const btnJmDownload = document.getElementById('btnJmDownload');

    // Restaurar borrador Joomla o sugerir siguiente índice del día
    const savedJmDraft = storage.loadDraft('DRAFT_JOOMLA');
    if (savedJmDraft && (savedJmDraft.titulo || savedJmDraft.cuerpo || savedJmDraft.resumen)) {
        if (jmTitulo && savedJmDraft.titulo) jmTitulo.value = savedJmDraft.titulo;
        if (jmFecha && savedJmDraft.fecha) jmFecha.value = savedJmDraft.fecha;
        if (jmResumen && savedJmDraft.resumen) {
            jmResumen.value = savedJmDraft.resumen;
            jmResumen.dataset.userEdited = 'true';
        }
        if (jmCarpeta && savedJmDraft.carpeta) jmCarpeta.value = savedJmDraft.carpeta;
        if (jmCuerpo && savedJmDraft.cuerpo) jmCuerpo.value = savedJmDraft.cuerpo;
        if (selJmNewsIndex && savedJmDraft.newsIndex) selJmNewsIndex.value = savedJmDraft.newsIndex;
        if (jmDraftStatus) {
            const sp = jmDraftStatus.querySelector('span:last-child');
            if (sp) sp.textContent = 'Borrador restaurado';
        }
    } else if (selJmNewsIndex && jmCarpeta) {
        const nextIdx = storage.getNextDailyNewsIndex();
        selJmNewsIndex.value = String(nextIdx);
        jmCarpeta.value = api.getMilitaryFolder(new Date(), nextIdx);
    }

    // Inicializar selector de fecha nativo con la fecha de hoy
    if (jmDatePicker) {
        const now = new Date();
        jmDatePicker.value = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
        jmDatePicker.addEventListener('change', () => {
            if (!jmDatePicker.value) return;
            const [y, m, d] = jmDatePicker.value.split('-').map(Number);
            const chosen = new Date(y, m - 1, d);
            if (jmFecha) jmFecha.value = api.getFormalDate(chosen);
            if (jmCarpeta) {
                const n = selJmNewsIndex ? (parseInt(selJmNewsIndex.value, 10) || 1) : 1;
                jmCarpeta.value = api.getMilitaryFolder(chosen, n);
            }
            api.renderJoomlaTool();
            api.showToast(ICO_INFO, 'Fecha y carpeta actualizadas desde calendario');
        });
    }

    const persistJoomlaDraft = utils.debounce(() => {
        if (!jmTitulo || !jmCuerpo) return;
        const hasAny = jmTitulo.value.trim() || jmCuerpo.value.trim() || (jmResumen && jmResumen.value.trim());
        if (!hasAny) {
            storage.clearDraft('DRAFT_JOOMLA');
            if (jmDraftStatus) {
                const sp = jmDraftStatus.querySelector('span:last-child');
                if (sp) sp.textContent = 'Sin borrador';
            }
            return;
        }
        storage.saveDraft('DRAFT_JOOMLA', {
            titulo: jmTitulo.value,
            fecha: jmFecha ? jmFecha.value : '',
            resumen: jmResumen ? jmResumen.value : '',
            carpeta: jmCarpeta ? jmCarpeta.value : '',
            cuerpo: jmCuerpo.value,
            newsIndex: selJmNewsIndex ? selJmNewsIndex.value : '1'
        });
        if (jmDraftStatus) {
            const now = new Date();
            const hh = String(now.getHours()).padStart(2, '0');
            const mm = String(now.getMinutes()).padStart(2, '0');
            const sp = jmDraftStatus.querySelector('span:last-child');
            if (sp) sp.textContent = `Guardado · ${hh}:${mm}`;
            jmDraftStatus.classList.add('is-saved');
        }
    }, 450);

    if (btnJmClear) {
        btnJmClear.addEventListener('click', () => {
            storage.clearDraft('DRAFT_JOOMLA');
        });
    }

    // Stepper interactivo + Contador de Resumen + Tarjeta WhatsApp
    const stepChips = [1, 2, 3, 4].map((n) => document.getElementById('jmStepChip' + n));
    const stepTargets = [jmTitulo, jmCuerpo, jmCarpeta, document.getElementById('jmCodeOutput')];
    stepChips.forEach((chip, i) => {
        if (!chip) return;
        chip.addEventListener('click', () => {
            const target = stepTargets[i];
            if (target) {
                target.scrollIntoView({ behavior: 'smooth', block: 'center' });
                if (typeof target.focus === 'function') target.focus();
            }
        });
    });

    function updateJoomlaMetaUI(detail) {
        const hasTitle = !!(detail.rawTitulo && detail.rawTitulo.length >= 10);
        const hasBody = !!(detail.rawBody && detail.rawBody.trim().length >= 30);
        const hasMeta = !!(detail.rawFecha && detail.rawResumen && detail.carpeta);
        const isReady = hasTitle && hasBody && hasMeta;

        const states = [hasTitle, hasBody, hasMeta, isReady];
        let activeIdx = states.findIndex((done) => !done);
        if (activeIdx === -1) activeIdx = 3;

        stepChips.forEach((chip, idx) => {
            if (!chip) return;
            chip.classList.toggle('is-done', states[idx]);
            chip.classList.toggle('is-active', idx === activeIdx);
        });

        // Contador de caracteres del resumen (WhatsApp / Meta óptimo <= 160)
        if (jmResumenCounter) {
            const len = (detail.rawResumen || '').length;
            jmResumenCounter.textContent = `${len} / 160`;
            jmResumenCounter.classList.toggle('is-good', len >= 40 && len <= 160);
            jmResumenCounter.classList.toggle('is-warn', len > 160);
        }

        // Habilitar botón ZIP junto con Descargar
        if (btnJmExportZip) btnJmExportZip.disabled = !detail.hasContent;

        // Actualizar Tarjeta WhatsApp
        const waOgTitle = document.getElementById('waOgTitle');
        const waOgDesc = document.getElementById('waOgDesc');
        const waBubbleText = document.getElementById('waBubbleText');
        const waBubbleTime = document.getElementById('waBubbleTime');
        const waOgThumb = document.getElementById('waOgThumb');

        if (waOgTitle) waOgTitle.textContent = detail.titulo;
        if (waOgDesc) waOgDesc.textContent = detail.resumen;
        if (waBubbleText) {
            waBubbleText.innerHTML = `<strong>${utils.escapeHtml(detail.titulo)}</strong><br><br>${utils.escapeHtml(detail.resumen)}<br><br><span class="wa-link">https://ejercitoecuatoriano.mil.ec</span>`;
        }
        if (waBubbleTime) {
            const d = new Date();
            waBubbleTime.textContent = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')} ✓✓`;
        }
        if (waOgThumb) {
            const cropCanvas = document.getElementById('cropCanvas');
            const img = api.getCurrentImg && api.getCurrentImg();
            if (img && cropCanvas) {
                try {
                    const dataUrl = cropCanvas.toDataURL('image/jpeg', 0.65);
                    waOgThumb.innerHTML = `<img src="${dataUrl}" alt="Portada de la noticia">`;
                } catch (_) {}
            } else {
                waOgThumb.innerHTML = '<span class="wa-og-thumb-placeholder">Portada 1914 × 1350 (carga una foto en Redimensionador Pro para verla aquí)</span>';
            }
        }
    }

    document.addEventListener('opsic:joomla-rendered', (e) => {
        updateJoomlaMetaUI(e.detail);
        persistJoomlaDraft();
    });

    // Pestañas Código / Web / Tarjeta WA + sincronización ARIA
    const tabJmCode = document.getElementById('tabJmCode');
    const tabJmPreview = document.getElementById('tabJmPreview');
    const tabJmWaCard = document.getElementById('tabJmWaCard');
    const jmCodeOutput = document.getElementById('jmCodeOutput');
    const jmVisualPreview = document.getElementById('jmVisualPreview');
    const jmWaCardPreview = document.getElementById('jmWaCardPreview');

    function setJoomlaOutputTab(mode) {
        const tabs = [
            { btn: tabJmCode, panel: jmCodeOutput, key: 'code', display: 'block' },
            { btn: tabJmPreview, panel: jmVisualPreview, key: 'web', display: 'block' },
            { btn: tabJmWaCard, panel: jmWaCardPreview, key: 'wa', display: 'flex' }
        ];
        tabs.forEach((t) => {
            if (!t.btn || !t.panel) return;
            const active = t.key === mode;
            t.btn.classList.toggle('is-active', active);
            t.btn.setAttribute('aria-selected', active ? 'true' : 'false');
            t.panel.style.display = active ? t.display : 'none';
        });
    }

    if (tabJmCode) tabJmCode.addEventListener('click', () => setJoomlaOutputTab('code'));
    if (tabJmPreview) tabJmPreview.addEventListener('click', () => setJoomlaOutputTab('web'));
    if (tabJmWaCard) tabJmWaCard.addEventListener('click', () => {
        api.renderJoomlaTool();
        setJoomlaOutputTab('wa');
    });

    // Auditoría: Corregir todo en 1 clic
    if (btnAuditFixAll && jmCuerpo) {
        btnAuditFixAll.addEventListener('click', () => {
            let txt = api.toNormalText(jmCuerpo.value);
            const rules = [
                [/\b(ff\.?aa\.?|fuerzas\s+armadas)\b/gi, 'FF.AA.'],
                [/\bcamex\b/gi, 'CAMEX'],
                [/\bcomaco\b/gi, 'COMACO'],
                [/\bfuerza\s+terrestre\b/gi, 'Fuerza Terrestre'],
                [/\bpolic[ií]a\s+nacional\b/gi, 'Policía Nacional'],
                [/\bbloque\s+de\s+seguridad\b/gi, 'Bloque de Seguridad'],
                [/\bsna[ií]\b/gi, 'SNAI']
            ];
            for (const [rx, rep] of rules) {
                txt = txt.replace(rx, rep);
            }
            // Puntos de millar en cantidades >= 1000 (excluyendo años 1950-2050)
            txt = txt.replace(/\b(\d{4,6})\b/g, (match) => {
                const n = parseInt(match, 10);
                if (n >= 1950 && n <= 2050) return match;
                return match.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
            });
            // Limpiar espacios múltiples por línea
            txt = txt.split('\n').map((line) => line.replace(/[ \t]{2,}/g, ' ').trim()).join('\n');

            // Si no empieza con #Provincia, intentar detectarla automáticamente
            if (!/^#[a-zA-ZáéíóúÁÉÍÓÚñÑ]+/.test(txt.trimStart())) {
                const detected = utils.detectProvinceFromText(txt + ' ' + (jmTitulo ? jmTitulo.value : ''));
                if (detected) {
                    txt = `${detected.label} | ${txt.trimStart()}`;
                }
            }
            jmCuerpo.value = txt;
            api.renderJoomlaTool();
            api.showToast(ICO_OK, 'Auditoría aplicada: siglas, cifras y formato corregidos');
        });
    }

    // Plantillas militares (predefinidas + propias)
    function populateTemplateSelect() {
        if (!selMilitaryTemplate) return;
        const all = storage.getAllTemplates();
        selMilitaryTemplate.innerHTML = '<option value="">Plantillas militares...</option>';
        const grpBuiltin = document.createElement('optgroup');
        grpBuiltin.label = 'Plantillas Oficiales';
        const grpCustom = document.createElement('optgroup');
        grpCustom.label = 'Mis Plantillas Guardadas';

        let hasCustom = false;
        all.forEach((tpl) => {
            const opt = document.createElement('option');
            opt.value = tpl.id;
            opt.textContent = tpl.name;
            if (tpl.custom) {
                hasCustom = true;
                grpCustom.appendChild(opt);
            } else {
                grpBuiltin.appendChild(opt);
            }
        });
        selMilitaryTemplate.appendChild(grpBuiltin);
        if (hasCustom) selMilitaryTemplate.appendChild(grpCustom);
    }

    populateTemplateSelect();

    if (selMilitaryTemplate) {
        selMilitaryTemplate.addEventListener('change', () => {
            const id = selMilitaryTemplate.value;
            if (!id) return;
            const tpl = storage.getAllTemplates().find((t) => t.id === id);
            if (!tpl) return;
            const now = new Date();
            const n = selJmNewsIndex ? (parseInt(selJmNewsIndex.value, 10) || 1) : 1;
            if (jmTitulo) jmTitulo.value = tpl.titulo;
            if (jmCuerpo) jmCuerpo.value = tpl.cuerpo;
            if (jmResumen) {
                jmResumen.value = tpl.resumen;
                jmResumen.dataset.userEdited = 'true';
            }
            if (jmFecha) jmFecha.value = api.getFormalDate(now);
            if (jmCarpeta) jmCarpeta.value = api.getMilitaryFolder(now, n);
            selMilitaryTemplate.value = '';
            api.renderJoomlaTool();
            api.showToast(ICO_OK, `Plantilla cargada: ${tpl.name}`);
        });
    }

    if (btnSaveCustomTemplate) {
        btnSaveCustomTemplate.addEventListener('click', () => {
            if (!jmTitulo || !jmCuerpo || (!jmTitulo.value.trim() && !jmCuerpo.value.trim())) {
                api.showToast(ICO_WARN, 'Escribe primero una noticia para guardarla como plantilla');
                return;
            }
            const name = global.prompt('Nombre para tu nueva plantilla reutilizable:', (jmTitulo.value || '').slice(0, 42));
            if (!name || !name.trim()) return;
            storage.saveCustomTemplate({
                name: name.trim(),
                titulo: jmTitulo.value,
                resumen: jmResumen ? jmResumen.value : '',
                cuerpo: jmCuerpo.value
            });
            populateTemplateSelect();
            api.showToast(ICO_OK, `Plantilla "${name.trim()}" guardada`);
        });
    }

    // Historial reciente de publicaciones
    const historyModal = document.getElementById('historyModal');
    const btnCloseHistoryModal = document.getElementById('btnCloseHistoryModal');
    const historySearchInput = document.getElementById('historySearchInput');
    const btnClearAllHistory = document.getElementById('btnClearAllHistory');
    const joomlaHistoryList = document.getElementById('joomlaHistoryList');
    let releaseHistoryTrap = null;

    function updateHistoryCounter() {
        if (!jmHistoryCount) return;
        const count = storage.getJoomlaHistory().length;
        jmHistoryCount.textContent = String(count);
    }

    function recordCurrentPublication() {
        if (!jmCuerpo || !jmCuerpo.value.trim()) return;
        const idx = selJmNewsIndex ? selJmNewsIndex.value : '1';
        storage.addJoomlaHistory({
            titulo: jmTitulo ? jmTitulo.value.trim() : '',
            fecha: jmFecha ? jmFecha.value.trim() : '',
            carpeta: jmCarpeta ? jmCarpeta.value.trim() : '',
            resumen: jmResumen ? jmResumen.value.trim() : '',
            cuerpo: jmCuerpo.value,
            newsIndex: idx
        });
        storage.recordDailyNewsIndex(idx);
        updateHistoryCounter();
    }

    if (btnJmCopy) btnJmCopy.addEventListener('click', recordCurrentPublication);
    if (btnJmDownload) btnJmDownload.addEventListener('click', recordCurrentPublication);

    function renderHistoryList(filter = '') {
        if (!joomlaHistoryList) return;
        const q = filter.toLowerCase().trim();
        const items = storage.getJoomlaHistory().filter((it) => {
            if (!q) return true;
            return (
                (it.titulo || '').toLowerCase().includes(q) ||
                (it.carpeta || '').toLowerCase().includes(q) ||
                (it.cuerpo || '').toLowerCase().includes(q)
            );
        });

        if (items.length === 0) {
            joomlaHistoryList.innerHTML = '<div class="history-empty">No hay publicaciones guardadas en el historial todavía. Se guardan automáticamente al copiar, descargar o exportar una noticia.</div>';
            return;
        }

        joomlaHistoryList.innerHTML = '';
        items.forEach((item) => {
            const row = document.createElement('div');
            row.className = 'history-item';
            const dt = new Date(item.savedAt || Date.now());
            const dateStr = dt.toLocaleDateString('es-EC', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
            row.innerHTML = `
                <div class="history-item-main">
                    <div class="history-item-title">${utils.escapeHtml(item.titulo || 'Sin título')}</div>
                    <div class="history-item-meta">
                        <span>${utils.escapeHtml(item.carpeta || 'Sin carpeta')}</span>
                        <span>•</span>
                        <span>${utils.escapeHtml(dateStr)}</span>
                    </div>
                </div>
                <div class="history-item-actions">
                    <button type="button" class="btn-tool is-paste" data-action="load">Cargar</button>
                    <button type="button" class="btn-tool is-trash" data-action="delete" title="Eliminar del historial">×</button>
                </div>
            `;
            row.querySelector('[data-action="load"]').addEventListener('click', () => {
                if (jmTitulo) jmTitulo.value = item.titulo || '';
                if (jmFecha) jmFecha.value = item.fecha || '';
                if (jmCarpeta) jmCarpeta.value = item.carpeta || '';
                if (jmResumen) {
                    jmResumen.value = item.resumen || '';
                    jmResumen.dataset.userEdited = 'true';
                }
                if (jmCuerpo) jmCuerpo.value = item.cuerpo || '';
                if (selJmNewsIndex && item.newsIndex) selJmNewsIndex.value = item.newsIndex;
                api.renderJoomlaTool();
                closeHistoryModal();
                api.showToast(ICO_OK, 'Noticia restaurada desde el historial');
            });
            row.querySelector('[data-action="delete"]').addEventListener('click', () => {
                storage.removeJoomlaHistory(item.id);
                updateHistoryCounter();
                renderHistoryList(historySearchInput ? historySearchInput.value : '');
            });
            joomlaHistoryList.appendChild(row);
        });
    }

    function openHistoryModal() {
        if (!historyModal) return;
        renderHistoryList('');
        if (historySearchInput) historySearchInput.value = '';
        historyModal.classList.add('is-open');
        historyModal.setAttribute('aria-hidden', 'false');
        if (releaseHistoryTrap) releaseHistoryTrap();
        releaseHistoryTrap = utils.activateFocusTrap(historyModal.querySelector('.modal-card'));
    }

    function closeHistoryModal() {
        if (!historyModal) return;
        historyModal.classList.remove('is-open');
        historyModal.setAttribute('aria-hidden', 'true');
        if (releaseHistoryTrap) {
            releaseHistoryTrap();
            releaseHistoryTrap = null;
        }
    }

    if (btnOpenJoomlaHistory) btnOpenJoomlaHistory.addEventListener('click', openHistoryModal);
    if (btnCloseHistoryModal) btnCloseHistoryModal.addEventListener('click', closeHistoryModal);
    if (historyModal) {
        historyModal.addEventListener('click', (e) => {
            if (e.target === historyModal) closeHistoryModal();
        });
    }
    if (historySearchInput) {
        historySearchInput.addEventListener('input', () => renderHistoryList(historySearchInput.value));
    }
    if (btnClearAllHistory) {
        btnClearAllHistory.addEventListener('click', () => {
            storage.clearJoomlaHistory();
            updateHistoryCounter();
            renderHistoryList('');
            api.showToast(ICO_INFO, 'Historial vaciado');
        });
    }
    updateHistoryCounter();

    // Paquete completo de noticia (.zip): HTML + Resumen WA + Fotos procesadas
    async function renderImageEntryBlob(img, targetW, targetH, fmt, qual, targetKBNum) {
        const off = document.createElement('canvas');
        off.width = targetW;
        off.height = targetH;
        const ctx = off.getContext('2d');
        ctx.fillStyle = '#111827';
        ctx.fillRect(0, 0, targetW, targetH);
        const scale = Math.max(targetW / img.width, targetH / img.height);
        const dw = img.width * scale;
        const dh = img.height * scale;
        ctx.drawImage(img, (targetW - dw) / 2, (targetH - dh) / 2, dw, dh);
        const chkBanner = document.getElementById('chkWatermarkBanner');
        if (chkBanner && chkBanner.checked) {
            api.drawMilitaryWatermarkBanner(ctx, targetW, targetH);
        }
        return await api.getStrictOptimizedBlob(off, fmt, qual, targetKBNum);
    }

    if (btnJmExportZip) {
        btnJmExportZip.addEventListener('click', async () => {
            const rawHtml = api.getRawJoomlaCode();
            if (!rawHtml) return;
            recordCurrentPublication();

            const folderClean = (jmCarpeta ? jmCarpeta.value.trim() : 'noticia')
                .replace(/^\/+|\/+$/g, '')
                .replace(/[^a-zA-Z0-9/_-]+/g, '_') || 'noticia';
            const titulo = jmTitulo ? jmTitulo.value.trim() : 'Noticia';
            const resumen = jmResumen ? jmResumen.value.trim() : '';
            const waTxt = `*${titulo}*\n\n${resumen}\n\nMás información en: https://ejercitoecuatoriano.mil.ec\nCarpeta servidor: ${jmCarpeta ? jmCarpeta.value.trim() : ''}\n`;

            const entries = [
                { name: 'noticia_sp_page_builder.html', data: rawHtml },
                { name: 'difusion_whatsapp.txt', data: waTxt }
            ];

            // Adjuntar fotos del Redimensionador Pro si hay alguna cargada
            const batch = api.getBatchCropFiles() || [];
            const singleImg = api.getCurrentImg();
            const fmt = api.getExportFormat() || 'image/webp';
            const ext = (api.getFormatShortName(fmt) || 'WEBP').toLowerCase();
            const targetW = parseInt((document.getElementById('inputTargetW') || {}).value, 10) || 1914;
            const targetH = parseInt((document.getElementById('inputTargetH') || {}).value, 10) || 1350;
            const qual = parseFloat((document.getElementById('selExportQuality') || {}).value) || 0.90;
            const selSize = document.getElementById('selTargetFileSize');
            const targetKBNum = (!selSize || selSize.value === 'auto') ? 'auto' : parseFloat(selSize.value);

            api.showToast(ICO_INFO, 'Empaquetando noticia (.zip)...');

            if (batch.length > 0) {
                for (let i = 0; i < batch.length; i++) {
                    const b = await renderImageEntryBlob(batch[i].img, targetW, targetH, fmt, qual, targetKBNum);
                    if (b) entries.push({ name: `${folderClean}/${i + 1}.${ext}`, data: b });
                }
            } else if (singleImg) {
                const cropCanvas = document.getElementById('cropCanvas');
                if (cropCanvas) {
                    const b = await api.getStrictOptimizedBlob(cropCanvas, fmt, qual, targetKBNum);
                    if (b) entries.push({ name: `${folderClean}/1.${ext}`, data: b });
                }
            }

            const zipBlob = await utils.createZipBlob(entries);
            const zipName = `paquete_noticia_${folderClean.replace(/\//g, '_')}.zip`;
            utils.downloadBlob(zipBlob, zipName);
            const photoCount = entries.length - 2;
            api.showToast(
                ICO_OK,
                photoCount > 0
                    ? `Paquete .zip descargado (HTML + ${photoCount} foto${photoCount > 1 ? 's' : ''})`
                    : 'Paquete .zip descargado (HTML + texto WhatsApp)'
            );
        });
    }

    // ======================================================================
    // 3. FORMATEADOR DE BOLETINES: AUTOGUARDADO, SUGERENCIA PROVINCIA Y
    //    PIPELINE DIRECTO → PUBLICADOR JOOMLA
    // ======================================================================
    const htmlInput = document.getElementById('htmlInput');
    const htmlProvSuggest = document.getElementById('htmlProvSuggest');
    const btnHtmlSendToJoomla = document.getElementById('btnHtmlSendToJoomla');

    if (htmlInput) {
        const savedHtmlDraft = storage.loadDraft('DRAFT_HTML');
        if (savedHtmlDraft && savedHtmlDraft.text) {
            htmlInput.value = savedHtmlDraft.text;
            api.renderSimpleHtml();
        }

        const updateHtmlProvinceSuggest = () => {
            if (!htmlProvSuggest) return;
            const txt = htmlInput.value.trim();
            if (!txt || txt.startsWith('#')) {
                htmlProvSuggest.style.display = 'none';
                return;
            }
            const detected = utils.detectProvinceFromText(txt);
            if (detected) {
                htmlProvSuggest.textContent = `Sugerido: ${detected.label} (clic)`;
                htmlProvSuggest.dataset.prov = detected.code;
                htmlProvSuggest.style.display = 'inline-flex';
            } else {
                htmlProvSuggest.style.display = 'none';
            }
        };

        const saveHtmlDraftDebounced = utils.debounce(() => {
            if (htmlInput.value.trim()) {
                storage.saveDraft('DRAFT_HTML', { text: htmlInput.value });
            } else {
                storage.clearDraft('DRAFT_HTML');
            }
        }, 450);

        htmlInput.addEventListener('input', () => {
            updateHtmlProvinceSuggest();
            saveHtmlDraftDebounced();
        });
        updateHtmlProvinceSuggest();

        if (htmlProvSuggest) {
            htmlProvSuggest.addEventListener('click', () => {
                const prov = htmlProvSuggest.dataset.prov;
                if (!prov) return;
                const sep = (document.getElementById('selSeparator') || {}).value || '|';
                api.setProvinceInField(htmlInput, prov, api.renderSimpleHtml, sep);
                htmlProvSuggest.style.display = 'none';
            });
        }
    }

    if (btnHtmlSendToJoomla && htmlInput && jmCuerpo) {
        btnHtmlSendToJoomla.addEventListener('click', () => {
            const txt = htmlInput.value.trim();
            if (!txt) {
                api.showToast(ICO_WARN, 'Pega primero un comunicado para enviarlo a Joomla');
                return;
            }
            jmCuerpo.value = txt;
            // Si no hay título todavía, sugerir la primera oración corta
            if (jmTitulo && !jmTitulo.value.trim()) {
                const cleanFirst = api.toNormalText(txt).replace(/^#[^\s|:-]+\s*[|:-]?\s*/, '').split(/[.!\n]/)[0].trim();
                if (cleanFirst.length >= 12 && cleanFirst.length <= 140) {
                    jmTitulo.value = cleanFirst.toUpperCase();
                }
            }
            api.renderJoomlaTool();
            api.switchTool('joomla');
            api.showToast(ICO_OK, 'Comunicado transferido al Publicador Web Joomla');
        });
    }

    // Sincronizar ARIA en pestañas del Formateador
    ['tabViewCode', 'tabViewPreview', 'tabViewWhatsApp'].forEach((id) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.setAttribute('role', 'tab');
        el.addEventListener('click', () => {
            ['tabViewCode', 'tabViewPreview', 'tabViewWhatsApp'].forEach((otherId) => {
                const o = document.getElementById(otherId);
                if (o) o.setAttribute('aria-selected', o === el ? 'true' : 'false');
            });
        });
    });

    // ======================================================================
    // 4. BOLD ITALIC: AUTOGUARDADO Y LÍMITE X (280 CARACTERES)
    // ======================================================================
    const boldInput = document.getElementById('input');
    const statXLimit = document.getElementById('statXLimit');

    if (boldInput) {
        const savedBoldDraft = storage.loadDraft('DRAFT_BOLD');
        if (savedBoldDraft && savedBoldDraft.text) {
            boldInput.value = savedBoldDraft.text;
            api.renderBoldItalic();
        }

        const updateSocialCounter = () => {
            if (!statXLimit) return;
            const len = [...boldInput.value].length;
            statXLimit.textContent = `X: ${len}/280`;
            statXLimit.classList.toggle('is-over', len > 280);
            statXLimit.classList.toggle('is-near', len > 240 && len <= 280);
        };

        const saveBoldDraftDebounced = utils.debounce(() => {
            if (boldInput.value.trim()) storage.saveDraft('DRAFT_BOLD', { text: boldInput.value });
            else storage.clearDraft('DRAFT_BOLD');
        }, 450);

        boldInput.addEventListener('input', () => {
            updateSocialCounter();
            saveBoldDraftDebounced();
        });
        updateSocialCounter();
    }

    // ======================================================================
    // 5. COMPRESOR VIDEO <1MB: LÍNEA DE TIEMPO DUAL + ALERTA DE BITRATE
    // ======================================================================
    const videoEl = document.getElementById('videoOriginalElement');
    const inputTrimStart = document.getElementById('inputTrimStart');
    const inputTrimEnd = document.getElementById('inputTrimEnd');
    const rangeStartVis = document.getElementById('rangeTrimStartVis');
    const rangeEndVis = document.getElementById('rangeTrimEndVis');
    const timelineFill = document.getElementById('videoTimelineFill');
    const timelineLabel = document.getElementById('videoTimelineRangeLabel');
    const videoQualityAlert = document.getElementById('videoQualityAlert');
    const videoQualityAlertText = document.getElementById('videoQualityAlertText');

    function fmtMMSS(secs) {
        const s = Math.max(0, Math.floor(secs || 0));
        return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    }

    function syncVideoTimelineAndQuality() {
        const dur = api.getVideoDuration() || 0;
        const s = parseFloat(inputTrimStart ? inputTrimStart.value : 0) || 0;
        const e = parseFloat(inputTrimEnd ? inputTrimEnd.value : dur) || dur;

        if (rangeStartVis && rangeEndVis && dur > 0) {
            rangeStartVis.max = dur.toFixed(1);
            rangeEndVis.max = dur.toFixed(1);
            rangeStartVis.value = Math.min(s, dur).toFixed(1);
            rangeEndVis.value = Math.min(Math.max(e, s + 0.5), dur).toFixed(1);
            const pStart = (s / dur) * 100;
            const pEnd = (Math.min(e, dur) / dur) * 100;
            if (timelineFill) {
                timelineFill.style.left = `${pStart}%`;
                timelineFill.style.width = `${Math.max(1, pEnd - pStart)}%`;
            }
            if (timelineLabel) timelineLabel.textContent = `${fmtMMSS(s)} — ${fmtMMSS(e)} (${(e - s).toFixed(1)}s)`;
        } else if (timelineLabel) {
            timelineLabel.textContent = '00:00 — 00:00';
        }

        // Alerta preventiva de calidad / bitrate
        if (videoQualityAlert && videoQualityAlertText && dur > 0) {
            const clipDur = Math.max(0.5, e - s);
            const limitSel = document.getElementById('selTopbarMaxLimit');
            const customVal = document.getElementById('inputCustomLimitVal');
            const customUnit = document.getElementById('selCustomLimitUnit');
            let targetKB = 950;
            if (limitSel && limitSel.value !== 'custom') {
                targetKB = parseFloat(limitSel.value) || 950;
            } else if (customVal) {
                const v = parseFloat(customVal.value) || 1;
                targetKB = (customUnit && customUnit.value === 'KB') ? v : v * 1024;
            }
            const estKbps = Math.round(((targetKB * 1024 * 0.85) * 8) / clipDur / 1000);
            if (estKbps < 180) {
                videoQualityAlertText.textContent = `Fragmento largo (${clipDur.toFixed(0)}s) para ${(targetKB / 1024).toFixed(2)} MB (~${estKbps} kbps). Se recomienda recortar a 15–30s para máxima nitidez.`;
                videoQualityAlert.style.display = 'flex';
            } else {
                videoQualityAlert.style.display = 'none';
            }
        }
    }

    if (rangeStartVis && rangeEndVis) {
        rangeStartVis.addEventListener('input', () => {
            let s = parseFloat(rangeStartVis.value) || 0;
            let e = parseFloat(rangeEndVis.value) || 0;
            if (s > e - 0.5) {
                s = Math.max(0, e - 0.5);
                rangeStartVis.value = s.toFixed(1);
            }
            api.setTrimRange(s, e, 'custom');
            if (videoEl && !isNaN(s)) videoEl.currentTime = s;
            syncVideoTimelineAndQuality();
        });
        rangeEndVis.addEventListener('input', () => {
            let s = parseFloat(rangeStartVis.value) || 0;
            let e = parseFloat(rangeEndVis.value) || 0;
            if (e < s + 0.5) {
                e = Math.min(parseFloat(rangeEndVis.max) || 0, s + 0.5);
                rangeEndVis.value = e.toFixed(1);
            }
            api.setTrimRange(s, e, 'custom');
            if (videoEl && !isNaN(e)) videoEl.currentTime = Math.max(0, e - 0.2);
            syncVideoTimelineAndQuality();
        });
    }

    if (videoEl) videoEl.addEventListener('loadedmetadata', () => setTimeout(syncVideoTimelineAndQuality, 80));
    [inputTrimStart, inputTrimEnd, document.getElementById('selTopbarMaxLimit'), document.getElementById('btnApplyCustomLimit')].forEach((el) => {
        if (el) el.addEventListener('change', () => setTimeout(syncVideoTimelineAndQuality, 50));
    });
    document.querySelectorAll('.chip-trim, #limitPresetChips .chip-prov').forEach((btn) => {
        btn.addEventListener('click', () => setTimeout(syncVideoTimelineAndQuality, 60));
    });

    // ======================================================================
    // 6. REDIMENSIONADOR PRO: CTRL+V, CINTILLA PERSONALIZABLE, ALERTA BAJA
    //    RESOLUCIÓN Y DESCARGA DE LOTE EN UN SOLO .ZIP
    // ======================================================================
    const chkWatermarkBanner = document.getElementById('chkWatermarkBanner');
    const rowBannerCustom = document.getElementById('rowBannerCustom');
    const inputBannerLeft = document.getElementById('inputBannerLeft');
    const inputBannerRight = document.getElementById('inputBannerRight');
    const cropLowResAlert = document.getElementById('cropLowResAlert');
    const cropLowResAlertText = document.getElementById('cropLowResAlertText');
    const btnDownloadBatchZip = document.getElementById('btnDownloadBatchZip');
    const btnDownloadBatchZipLabel = document.getElementById('btnDownloadBatchZipLabel');
    const btnDownloadBatchAll = document.getElementById('btnDownloadBatchAll');
    const inputTargetW = document.getElementById('inputTargetW');
    const inputTargetH = document.getElementById('inputTargetH');

    if (chkWatermarkBanner && rowBannerCustom) {
        const syncBannerRow = () => {
            rowBannerCustom.style.display = chkWatermarkBanner.checked ? 'grid' : 'none';
        };
        chkWatermarkBanner.addEventListener('change', syncBannerRow);
        syncBannerRow();
    }
    [inputBannerLeft, inputBannerRight].forEach((el) => {
        if (el) el.addEventListener('input', () => api.renderCropCanvas());
    });

    // Pegar imagen directa con Ctrl+V
    document.addEventListener('paste', (e) => {
        const items = e.clipboardData && e.clipboardData.items;
        if (!items) return;
        const imgFiles = [];
        for (const item of items) {
            if (item.kind === 'file' && item.type.startsWith('image/')) {
                const file = item.getAsFile();
                if (file) imgFiles.push(file);
            }
        }
        if (imgFiles.length === 0) return;

        // Si no estamos en la pestaña Redimensionador Pro, cambiar a ella automáticamente
        const cardImage = document.getElementById('cardImageCrop');
        if (cardImage && cardImage.classList.contains('is-hidden')) {
            api.switchTool('image', { silent: true });
        }
        e.preventDefault();
        api.handleImageSelection(imgFiles);
        api.showToast(ICO_OK, `Imagen pegada desde el portapapeles (${imgFiles.length})`);
    });

    // Alerta de baja resolución (upscaling > 15%) y sincronización del botón ZIP de lote
    function checkCropLowResAndBatch() {
        const img = api.getCurrentImg();
        const tw = parseInt(inputTargetW ? inputTargetW.value : 0, 10) || 0;
        const th = parseInt(inputTargetH ? inputTargetH.value : 0, 10) || 0;
        if (cropLowResAlert && cropLowResAlertText && img && tw > 0 && th > 0) {
            const ratioW = tw / img.width;
            const ratioH = th / img.height;
            if (ratioW > 1.15 || ratioH > 1.15) {
                cropLowResAlertText.textContent = `Resolución original (${img.width}×${img.height} px) menor al destino (${tw}×${th} px). Se ampliará y podría perder nitidez.`;
                cropLowResAlert.style.display = 'flex';
            } else {
                cropLowResAlert.style.display = 'none';
            }
        } else if (cropLowResAlert) {
            cropLowResAlert.style.display = 'none';
        }

        const batch = api.getBatchCropFiles() || [];
        if (btnDownloadBatchZip) {
            if (batch.length > 1) {
                btnDownloadBatchZip.style.display = 'inline-flex';
                if (btnDownloadBatchZipLabel) {
                    btnDownloadBatchZipLabel.textContent = `Descargar Lote .zip (${batch.length} fotos)`;
                }
                if (btnDownloadBatchAll) {
                    const sp = btnDownloadBatchAll.querySelector('span');
                    if (sp) sp.textContent = '1×1';
                }
            } else {
                btnDownloadBatchZip.style.display = 'none';
            }
        }
    }

    // Observar cambios de tamaño/presets/carga de lote
    [inputTargetW, inputTargetH].forEach((el) => {
        if (el) el.addEventListener('input', checkCropLowResAndBatch);
    });
    document.querySelectorAll('.btn-dim-preset, #btnSwapDim, #btnLoadExampleImg, #btnRemoveImg').forEach((btn) => {
        btn.addEventListener('click', () => setTimeout(checkCropLowResAndBatch, 180));
    });
    const imgFileInput = document.getElementById('imgFileInput');
    if (imgFileInput) {
        imgFileInput.addEventListener('change', () => setTimeout(checkCropLowResAndBatch, 450));
    }
    const batchThumbBar = document.getElementById('batchThumbnailsBar');
    if (batchThumbBar && typeof MutationObserver !== 'undefined') {
        new MutationObserver(() => checkCropLowResAndBatch()).observe(batchThumbBar, { attributes: true, childList: true, subtree: true });
    }

    // Descargar Lote de Fotos como único archivo .zip
    if (btnDownloadBatchZip) {
        btnDownloadBatchZip.addEventListener('click', async () => {
            const batch = api.getBatchCropFiles() || [];
            if (batch.length === 0) return;
            const targetW = parseInt(inputTargetW ? inputTargetW.value : 1914, 10) || 1914;
            const targetH = parseInt(inputTargetH ? inputTargetH.value : 1350, 10) || 1350;
            const selSize = document.getElementById('selTargetFileSize');
            const targetKBNum = (!selSize || selSize.value === 'auto') ? 'auto' : parseFloat(selSize.value);
            const qual = parseFloat((document.getElementById('selExportQuality') || {}).value) || 0.90;
            const fmt = api.getExportFormat() || 'image/webp';
            const ext = (api.getFormatShortName(fmt) || 'WEBP').toLowerCase();

            btnDownloadBatchZip.disabled = true;
            api.showToast(ICO_INFO, `Generando ZIP con ${batch.length} fotos (${targetW}×${targetH})...`);
            try {
                const entries = [];
                for (let i = 0; i < batch.length; i++) {
                    const blob = await renderImageEntryBlob(batch[i].img, targetW, targetH, fmt, qual, targetKBNum);
                    if (blob) entries.push({ name: `${i + 1}.${ext}`, data: blob });
                }
                const zipBlob = await utils.createZipBlob(entries);
                utils.downloadBlob(zipBlob, `galeria_${entries.length}_fotos_${targetW}x${targetH}.zip`);
                api.showToast(ICO_OK, `¡Lote ZIP descargado con ${entries.length} fotos!`);
            } catch (err) {
                api.showToast(ICO_WARN, 'Error al crear el ZIP: ' + err.message);
            } finally {
                btnDownloadBatchZip.disabled = false;
            }
        });
    }

    // ======================================================================
    // 7. GESTOR PDF: PRESETS DE MARCA, CORTINA ANTES/DESPUÉS Y ZOOM/PAN
    // ======================================================================
    const wmPresetsList = document.getElementById('wmPresetsList');
    const btnSaveWmPreset = document.getElementById('btnSaveWmPreset');

    function applyWatermarkPreset(preset) {
        const setVal = (id, val) => {
            const el = document.getElementById(id);
            if (el) el.value = val;
        };
        setVal('inputWmLine1', preset.line1 || '');
        setVal('inputWmLine2', preset.line2 || '');
        setVal('inputWmColor', preset.color || '#CF0A2C');
        setVal('rangeWmOpacity', preset.opacity || 14);
        setVal('rangeWmSize', preset.size || 10);
        setVal('rangeWmAngle', preset.angle || 38);
        setVal('rangeWmSpacing', preset.spacing || 100);
        setVal('selWmLayout', preset.layout || 'tiled');

        const setText = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
        setText('valWmOpacity', (preset.opacity || 14) + '%');
        setText('valWmSize', (preset.size || 10) + ' pt');
        setText('valWmAngle', (preset.angle || 38) + '°');
        setText('valWmSpacing', (preset.spacing || 100) + '%');

        api.scheduleWatermarkRefresh();
        api.showToast(ICO_OK, `Perfil aplicado: ${preset.name}`);
    }

    function renderWatermarkPresets() {
        if (!wmPresetsList) return;
        const presets = storage.getAllWatermarkPresets();
        wmPresetsList.innerHTML = '';
        presets.forEach((preset) => {
            const wrap = document.createElement('span');
            wrap.className = 'wm-preset-pill';
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'wm-preset-apply';
            btn.innerHTML = `<span class="wm-dot" style="background:${utils.escapeHtml(preset.color)}"></span>${utils.escapeHtml(preset.name)}`;
            btn.addEventListener('click', () => applyWatermarkPreset(preset));
            wrap.appendChild(btn);

            if (preset.custom) {
                const del = document.createElement('button');
                del.type = 'button';
                del.className = 'wm-preset-del';
                del.textContent = '×';
                del.title = 'Eliminar perfil';
                del.addEventListener('click', () => {
                    storage.deleteCustomWatermarkPreset(preset.id);
                    renderWatermarkPresets();
                });
                wrap.appendChild(del);
            }
            wmPresetsList.appendChild(wrap);
        });
    }
    renderWatermarkPresets();

    if (btnSaveWmPreset) {
        btnSaveWmPreset.addEventListener('click', () => {
            const line1 = (document.getElementById('inputWmLine1') || {}).value || '';
            if (!line1.trim()) {
                api.showToast(ICO_WARN, 'Escribe primero el texto de tu marca de agua');
                return;
            }
            const name = global.prompt('Nombre para guardar este perfil de marca:', line1.trim().slice(0, 28));
            if (!name || !name.trim()) return;
            storage.saveCustomWatermarkPreset({
                name: name.trim(),
                line1,
                line2: (document.getElementById('inputWmLine2') || {}).value || '',
                color: (document.getElementById('inputWmColor') || {}).value || '#CF0A2C',
                opacity: (document.getElementById('rangeWmOpacity') || {}).value || 14,
                size: (document.getElementById('rangeWmSize') || {}).value || 10,
                angle: (document.getElementById('rangeWmAngle') || {}).value || 38,
                spacing: (document.getElementById('rangeWmSpacing') || {}).value || 100,
                layout: (document.getElementById('selWmLayout') || {}).value || 'tiled'
            });
            renderWatermarkPresets();
            api.showToast(ICO_OK, `Perfil "${name.trim()}" guardado`);
        });
    }

    // Cortina comparadora Antes / Después + Zoom en PDF
    const btnViewSplit = document.getElementById('btnViewSplit');
    const btnViewCleaned = document.getElementById('btnViewCleaned');
    const btnViewOriginal = document.getElementById('btnViewOriginal');
    const pdfOriginalSplitCanvas = document.getElementById('pdfOriginalSplitCanvas');
    const pdfSplitDivider = document.getElementById('pdfSplitDivider');
    const pdfSplitRange = document.getElementById('pdfSplitRange');
    const pdfCompareStack = document.getElementById('pdfCompareStack');
    const lblPdfZoom = document.getElementById('lblPdfZoom');
    const btnPdfZoomIn = document.getElementById('btnPdfZoomIn');
    const btnPdfZoomOut = document.getElementById('btnPdfZoomOut');
    const btnPdfZoomReset = document.getElementById('btnPdfZoomReset');

    let isPdfSplitActive = false;
    let pdfZoomLevel = 1.0;

    function updateSplitClip() {
        if (!pdfSplitRange || !pdfOriginalSplitCanvas || !pdfSplitDivider) return;
        const pct = Number(pdfSplitRange.value) || 50;
        pdfOriginalSplitCanvas.style.clipPath = `inset(0 ${100 - pct}% 0 0)`;
        pdfSplitDivider.style.left = `${pct}%`;
    }

    async function renderOriginalIntoSplitCanvas() {
        if (!isPdfSplitActive || !pdfOriginalSplitCanvas) return;
        const st = api.getPdfState();
        if (!st) return;

        if (st.imageObj) {
            pdfOriginalSplitCanvas.width = st.outputCanvas.width;
            pdfOriginalSplitCanvas.height = st.outputCanvas.height;
            const ctx = pdfOriginalSplitCanvas.getContext('2d');
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, pdfOriginalSplitCanvas.width, pdfOriginalSplitCanvas.height);
            ctx.drawImage(st.imageObj, 0, 0, pdfOriginalSplitCanvas.width, pdfOriginalSplitCanvas.height);
            updateSplitClip();
            return;
        }

        if (st.originalDoc) {
            try {
                const page = await st.originalDoc.getPage(st.currentPage);
                const viewport = page.getViewport({ scale: 2.0 });
                pdfOriginalSplitCanvas.width = Math.floor(viewport.width);
                pdfOriginalSplitCanvas.height = Math.floor(viewport.height);
                const ctx = pdfOriginalSplitCanvas.getContext('2d');
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, pdfOriginalSplitCanvas.width, pdfOriginalSplitCanvas.height);
                await page.render({ canvasContext: ctx, viewport }).promise;
                updateSplitClip();
            } catch (_) {}
        }
    }

    function setSplitMode(active) {
        isPdfSplitActive = active;
        if (btnViewSplit) btnViewSplit.classList.toggle('is-active', active);
        if (pdfOriginalSplitCanvas) pdfOriginalSplitCanvas.style.display = active ? 'block' : 'none';
        if (pdfSplitDivider) pdfSplitDivider.style.display = active ? 'flex' : 'none';
        if (pdfSplitRange) pdfSplitRange.style.display = active ? 'block' : 'none';
        if (active) {
            if (btnViewCleaned) btnViewCleaned.classList.remove('is-active');
            if (btnViewOriginal) btnViewOriginal.classList.remove('is-active');
            renderOriginalIntoSplitCanvas();
        }
    }

    if (btnViewSplit) {
        btnViewSplit.addEventListener('click', () => {
            // Asegurar que el canvas base muestra la versión procesada ("Sin Marca" o "Con Marca")
            if (btnViewCleaned) btnViewCleaned.click();
            setSplitMode(true);
        });
    }
    if (btnViewCleaned) btnViewCleaned.addEventListener('click', () => setSplitMode(false));
    if (btnViewOriginal) btnViewOriginal.addEventListener('click', () => setSplitMode(false));
    if (pdfSplitRange) pdfSplitRange.addEventListener('input', updateSplitClip);

    document.addEventListener('opsic:pdf-rendered', () => {
        if (isPdfSplitActive) renderOriginalIntoSplitCanvas();
    });

    function applyPdfZoom(nextZoom) {
        pdfZoomLevel = Math.min(2.5, Math.max(0.6, Math.round(nextZoom * 10) / 10));
        if (pdfCompareStack) {
            pdfCompareStack.style.width = `${Math.round(pdfZoomLevel * 100)}%`;
        }
        if (lblPdfZoom) lblPdfZoom.textContent = `${Math.round(pdfZoomLevel * 100)}%`;
    }

    if (btnPdfZoomIn) btnPdfZoomIn.addEventListener('click', () => applyPdfZoom(pdfZoomLevel + 0.25));
    if (btnPdfZoomOut) btnPdfZoomOut.addEventListener('click', () => applyPdfZoom(pdfZoomLevel - 0.25));
    if (btnPdfZoomReset) btnPdfZoomReset.addEventListener('click', () => applyPdfZoom(1.0));

    // ======================================================================
    // 8. PALETA DE COMANDOS RÁPIDA (Ctrl + K)
    // ======================================================================
    const cmdModal = document.getElementById('cmdPaletteModal');
    const cmdInput = document.getElementById('cmdPaletteInput');
    const cmdList = document.getElementById('cmdPaletteList');
    const btnOpenCmdPalette = document.getElementById('btnOpenCmdPalette');
    let releaseCmdTrap = null;
    let cmdSelectedIndex = 0;
    let filteredCommands = [];

    const COMMANDS = [
        { group: 'Herramientas', label: 'Publicador Web Joomla (SP Page Builder)', kbd: 'Ctrl+Shift+1', run: () => api.switchTool('joomla') },
        { group: 'Herramientas', label: 'Formateador Rápido de Boletines', kbd: 'Ctrl+Shift+2', run: () => api.switchTool('html') },
        { group: 'Herramientas', label: 'Transformador Bold Italic / Unicode', kbd: 'Ctrl+Shift+3', run: () => api.switchTool('bold') },
        { group: 'Herramientas', label: 'Compresor de Video (< 1 MB)', kbd: 'Ctrl+Shift+4', run: () => api.switchTool('video') },
        { group: 'Herramientas', label: 'Redimensionador y Encuadre Pro', kbd: 'Ctrl+Shift+5', run: () => api.switchTool('image') },
        { group: 'Herramientas', label: 'Descargador Universal de Video & Audio', kbd: 'Ctrl+Shift+6', run: () => api.switchTool('media') },
        { group: 'Herramientas', label: 'Gestor de Marca de Agua PDF (Quitar / Crear)', kbd: 'Ctrl+Shift+7', run: () => api.switchTool('pdfclean') },
        { group: 'Herramientas', label: 'Estudio de Mapa 3D del Ecuador (Video MP4/WebM)', kbd: 'Ctrl+Shift+8', run: () => api.switchTool('mapstudio') },
        { group: 'Acciones', label: 'Abrir Estudio de Mapa 3D en pestaña independiente', kbd: '', run: () => global.open('mapa-estudio/', '_blank', 'noopener') },
        { group: 'Acciones', label: 'Ver Historial Reciente de Noticias', kbd: '', run: () => { api.switchTool('joomla', { silent: true }); openHistoryModal(); } },
        { group: 'Acciones', label: 'Insertar fecha de hoy en Publicador Joomla', kbd: '', run: () => { api.switchTool('joomla', { silent: true }); const b = document.getElementById('btnFechaHoy'); if (b) b.click(); } },
        { group: 'Acciones', label: 'Exportar Paquete de Noticia (.zip)', kbd: '', run: () => { api.switchTool('joomla', { silent: true }); if (btnJmExportZip && !btnJmExportZip.disabled) btnJmExportZip.click(); } },
        { group: 'Acciones', label: 'Abrir Menú Lateral (Drawer)', kbd: 'Alt+M', run: () => api.openDrawer() },
        { group: 'Acciones', label: 'Ver Atajos de Teclado', kbd: '', run: () => api.openShortcutsModal() },
        { group: 'Apariencia', label: 'Tema: Día Claro Institucional', kbd: '', run: () => api.setTheme('light') },
        { group: 'Apariencia', label: 'Tema: Gris Táctico Noche', kbd: '', run: () => api.setTheme('dark') },
        { group: 'Apariencia', label: 'Tema: Negro OLED Militar', kbd: '', run: () => api.setTheme('oled') }
    ];

    function renderCmdList(query = '') {
        if (!cmdList) return;
        const q = query.toLowerCase().trim();
        filteredCommands = COMMANDS.filter((c) => !q || c.label.toLowerCase().includes(q) || c.group.toLowerCase().includes(q));
        cmdSelectedIndex = 0;

        if (filteredCommands.length === 0) {
            cmdList.innerHTML = '<div class="cmd-empty">No se encontraron comandos para esa búsqueda.</div>';
            return;
        }

        cmdList.innerHTML = '';
        filteredCommands.forEach((cmd, idx) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'cmd-item' + (idx === 0 ? ' is-selected' : '');
            btn.setAttribute('role', 'option');
            btn.innerHTML = `
                <span class="cmd-item-left">
                    <span class="cmd-group-tag">${utils.escapeHtml(cmd.group)}</span>
                    <span class="cmd-label">${utils.escapeHtml(cmd.label)}</span>
                </span>
                ${cmd.kbd ? `<span class="kbd-key">${utils.escapeHtml(cmd.kbd)}</span>` : ''}
            `;
            btn.addEventListener('click', () => {
                closeCmdPalette();
                cmd.run();
            });
            cmdList.appendChild(btn);
        });
    }

    function updateCmdSelection() {
        if (!cmdList) return;
        const items = cmdList.querySelectorAll('.cmd-item');
        items.forEach((el, idx) => {
            el.classList.toggle('is-selected', idx === cmdSelectedIndex);
            if (idx === cmdSelectedIndex && el.scrollIntoView) {
                el.scrollIntoView({ block: 'nearest' });
            }
        });
    }

    function openCmdPalette() {
        if (!cmdModal) return;
        api.closeDrawer();
        api.closeShortcutsModal();
        closeHistoryModal();
        cmdModal.classList.add('is-open');
        cmdModal.setAttribute('aria-hidden', 'false');
        if (cmdInput) cmdInput.value = '';
        renderCmdList('');
        if (releaseCmdTrap) releaseCmdTrap();
        releaseCmdTrap = utils.activateFocusTrap(cmdModal.querySelector('.modal-card'));
        if (cmdInput) setTimeout(() => cmdInput.focus(), 40);
    }

    function closeCmdPalette() {
        if (!cmdModal) return;
        cmdModal.classList.remove('is-open');
        cmdModal.setAttribute('aria-hidden', 'true');
        if (releaseCmdTrap) {
            releaseCmdTrap();
            releaseCmdTrap = null;
        }
    }

    if (btnOpenCmdPalette) btnOpenCmdPalette.addEventListener('click', openCmdPalette);
    if (cmdModal) {
        cmdModal.addEventListener('click', (e) => {
            if (e.target === cmdModal) closeCmdPalette();
        });
    }
    if (cmdInput) {
        cmdInput.addEventListener('input', () => renderCmdList(cmdInput.value));
        cmdInput.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                if (filteredCommands.length > 0) {
                    cmdSelectedIndex = (cmdSelectedIndex + 1) % filteredCommands.length;
                    updateCmdSelection();
                }
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                if (filteredCommands.length > 0) {
                    cmdSelectedIndex = (cmdSelectedIndex - 1 + filteredCommands.length) % filteredCommands.length;
                    updateCmdSelection();
                }
            } else if (e.key === 'Enter') {
                e.preventDefault();
                const chosen = filteredCommands[cmdSelectedIndex];
                if (chosen) {
                    closeCmdPalette();
                    chosen.run();
                }
            }
        });
    }

    document.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
            e.preventDefault();
            if (cmdModal && cmdModal.classList.contains('is-open')) closeCmdPalette();
            else openCmdPalette();
        } else if (e.key === 'Escape') {
            if (cmdModal && cmdModal.classList.contains('is-open')) closeCmdPalette();
            if (historyModal && historyModal.classList.contains('is-open')) closeHistoryModal();
        }
    });

    // ======================================================================
    // 9. BANNER DE ACTUALIZACIÓN PWA EN VIVO
    // ======================================================================
    const pwaUpdateBanner = document.getElementById('pwaUpdateBanner');
    const btnPwaReload = document.getElementById('btnPwaReload');
    const btnPwaDismiss = document.getElementById('btnPwaDismiss');
    let waitingSwWorker = null;

    document.addEventListener('opsic:sw-update', (e) => {
        waitingSwWorker = e.detail && e.detail.worker;
        if (pwaUpdateBanner) pwaUpdateBanner.style.display = 'flex';
    });

    if (btnPwaReload) {
        btnPwaReload.addEventListener('click', () => {
            if (waitingSwWorker) {
                waitingSwWorker.postMessage({ type: 'SKIP_WAITING' });
            } else {
                global.location.reload();
            }
        });
    }
    if (btnPwaDismiss && pwaUpdateBanner) {
        btnPwaDismiss.addEventListener('click', () => {
            pwaUpdateBanner.style.display = 'none';
        });
    }
    if ('serviceWorker' in navigator) {
        let refreshing = false;
        navigator.serviceWorker.addEventListener('controllerchange', () => {
            if (refreshing) return;
            refreshing = true;
            global.location.reload();
        });
    }

    // ======================================================================
    // 10. ESTUDIO DE MAPA 3D: LOADER, PANTALLA COMPLETA Y PUENTE POSTMESSAGE
    // ======================================================================
    const mapStudioFrame = document.getElementById('mapStudioFrame');
    const mapStudioLoader = document.getElementById('mapStudioLoader');
    const mapStudioFrameWrap = document.getElementById('mapStudioFrameWrap');
    const btnReloadMapStudio = document.getElementById('btnReloadMapStudio');
    const btnFullscreenMapStudio = document.getElementById('btnFullscreenMapStudio');

    if (mapStudioFrame) {
        mapStudioFrame.addEventListener('load', () => {
            if (mapStudioLoader) mapStudioLoader.classList.add('is-hidden');
        });
    }

    if (btnReloadMapStudio && mapStudioFrame) {
        btnReloadMapStudio.addEventListener('click', () => {
            if (mapStudioLoader) mapStudioLoader.classList.remove('is-hidden');
            const targetSrc = mapStudioFrame.dataset.src || 'mapa-estudio/?embed=1';
            mapStudioFrame.setAttribute('src', targetSrc);
            api.showToast(ICO_INFO, 'Recargando Estudio de Mapa 3D…');
        });
    }

    if (btnFullscreenMapStudio && mapStudioFrameWrap) {
        btnFullscreenMapStudio.addEventListener('click', () => {
            if (document.fullscreenElement) {
                document.exitFullscreen().catch(() => {});
            } else if (mapStudioFrameWrap.requestFullscreen) {
                mapStudioFrameWrap.requestFullscreen().catch(() => {
                    api.showToast(ICO_WARN, 'Tu navegador bloqueó la pantalla completa; usa "Pestaña completa ↗"');
                });
            }
        });
    }

    global.addEventListener('message', async (e) => {
        if (!e || e.origin !== global.location.origin) return;
        const msg = e && e.data;
        if (!msg || typeof msg !== 'object' || typeof msg.type !== 'string') return;
        if (!msg.type.startsWith('opsic:')) return;

        if (msg.type === 'opsic:send-image' && typeof msg.dataUrl === 'string' && msg.dataUrl.startsWith('data:image/')) {
            try {
                const resp = await fetch(msg.dataUrl);
                const blob = await resp.blob();
                const filename = (msg.filename || 'mapa-ecuador-portada.png').replace(/[^a-zA-Z0-9._-]/g, '_');
                const file = new File([blob], filename, { type: blob.type || 'image/png' });
                api.switchTool('image', { silent: true });
                api.handleImageSelection([file]);
                api.showToast(ICO_OK, `Portada "${filename}" cargada en Redimensionador Pro`);
            } catch (_) {
                api.showToast(ICO_WARN, 'No se pudo transferir la portada al Redimensionador Pro');
            }
        } else if (msg.type === 'opsic:send-video' && msg.blob instanceof Blob) {
            try {
                const filename = (msg.filename || 'mapa-ecuador.mp4').replace(/[^a-zA-Z0-9._-]/g, '_');
                const file = new File([msg.blob], filename, { type: msg.blob.type || 'video/mp4' });
                api.switchTool('video', { silent: true });
                if (typeof api.handleVideoSelection === 'function') {
                    api.handleVideoSelection([file]);
                    api.showToast(ICO_OK, `Video "${filename}" cargado en Compresor < 1MB`);
                }
            } catch (_) {
                api.showToast(ICO_WARN, 'No se pudo transferir el video al Compresor < 1MB');
            }
        }
    });

    // Re-render inicial para sincronizar stepper, contador de resumen y tarjeta WA con el borrador restaurado
    api.renderJoomlaTool();
})(window);
