/* ==========================================================================
   OPSIC CORE: PERSISTENCIA LOCAL (BORRADORES, HISTORIAL, PLANTILLAS, PRESETS)
   ========================================================================== */
(function (global) {
    'use strict';

    const OPSIC = (global.OPSIC = global.OPSIC || {});

    const KEYS = {
        DRAFT_JOOMLA: 'opsic_draft_joomla_v4',
        DRAFT_HTML: 'opsic_draft_html_v4',
        DRAFT_BOLD: 'opsic_draft_bold_v4',
        HISTORY_JOOMLA: 'opsic_history_joomla_v4',
        DAILY_INDEX: 'opsic_daily_index_v4',
        CUSTOM_TEMPLATES: 'opsic_custom_templates_v4',
        WM_PRESETS: 'opsic_wm_presets_v4',
        LAST_TOOL: 'opsic_last_tool_v4'
    };

    const BUILTIN_TEMPLATES = [
        {
            id: 'mineria',
            name: 'Operación contra Minería Ilegal',
            province: 'ZamoraChinchipe',
            titulo: 'EJÉRCITO ECUATORIANO DESTRUYE MAQUINARIA Y MATERIAL EMPLEADO PARA MINERÍA ILEGAL EN ZAMORA CHINCHIPE',
            resumen: 'Efectivos militares ejecutaron una operación contra la minería ilícita y neutralizaron un campamento clandestino y maquinaria en Zamora Chinchipe.',
            cuerpo: '#ZamoraChinchipe | En una operación coordinada de seguridad territorial, efectivos del Ejército Ecuatoriano ejecutaron una incursión táctica en el sector minero, desarticulando un campamento clandestino de extracción ilícita.\n\nResultados:\n- 2 retroexcavadoras inhabilitadas.\n- 3 motobombas de succión.\n- 250 galones de combustible.\n- 1 campamento logístico con capacidad para 15 personas.\n\nEl personal militar mantiene patrullajes constantes y vigilancia estricta en el área de operaciones, reafirmando el compromiso soberano de proteger los recursos estratégicos del Estado.'
        },
        {
            id: 'camex',
            name: 'Operaciones CAMEX / Frontera',
            province: 'Esmeraldas',
            titulo: 'SOLDADOS EJECUTAN OPERACIONES DE CONTROL DE ARMAS, MUNICIONES Y EXPLOSIVOS EN LA FRONTERA',
            resumen: 'Unidades del Ejército Ecuatoriano intensificaron las operaciones CAMEX mediante retenes móviles y patrullajes permanentes en pasos fronterizos.',
            cuerpo: '#Esmeraldas | En el marco de las directivas de seguridad nacional, unidades del Ejército Ecuatoriano intensificaron las operaciones de Control de Armas, Municiones y Explosivos (CAMEX) a lo largo de ejes viales y pasos fronterizos.\n\nResultados:\n- 120 vehículos inspeccionados.\n- 2 armas de fuego tipo pistola sin permisos.\n- 45 municiones de diferentes calibres.\n- 3 teléfonos móviles decomisados.\n\nEstas acciones permanentes ratifican la presencia y control soberano de las FF.AA. en todo el territorio ecuatoriano.'
        },
        {
            id: 'inundacion',
            name: 'Ayuda Humanitaria / Riesgos',
            province: 'Guayas',
            titulo: 'EJÉRCITO ECUATORIANO DESPLIEGA CONTINGENTE HUMANITARIO Y APOYO LOGÍSTICO ANTE EMERGENCIA INVERNAL',
            resumen: 'Contingente militar despliega camiones tácticos y botes para evacuar a familias damnificadas y entregar kits de víveres en zonas afectadas.',
            cuerpo: '#Guayas | Ante la emergencia invernal registrada en las últimas horas, personal y medios logísticos del Ejército Ecuatoriano fueron movilizados de forma inmediata para brindar auxilio humanitario a las familias damnificadas.\n\nAcciones ejecutadas:\n- Evacuación segura de 35 familias hacia albergues temporales.\n- Entrega de 150 kits de víveres y agua potable.\n- Habilitación de rutas de acceso con vehículos tácticos.\n\nLas unidades militares permanecen en alerta permanente para colaborar con los comités de operaciones de emergencia cantonales y provinciales.'
        },
        {
            id: 'ceremonia',
            name: 'Ceremonia Militar / Relevo',
            province: 'Pichincha',
            titulo: 'SE REALIZÓ LA CEREMONIA MILITAR DE RELEVO DE MANDO EN EL FUERTE MILITAR',
            resumen: 'Con solemnidad castrense se desarrolló la ceremonia de relevo de mando de la unidad operativa con presencia de autoridades militares y civiles.',
            cuerpo: '#Pichincha | Con la solemnidad y disciplina características de la institución castrense, se llevó a cabo la ceremonia militar de relevo de mando de la unidad operativa.\n\nDurante el acto castrense, el comandante saliente agradeció el profesionalismo y lealtad demostrados por el personal bajo su mando, mientras que la nueva autoridad reafirmó su compromiso de continuar trabajando con honor y disciplina al servicio del Ecuador.\n\nLa ceremonia concluyó con el desfile de honor de las unidades formadas frente a las autoridades militares y civiles presentes.'
        }
    ];

    const BUILTIN_WM_PRESETS = [
        { id: 'ee', name: 'Ejército Ecuatoriano', line1: 'EJÉRCITO ECUATORIANO', line2: 'COMUNICACIÓN SOCIAL', color: '#CF0A2C', opacity: 14, size: 10, angle: 38, spacing: 100, layout: 'tiled' },
        { id: 'confidencial', name: 'CONFIDENCIAL', line1: 'CONFIDENCIAL', line2: 'EJÉRCITO ECUATORIANO', color: '#CF0A2C', opacity: 18, size: 12, angle: 38, spacing: 110, layout: 'tiled' },
        { id: 'dircom', name: 'USO INTERNO DIRCOM', line1: 'USO INTERNO - DIRCOM', line2: 'NO DIFUNDIR', color: '#0068AD', opacity: 14, size: 11, angle: 35, spacing: 105, layout: 'tiled' },
        { id: 'copia', name: 'COPIA CONTROLADA', line1: 'COPIA CONTROLADA', line2: '', color: '#64748b', opacity: 22, size: 28, angle: 40, spacing: 100, layout: 'center' }
    ];

    function readJson(key, fallback) {
        try {
            const raw = localStorage.getItem(key);
            if (!raw) return fallback;
            return JSON.parse(raw);
        } catch (_) {
            return fallback;
        }
    }

    function writeJson(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
            return true;
        } catch (_) {
            return false;
        }
    }

    function todayKey() {
        const d = new Date();
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }

    // Borradores
    function saveDraft(keyName, data) {
        const k = KEYS[keyName];
        if (!k) return false;
        return writeJson(k, { ...data, updatedAt: Date.now() });
    }

    function loadDraft(keyName) {
        const k = KEYS[keyName];
        if (!k) return null;
        return readJson(k, null);
    }

    function clearDraft(keyName) {
        const k = KEYS[keyName];
        if (!k) return;
        try { localStorage.removeItem(k); } catch (_) {}
    }

    // Historial de publicaciones Joomla (máx. 20)
    function getJoomlaHistory() {
        const list = readJson(KEYS.HISTORY_JOOMLA, []);
        return Array.isArray(list) ? list : [];
    }

    function addJoomlaHistory(entry) {
        if (!entry || (!entry.titulo && !entry.cuerpo)) return [];
        const list = getJoomlaHistory();
        const sig = `${(entry.titulo || '').trim().toLowerCase()}|${(entry.carpeta || '').trim()}`;
        const filtered = list.filter((item) => {
            const s = `${(item.titulo || '').trim().toLowerCase()}|${(item.carpeta || '').trim()}`;
            return s !== sig;
        });
        const newItem = {
            id: 'h_' + Date.now(),
            titulo: entry.titulo || 'Sin título',
            fecha: entry.fecha || '',
            carpeta: entry.carpeta || '',
            resumen: entry.resumen || '',
            cuerpo: entry.cuerpo || '',
            newsIndex: entry.newsIndex || '1',
            savedAt: Date.now()
        };
        const next = [newItem, ...filtered].slice(0, 20);
        writeJson(KEYS.HISTORY_JOOMLA, next);
        return next;
    }

    function removeJoomlaHistory(id) {
        const next = getJoomlaHistory().filter((item) => item.id !== id);
        writeJson(KEYS.HISTORY_JOOMLA, next);
        return next;
    }

    function clearJoomlaHistory() {
        writeJson(KEYS.HISTORY_JOOMLA, []);
    }

    // Contador diario automático de noticia (1..30)
    function getNextDailyNewsIndex() {
        const data = readJson(KEYS.DAILY_INDEX, null);
        const today = todayKey();
        if (!data || data.date !== today) return 1;
        return Math.min(30, Math.max(1, (parseInt(data.lastIndex, 10) || 0) + 1));
    }

    function recordDailyNewsIndex(idx) {
        const today = todayKey();
        const n = Math.min(30, Math.max(1, parseInt(idx, 10) || 1));
        const cur = readJson(KEYS.DAILY_INDEX, null);
        const maxN = (cur && cur.date === today) ? Math.max(cur.lastIndex || 0, n) : n;
        writeJson(KEYS.DAILY_INDEX, { date: today, lastIndex: maxN });
    }

    // Plantillas militares (integradas + personalizadas)
    function getCustomTemplates() {
        const list = readJson(KEYS.CUSTOM_TEMPLATES, []);
        return Array.isArray(list) ? list : [];
    }

    function getAllTemplates() {
        return [...BUILTIN_TEMPLATES, ...getCustomTemplates()];
    }

    function saveCustomTemplate(tpl) {
        const list = getCustomTemplates();
        const item = {
            id: 'tpl_' + Date.now(),
            name: (tpl.name || 'Plantilla personalizada').trim(),
            province: tpl.province || '',
            titulo: tpl.titulo || '',
            resumen: tpl.resumen || '',
            cuerpo: tpl.cuerpo || '',
            custom: true
        };
        const next = [item, ...list].slice(0, 15);
        writeJson(KEYS.CUSTOM_TEMPLATES, next);
        return item;
    }

    function deleteCustomTemplate(id) {
        const next = getCustomTemplates().filter((t) => t.id !== id);
        writeJson(KEYS.CUSTOM_TEMPLATES, next);
    }

    // Presets de marca de agua PDF
    function getAllWatermarkPresets() {
        const custom = readJson(KEYS.WM_PRESETS, []);
        return [...BUILTIN_WM_PRESETS, ...(Array.isArray(custom) ? custom : [])];
    }

    function saveCustomWatermarkPreset(preset) {
        const custom = readJson(KEYS.WM_PRESETS, []);
        const list = Array.isArray(custom) ? custom : [];
        const item = {
            id: 'wm_' + Date.now(),
            name: (preset.name || preset.line1 || 'Preset').trim().slice(0, 32),
            line1: preset.line1 || '',
            line2: preset.line2 || '',
            color: preset.color || '#CF0A2C',
            opacity: Number(preset.opacity) || 14,
            size: Number(preset.size) || 10,
            angle: Number(preset.angle) || 38,
            spacing: Number(preset.spacing) || 100,
            layout: preset.layout || 'tiled',
            custom: true
        };
        writeJson(KEYS.WM_PRESETS, [item, ...list].slice(0, 10));
        return item;
    }

    function deleteCustomWatermarkPreset(id) {
        const custom = readJson(KEYS.WM_PRESETS, []);
        if (!Array.isArray(custom)) return;
        writeJson(KEYS.WM_PRESETS, custom.filter((p) => p.id !== id));
    }

    // Herramienta activa
    function saveLastTool(toolName) {
        try { localStorage.setItem(KEYS.LAST_TOOL, toolName); } catch (_) {}
    }

    function getLastTool() {
        try { return localStorage.getItem(KEYS.LAST_TOOL) || 'joomla'; } catch (_) { return 'joomla'; }
    }

    OPSIC.storage = {
        KEYS,
        BUILTIN_TEMPLATES,
        BUILTIN_WM_PRESETS,
        saveDraft,
        loadDraft,
        clearDraft,
        getJoomlaHistory,
        addJoomlaHistory,
        removeJoomlaHistory,
        clearJoomlaHistory,
        getNextDailyNewsIndex,
        recordDailyNewsIndex,
        getAllTemplates,
        saveCustomTemplate,
        deleteCustomTemplate,
        getAllWatermarkPresets,
        saveCustomWatermarkPreset,
        deleteCustomWatermarkPreset,
        saveLastTool,
        getLastTool
    };
})(window);
