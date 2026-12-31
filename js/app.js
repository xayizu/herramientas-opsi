(function () {
            'use strict';

            // ==============================================================
            // 1. DICCIONARIOS Y FUNCIONES UNICODE
            // ==============================================================

            const ACCENTS = {
                'á': ['a', '\u0301'], 'é': ['e', '\u0301'], 'í': ['i', '\u0301'],
                'ó': ['o', '\u0301'], 'ú': ['u', '\u0301'],
                'Á': ['A', '\u0301'], 'É': ['E', '\u0301'], 'Í': ['I', '\u0301'],
                'Ó': ['O', '\u0301'], 'Ú': ['U', '\u0301'],
                'ñ': ['n', '\u0303'], 'Ñ': ['N', '\u0303']
            };

            const STYLES_CONFIG = {
                'bold-italic': { upper: 119847, lower: 119841, digit: 120734 },
                'bold-sans': { upper: 120211, lower: 120205, digit: 120764 },
                'mono': { upper: 120367, lower: 120361, digit: 120774 },
                'bold-serif': { upper: 119743, lower: 119737, digit: 120734 },
                'italic-serif': { upper: 119795, lower: 119789, digit: null, italicH: true }
            };

            const SMALL_CAPS_MAP = {
                a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ꜰ', g: 'ɢ', h: 'ʜ', i: 'ɪ',
                j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ',
                s: 'ꜱ', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ'
            };

            const UNICODE_TO_NORMAL = (function () {
                const map = {};
                const ranges = [
                    [0x1D468, 65, 26], [0x1D482, 97, 26],
                    [0x1D400, 65, 26], [0x1D41A, 97, 26],
                    [0x1D434, 65, 26], [0x1D44E, 97, 26],
                    [0x1D49C, 65, 26], [0x1D4B6, 97, 26],
                    [0x1D670, 65, 26], [0x1D68A, 97, 26],
                    [0x1D538, 65, 26], [0x1D552, 97, 26],
                    [0x1D504, 65, 26], [0x1D51E, 97, 26],
                    [0x1D5D4, 65, 26], [0x1D5EE, 97, 26],
                    [0x1D608, 65, 26], [0x1D622, 97, 26],
                    [0x1D63C, 65, 26], [0x1D656, 97, 26],
                    [0xFF21, 65, 26], [0xFF41, 97, 26],
                    [0x1D7CE, 48, 10], [0x1D7D8, 48, 10], [0x1D7F6, 48, 10], [0xFF10, 48, 10],
                    [0x1D7EC, 48, 10]
                ];

                for (const [start, asciiStart, count] of ranges) {
                    for (let i = 0; i < count; i++) {
                        map[start + i] = String.fromCharCode(asciiStart + i);
                    }
                }

                const extras = {
                    0x1D455: 'h', 0x1D49D: 'B', 0x1D4A0: 'E', 0x1D4A1: 'F',
                    0x1D4A3: 'H', 0x1D4A4: 'I', 0x1D4A7: 'L', 0x1D4A8: 'M',
                    0x1D4AD: 'R', 0x1D4BA: 'e', 0x1D4BC: 'g', 0x1D4C4: 'o',
                    0x212C: 'B', 0x2130: 'E', 0x2131: 'F', 0x210B: 'H',
                    0x2110: 'I', 0x2112: 'L', 0x2133: 'M', 0x211B: 'R'
                };
                Object.assign(map, extras);
                return map;
            })();

            function convertToStyledUnicode(text, style = 'bold-italic') {
                if (style === 'strikethrough' || style === 'underline') {
                    const mark = style === 'strikethrough' ? '\u0336' : '\u0332';
                    return [...text].map(ch => (/\s/.test(ch) ? ch : ch + mark)).join('');
                }
                if (style === 'small-caps') {
                    let sc = '';
                    for (const char of text) {
                        const [baseChar, accent] = ACCENTS[char] || [char, ''];
                        const lower = baseChar.toLowerCase();
                        sc += (SMALL_CAPS_MAP[lower] || baseChar) + accent;
                    }
                    return sc;
                }

                let result = '';
                const cfg = STYLES_CONFIG[style] || STYLES_CONFIG['bold-italic'];

                for (const char of text) {
                    const [baseChar, accent] = ACCENTS[char] || [char, ''];
                    const code = baseChar.charCodeAt(0);
                    let styledChar = baseChar;

                    if (cfg.italicH && baseChar === 'h') {
                        styledChar = 'ℎ';
                    } else if (code >= 65 && code <= 90) {
                        styledChar = String.fromCodePoint(code + cfg.upper);
                    } else if (code >= 97 && code <= 122) {
                        styledChar = String.fromCodePoint(code + cfg.lower);
                    } else if (code >= 48 && code <= 57 && cfg.digit) {
                        styledChar = String.fromCodePoint(code + cfg.digit);
                    }

                    result += styledChar + accent;
                }
                return result;
            }

            function toNormalText(text) {
                if (!text) return '';
                let result = '';
                const chars = [...text];
                for (const ch of chars) {
                    const cp = ch.codePointAt(0);
                    if (UNICODE_TO_NORMAL[cp] !== undefined) {
                        result += UNICODE_TO_NORMAL[cp];
                    } else {
                        result += ch;
                    }
                }
                return result.normalize('NFC');
            }

            function containsFancyText(text) {
                if (!text) return false;
                const chars = [...text];
                for (const ch of chars) {
                    const cp = ch.codePointAt(0);
                    if (UNICODE_TO_NORMAL[cp] !== undefined) return true;
                }
                return false;
            }

            // Toast helper
            const toast = document.getElementById('toast');
            const toastIcon = document.getElementById('toastIcon');
            const toastMsg = document.getElementById('toastMsg');
            let toastTimer = null;

            function showToast(icon, message) {
                if (icon && icon.includes('<svg')) {
                    toastIcon.innerHTML = icon;
                } else if (icon && icon.length <= 2) {
                    toastIcon.textContent = icon;
                } else {
                    toastIcon.innerHTML = '<svg class="toast-ico" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 14 14"/></svg>';
                }
                toastMsg.textContent = message;
                toast.classList.add('show');
                clearTimeout(toastTimer);
                toastTimer = setTimeout(() => {
                    toast.classList.remove('show');
                }, 2400);
            }

            async function copyPlainText(text, button, labelEl, defaultLabel, liveEl, successMsg) {
                if (!text) return;

                let copied = false;
                if (navigator.clipboard && window.isSecureContext) {
                    try {
                        await navigator.clipboard.writeText(text);
                        copied = true;
                    } catch (err) { }
                }

                if (!copied) {
                    try {
                        const helper = document.createElement('textarea');
                        helper.value = text;
                        helper.setAttribute('readonly', '');
                        helper.style.position = 'fixed';
                        helper.style.opacity = '0';
                        document.body.appendChild(helper);
                        helper.select();
                        helper.setSelectionRange(0, text.length);
                        copied = document.execCommand('copy');
                        document.body.removeChild(helper);
                    } catch (err) { }
                }

                button.classList.remove('is-success');
                if (copied) {
                    if (labelEl) labelEl.textContent = '¡Copiado!';
                    button.classList.add('is-success');
                    if (liveEl) liveEl.textContent = successMsg;
                    showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#42783C"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>', successMsg);
                    setTimeout(() => {
                        if (labelEl) labelEl.textContent = defaultLabel;
                        button.classList.remove('is-success');
                    }, 2000);
                } else {
                    if (labelEl) labelEl.textContent = 'Pulsa Ctrl+C';
                    showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#f59e0b"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>', 'Selecciona y pulsa Ctrl+C');
                    setTimeout(() => {
                        if (labelEl) labelEl.textContent = defaultLabel;
                    }, 3500);
                }
            }

            // ==============================================================
            // 2. NAVEGACIÓN ENTRE 5 HERRAMIENTAS
            // ==============================================================

            const cardJoomla = document.getElementById('cardJoomla');
            const cardHtmlNews = document.getElementById('cardHtmlNews');
            const cardBoldItalic = document.getElementById('cardBoldItalic');
            const cardVideoCompress = document.getElementById('cardVideoCompress');
            const cardImageCrop = document.getElementById('cardImageCrop');

            const tabJoomla = document.getElementById('tabJoomla');
            const tabHtmlNews = document.getElementById('tabHtmlNews');
            const tabBoldItalic = document.getElementById('tabBoldItalic');
            const tabVideoCompress = document.getElementById('tabVideoCompress');
            const tabImageCrop = document.getElementById('tabImageCrop');
            const tabMediaDownload = document.getElementById('tabMediaDownload');
            const cardMediaDownload = document.getElementById('cardMediaDownload');
            const tabPdfClean = document.getElementById('tabPdfClean');
            const cardPdfClean = document.getElementById('cardPdfClean');
            const tabMapStudio = document.getElementById('tabMapStudio');
            const cardMapStudio = document.getElementById('cardMapStudio');
            const mapStudioFrame = document.getElementById('mapStudioFrame');
            const toolsWrapperEl = document.querySelector('.tools-wrapper');

            // Referencias para drawer, pills y modal
            const btnHamburger = document.getElementById('btnHamburger');
            const drawerOverlay = document.getElementById('drawerOverlay');
            const btnCloseDrawer = document.getElementById('btnCloseDrawer');
            const activeToolPillText = document.getElementById('activeToolPillText');
            const btnOpenShortcuts = document.getElementById('btnOpenShortcuts');
            const shortcutsModal = document.getElementById('shortcutsModal');
            const btnCloseShortcutsModal = document.getElementById('btnCloseShortcutsModal');
            const btnConfirmShortcuts = document.getElementById('btnConfirmShortcuts');
            const drawerBtnShortcuts = document.getElementById('drawerBtnShortcuts');
            const drawerBtnTheme = document.getElementById('drawerBtnTheme');

            const drawerNavItems = {
                joomla: document.getElementById('drawerNavJoomla'),
                html: document.getElementById('drawerNavHtml'),
                bold: document.getElementById('drawerNavBold'),
                video: document.getElementById('drawerNavVideo'),
                image: document.getElementById('drawerNavImage'),
                media: document.getElementById('drawerNavMedia'),
                pdfclean: document.getElementById('drawerNavPdfClean'),
                mapstudio: document.getElementById('drawerNavMapStudio')
            };

            let releaseDrawerTrap = null;
            let releaseShortcutsTrap = null;

            function openDrawer() {
                drawerOverlay.classList.add('is-open');
                drawerOverlay.setAttribute('aria-hidden', 'false');
                if (window.OPSIC && window.OPSIC.utils) {
                    if (releaseDrawerTrap) releaseDrawerTrap();
                    releaseDrawerTrap = window.OPSIC.utils.activateFocusTrap(document.getElementById('appDrawer'));
                }
            }

            function closeDrawer() {
                drawerOverlay.classList.remove('is-open');
                drawerOverlay.setAttribute('aria-hidden', 'true');
                if (releaseDrawerTrap) {
                    releaseDrawerTrap();
                    releaseDrawerTrap = null;
                }
            }

            function toggleDrawer() {
                if (drawerOverlay.classList.contains('is-open')) {
                    closeDrawer();
                } else {
                    openDrawer();
                }
            }

            function openShortcutsModal() {
                closeDrawer();
                shortcutsModal.classList.add('is-open');
                shortcutsModal.setAttribute('aria-hidden', 'false');
                if (window.OPSIC && window.OPSIC.utils) {
                    if (releaseShortcutsTrap) releaseShortcutsTrap();
                    releaseShortcutsTrap = window.OPSIC.utils.activateFocusTrap(shortcutsModal.querySelector('.modal-card'));
                }
            }

            function closeShortcutsModal() {
                shortcutsModal.classList.remove('is-open');
                shortcutsModal.setAttribute('aria-hidden', 'true');
                if (releaseShortcutsTrap) {
                    releaseShortcutsTrap();
                    releaseShortcutsTrap = null;
                }
            }

            if (btnHamburger) btnHamburger.addEventListener('click', toggleDrawer);
            if (btnCloseDrawer) btnCloseDrawer.addEventListener('click', closeDrawer);
            if (drawerOverlay) {
                drawerOverlay.addEventListener('click', (e) => {
                    if (e.target === drawerOverlay) closeDrawer();
                });
            }

            if (btnOpenShortcuts) btnOpenShortcuts.addEventListener('click', openShortcutsModal);
            if (drawerBtnShortcuts) drawerBtnShortcuts.addEventListener('click', openShortcutsModal);
            if (btnCloseShortcutsModal) btnCloseShortcutsModal.addEventListener('click', closeShortcutsModal);
            if (btnConfirmShortcuts) btnConfirmShortcuts.addEventListener('click', closeShortcutsModal);
            if (shortcutsModal) {
                shortcutsModal.addEventListener('click', (e) => {
                    if (e.target === shortcutsModal) closeShortcutsModal();
                });
            }
            if (drawerBtnTheme) {
                drawerBtnTheme.addEventListener('click', () => {
                    themeToggle.click();
                });
            }

            // Conectar items del drawer
            Object.keys(drawerNavItems).forEach((toolKey) => {
                const item = drawerNavItems[toolKey];
                if (item) {
                    item.addEventListener('click', () => {
                        switchTool(toolKey);
                        closeDrawer();
                    });
                }
            });

            function switchTool(toolName, opts = {}) {
                const silent = !!(opts && opts.silent);
                const normalizedTool = (toolName === 'download') ? 'media' : toolName;
                cardJoomla.classList.add('is-hidden');
                cardHtmlNews.classList.add('is-hidden');
                cardBoldItalic.classList.add('is-hidden');
                cardVideoCompress.classList.add('is-hidden');
                cardImageCrop.classList.add('is-hidden');
                if (cardMediaDownload) cardMediaDownload.classList.add('is-hidden');
                if (cardPdfClean) cardPdfClean.classList.add('is-hidden');
                if (cardMapStudio) cardMapStudio.classList.add('is-hidden');

                tabJoomla.classList.remove('is-active');
                tabHtmlNews.classList.remove('is-active');
                tabBoldItalic.classList.remove('is-active');
                tabVideoCompress.classList.remove('is-active');
                tabImageCrop.classList.remove('is-active');
                if (tabMediaDownload) tabMediaDownload.classList.remove('is-active');
                if (tabPdfClean) tabPdfClean.classList.remove('is-active');
                if (tabMapStudio) tabMapStudio.classList.remove('is-active');

                if (toolsWrapperEl) {
                    toolsWrapperEl.classList.toggle('is-mapstudio-wide', normalizedTool === 'mapstudio');
                }
                if (normalizedTool !== 'mapstudio' && mapStudioFrame && mapStudioFrame.contentWindow && mapStudioFrame.getAttribute('src')) {
                    try { mapStudioFrame.contentWindow.postMessage({ type: 'opsic:pause' }, location.origin); } catch (_) {}
                }

                // Actualizar selección en drawer
                Object.values(drawerNavItems).forEach(item => {
                    if (item) item.classList.remove('is-active');
                });

                if (normalizedTool === 'joomla') {
                    cardJoomla.classList.remove('is-hidden');
                    tabJoomla.classList.add('is-active');
                    if (drawerNavItems.joomla) drawerNavItems.joomla.classList.add('is-active');
                    if (activeToolPillText) activeToolPillText.textContent = 'Publicador Web Joomla';
                    if (!silent) showToast('<svg class="tab-ico" viewBox="0 0 24 24"><path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2"/><path d="M18 14h-8"/><path d="M15 18h-5"/><path d="M10 6h8v4h-8V6Z"/></svg>', 'Ventana: Publicador Web Joomla (SP Page Builder)');
                } else if (normalizedTool === 'html') {
                    cardHtmlNews.classList.remove('is-hidden');
                    tabHtmlNews.classList.add('is-active');
                    if (drawerNavItems.html) drawerNavItems.html.classList.add('is-active');
                    if (activeToolPillText) activeToolPillText.textContent = 'Formateador de Boletines';
                    if (!silent) showToast('<svg class="tab-ico" viewBox="0 0 24 24"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/></svg>', 'Ventana: Formateador Rápido de Boletines');
                } else if (normalizedTool === 'bold') {
                    cardBoldItalic.classList.remove('is-hidden');
                    tabBoldItalic.classList.add('is-active');
                    if (drawerNavItems.bold) drawerNavItems.bold.classList.add('is-active');
                    if (activeToolPillText) activeToolPillText.textContent = 'Transformador Bold Italic';
                    if (!silent) showToast('<svg class="tab-ico" viewBox="0 0 24 24"><path d="M6 4h8a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z"/><path d="M6 12h9a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z"/></svg>', 'Ventana: Transformador Bold Italic');
                } else if (normalizedTool === 'video') {
                    cardVideoCompress.classList.remove('is-hidden');
                    tabVideoCompress.classList.add('is-active');
                    if (drawerNavItems.video) drawerNavItems.video.classList.add('is-active');
                    if (activeToolPillText) activeToolPillText.textContent = 'Compresor de Video < 1MB';
                    if (!silent) showToast('<svg class="tab-ico" viewBox="0 0 24 24"><path d="m22 8-6 4 6 4V8Z"/><rect width="14" height="12" x="2" y="6" rx="2" ry="2"/></svg>', 'Ventana: Compresor de Video (< 1 MB)');
                } else if (normalizedTool === 'image') {
                    cardImageCrop.classList.remove('is-hidden');
                    tabImageCrop.classList.add('is-active');
                    if (drawerNavItems.image) drawerNavItems.image.classList.add('is-active');
                    if (activeToolPillText) activeToolPillText.textContent = 'Redimensionador Pro';
                    if (!silent) showToast('<svg class="tab-ico" viewBox="0 0 24 24"><rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>', 'Ventana: Redimensionador y Encuadre Pro');
                    renderCropCanvas();
                } else if (normalizedTool === 'media') {
                    if (cardMediaDownload) cardMediaDownload.classList.remove('is-hidden');
                    if (tabMediaDownload) tabMediaDownload.classList.add('is-active');
                    if (drawerNavItems.media) drawerNavItems.media.classList.add('is-active');
                    if (activeToolPillText) activeToolPillText.textContent = 'Descargador de Video';
                    if (!silent) showToast('<svg class="tab-ico" viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>', 'Ventana: Descargador Universal de Video & Audio');
                    if (inputMediaUrl && !silent) inputMediaUrl.focus();
                } else if (normalizedTool === 'pdfclean') {
                    if (cardPdfClean) cardPdfClean.classList.remove('is-hidden');
                    if (tabPdfClean) tabPdfClean.classList.add('is-active');
                    if (drawerNavItems.pdfclean) drawerNavItems.pdfclean.classList.add('is-active');
                    if (activeToolPillText) activeToolPillText.textContent = 'Gestor PDF';
                    if (!silent) showToast('<svg class="tab-ico" viewBox="0 0 24 24"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><path d="m9.5 12.5 5 5"/><path d="m14.5 12.5-5 5"/></svg>', 'Ventana: Gestor de Marca de Agua PDF');
                    if (window.OPSIC && window.OPSIC.utils) {
                        window.OPSIC.utils.ensurePdfLibs().catch(() => {});
                    }
                } else if (normalizedTool === 'mapstudio') {
                    if (cardMapStudio) cardMapStudio.classList.remove('is-hidden');
                    if (tabMapStudio) tabMapStudio.classList.add('is-active');
                    if (drawerNavItems.mapstudio) drawerNavItems.mapstudio.classList.add('is-active');
                    if (activeToolPillText) activeToolPillText.textContent = 'Estudio de Mapa 3D';
                    if (mapStudioFrame && !mapStudioFrame.getAttribute('src') && mapStudioFrame.dataset.src) {
                        mapStudioFrame.setAttribute('src', mapStudioFrame.dataset.src);
                    }
                    if (!silent) showToast('<svg class="tab-ico" viewBox="0 0 24 24"><polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" y1="3" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="21"/></svg>', 'Ventana: Estudio de Mapa 3D del Ecuador');
                }

                document.querySelectorAll('.tab-btn').forEach(btn => {
                    btn.setAttribute('aria-pressed', btn.classList.contains('is-active') ? 'true' : 'false');
                });
                const activeTab = document.querySelector('.tab-btn.is-active');
                if (activeTab && activeTab.scrollIntoView) activeTab.scrollIntoView({ block: 'nearest', inline: 'nearest' });

                if (window.OPSIC && window.OPSIC.storage) {
                    window.OPSIC.storage.saveLastTool(normalizedTool);
                }
                if (!opts.skipHash && location.hash !== '#' + normalizedTool) {
                    try { history.replaceState(null, '', '#' + normalizedTool); } catch (_) {}
                }
                document.dispatchEvent(new CustomEvent('opsic:tool-switched', { detail: { tool: normalizedTool } }));
            }

            tabJoomla.addEventListener('click', () => switchTool('joomla'));
            tabHtmlNews.addEventListener('click', () => switchTool('html'));
            tabBoldItalic.addEventListener('click', () => switchTool('bold'));
            tabVideoCompress.addEventListener('click', () => switchTool('video'));
            tabImageCrop.addEventListener('click', () => switchTool('image'));
            if (tabMediaDownload) tabMediaDownload.addEventListener('click', () => switchTool('media'));
            if (tabPdfClean) tabPdfClean.addEventListener('click', () => switchTool('pdfclean'));
            if (tabMapStudio) tabMapStudio.addEventListener('click', () => switchTool('mapstudio'));

            // ==============================================================
            // 3. TEMA CLARO / GRIS TÁCTICO NOCHE
            // ==============================================================

            const themeToggle = document.getElementById('themeToggle');
            const themeIcon = document.getElementById('themeIcon');
            const SUN_PATH = '<circle cx="12" cy="12" r="4"></circle><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"></path>';
            const MOON_PATH = '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>';

            const OLED_PATH = '<circle cx="12" cy="12" r="10"></circle><path d="M12 2a10 10 0 0 0 0 20z" fill="currentColor"></path>';

            function setTheme(theme) {
                document.documentElement.setAttribute('data-theme', theme);
                if (theme === 'oled') {
                    themeIcon.innerHTML = OLED_PATH;
                    themeToggle.setAttribute('aria-label', 'Modo Negro OLED Militar activo');
                    themeToggle.dataset.tip = 'Tema: negro OLED';
                } else if (theme === 'dark') {
                    themeIcon.innerHTML = SUN_PATH;
                    themeToggle.setAttribute('aria-label', 'Modo Gris Táctico Noche activo');
                    themeToggle.dataset.tip = 'Tema: gris táctico';
                } else {
                    themeIcon.innerHTML = MOON_PATH;
                    themeToggle.setAttribute('aria-label', 'Modo Día Claro activo');
                    themeToggle.dataset.tip = 'Tema: día';
                }
                try { localStorage.setItem('opsic_theme_v3', theme); } catch (e) { }
            }

            // Inicialización inmediata del tema al arrancar
            // v3: la línea gráfica del sitio usa superficies claras; el tema se elige de nuevo una sola vez
            let savedTheme = 'light';
            try { savedTheme = localStorage.getItem('opsic_theme_v3') || 'light'; } catch (e) { }
            setTheme(savedTheme);

            themeToggle.addEventListener('click', () => {
                const current = document.documentElement.getAttribute('data-theme') || 'light';
                let next = 'dark';
                let toastMsg = 'Modo Gris Táctico Noche activado';
                if (current === 'light') {
                    next = 'dark';
                    toastMsg = 'Modo Gris Táctico Noche activado';
                } else if (current === 'dark') {
                    next = 'oled';
                    toastMsg = 'Modo Negro OLED Militar (#000000) activado';
                } else {
                    next = 'light';
                    toastMsg = 'Modo Día Claro activado';
                }
                setTheme(next);
                showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#0068AD"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>', toastMsg);
            });

            // ==============================================================
            // 4. PARSER DE PÁRRAFOS Y LISTAS (COMÚN)
            // ==============================================================

            function parseBodyToHtml(rawText, options = {}) {
                if (!rawText || !rawText.trim()) return '';

                let text = rawText;
                if (options.cleanUnicode) text = toNormalText(text);

                const lines = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
                const blocks = [];
                let currentBlock = null;
                let expectingList = false;

                const listBulletRegex = /^[\s\t]*[\-\*\•\–\—\·\✔\►\✓\▪\▫\➢\➤\○\●]\s*(.*)$/;
                const listNumberedRegex = /^[\s\t]*(?:\d+[\.\)]|[a-zA-Z][\.\)])\s*(.*)$/;
                const titleRegex = /^[\s\t]*(resultados|evidencias|indicios|decomisos|aprehendidos|detenidos|lo incautado|incautaciones|detalles|novedades|afectaciones|lo decomisado|material incautado|indicios levantados|bienes decomisados|personas aprehendidas|armamento incautado|municiones incautadas|sustancias incautadas|objetos recuperados|operaciones realizadas|vehículos retenidos|embarcaciones aprehendidas)[\s\:]*$/i;
                const genericShortColonRegex = /^[\s\t]*[A-ZÁÉÍÓÚÑa-záéíóúñ\s]{2,40}\:[\s\t]*$/;
                const quantityItemRegex = /^[\s\t]*(\d+[\s\.\,a-zA-Z].*|herramientas.*|pertrechos.*|municiones.*|armas.*|sustancias.*|vehículos.*|embarcaciones.*|droga.*|fusil.*|pistola.*|celular.*|uniformes.*|canecas.*|galones.*|bultos.*)/i;

                for (let i = 0; i < lines.length; i++) {
                    const line = lines[i];
                    const trimmed = line.trim();

                    if (!trimmed) {
                        if (currentBlock && currentBlock.type === 'list') currentBlock = null;
                        else if (currentBlock && currentBlock.type === 'p') currentBlock = null;
                        continue;
                    }

                    if (titleRegex.test(trimmed) || genericShortColonRegex.test(trimmed)) {
                        let cleanTitle = trimmed;
                        if (!cleanTitle.endsWith(':')) cleanTitle += ':';
                        blocks.push({ type: 'title', content: cleanTitle });
                        currentBlock = null;
                        expectingList = true;
                        continue;
                    }

                    const bulletMatch = trimmed.match(listBulletRegex);
                    const numberedMatch = trimmed.match(listNumberedRegex);
                    const isExplicitBullet = !!(bulletMatch || numberedMatch);
                    const isQuantityUnderTitle = expectingList && quantityItemRegex.test(trimmed);

                    if (isExplicitBullet || isQuantityUnderTitle) {
                        let itemContent = trimmed;
                        if (bulletMatch) itemContent = bulletMatch[1].trim();
                        else if (numberedMatch) itemContent = numberedMatch[1].trim();

                        if (options.ensurePeriod !== false && itemContent && !/[.!?]$/.test(itemContent)) {
                            itemContent += '.';
                        }

                        if (!currentBlock || currentBlock.type !== 'list') {
                            currentBlock = { type: 'list', items: [] };
                            blocks.push(currentBlock);
                        }
                        currentBlock.items.push(itemContent);
                        continue;
                    }

                    expectingList = false;
                    if (!currentBlock || currentBlock.type !== 'p') {
                        currentBlock = { type: 'p', content: trimmed };
                        blocks.push(currentBlock);
                    } else {
                        currentBlock.content += ' ' + trimmed;
                    }
                }

                const htmlParts = [];
                let isFirstParagraph = true;

                for (let bIdx = 0; bIdx < blocks.length; bIdx++) {
                    const block = blocks[bIdx];
                    if (block.type === 'title') {
                        const titleHtml = options.boldTitle
                            ? `<p><strong>${block.content}</strong></p>`
                            : `<p>${block.content}</p>`;
                        htmlParts.push({ type: 'title', html: titleHtml });
                    } else if (block.type === 'p') {
                        let pContent = block.content;
                        if (isFirstParagraph) {
                            isFirstParagraph = false;
                            pContent = formatFirstParagraphTag(pContent, options);
                        }
                        htmlParts.push({ type: 'p', html: `<p>${pContent}</p>` });
                    } else if (block.type === 'list') {
                        const listItems = block.items.map(item => `  <li>${item}</li>`).join('\n');
                        htmlParts.push({ type: 'list', html: `<ul>\n${listItems}\n</ul>` });
                    }
                }

                let finalHtml = '';
                for (let i = 0; i < htmlParts.length; i++) {
                    const current = htmlParts[i];
                    if (i > 0) {
                        const prev = htmlParts[i - 1];
                        if (prev.type === 'title' && current.type === 'list') {
                            finalHtml += '\n';
                        } else {
                            finalHtml += '\n\n';
                        }
                    }
                    finalHtml += current.html;
                }

                return finalHtml;
            }

            function formatFirstParagraphTag(text, options = {}) {
                if (text.startsWith('<strong>')) return text;

                const separator = options.separator || '|';
                const tagCase = options.tagCase || 'original';

                const hashRegex = /^(#[A-ZÁÉÍÓÚÑa-záéíóúñ0-9_]+)\s*([\|\-\:])?\s*(.*)$/s;
                const hashMatch = text.match(hashRegex);

                if (hashMatch) {
                    let tag = hashMatch[1];
                    if (tagCase === 'upper') tag = '#' + tag.substring(1).toUpperCase();
                    const sep = ` ${separator} `;
                    const rest = hashMatch[3];
                    return `<strong>${tag}</strong>${sep}${rest}`;
                }

                const wordSepRegex = /^([A-ZÁÉÍÓÚÑa-záéíóúñ\s]{3,25})\s*([\|\-\:])\s*(.*)$/s;
                const wordMatch = text.match(wordSepRegex);

                if (wordMatch) {
                    let locName = wordMatch[1].trim();
                    let tag = locName.startsWith('#') ? locName : '#' + locName.replace(/\s+/g, '');
                    if (tagCase === 'upper') tag = '#' + tag.substring(1).toUpperCase();
                    const sep = ` ${separator} `;
                    const rest = wordMatch[3];
                    return `<strong>${tag}</strong>${sep}${rest}`;
                }

                return text;
            }

            function highlightSyntax(code) {
                if (!code) return '';
                const escapeHtml = str => str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
                let safe = escapeHtml(code);
                safe = safe.replace(/(&lt;\/?)(link|div|p|ul|li|strong|script)(&gt;|\s)/g, '<span class="token-tag">$1</span><span class="token-tagname">$2</span>$3')
                    .replace(/&lt;&lt;/g, '&lt;')
                    .replace(/&gt;&gt;/g, '&gt;');
                safe = safe.replace(/(data-ee="[^"]*")/g, '<span class="token-attr">$1</span>')
                    .replace(/(href="[^"]*"|src="[^"]*")/g, '<span class="token-attr">$1</span>');
                safe = safe.replace(/(#[A-ZÁÉÍÓÚÑa-záéíóúñ0-9_]+)/g, '<span class="token-hashtag">$1</span>');
                return safe;
            }

            // ==============================================================
            // 5. HERRAMIENTA 1: PUBLICADOR JOOMLA (SP PAGE BUILDER)
            // ==============================================================

            const jmTitulo = document.getElementById('jmTitulo');
            const jmFecha = document.getElementById('jmFecha');
            const jmResumen = document.getElementById('jmResumen');
            const jmVolver = document.getElementById('jmVolver');
            const jmCarpeta = document.getElementById('jmCarpeta');
            const jmCuerpo = document.getElementById('jmCuerpo');

            const jmCodeOutput = document.getElementById('jmCodeOutput');
            const jmVisualPreview = document.getElementById('jmVisualPreview');
            const prevTitle = document.getElementById('prevTitle');
            const prevFecha = document.getElementById('prevFecha');
            const prevCarpeta = document.getElementById('prevCarpeta');
            const prevResumen = document.getElementById('prevResumen');
            const prevCuerpo = document.getElementById('prevCuerpo');

            const btnJmCopy = document.getElementById('btnJmCopy');
            const btnJmCopyLabel = document.getElementById('btnJmCopyLabel');
            const btnJmDownload = document.getElementById('btnJmDownload');
            const btnJmCopyWa = document.getElementById('btnJmCopyWa');
            const btnJmClear = document.getElementById('btnJmClear');
            const btnJmPaste = document.getElementById('btnJmPaste');
            const btnJmFormatNumbers = document.getElementById('btnJmFormatNumbers');
            const btnJmCleanUnicode = document.getElementById('btnJmCleanUnicode');
            const btnJoomlaExample = document.getElementById('btnJoomlaExample');

            const tabJmCode = document.getElementById('tabJmCode');
            const tabJmPreview = document.getElementById('tabJmPreview');

            const btnTitleUpper = document.getElementById('btnTitleUpper');
            const btnTitleProper = document.getElementById('btnTitleProper');
            const btnTitleNormal = document.getElementById('btnTitleNormal');
            const btnFechaHoy = document.getElementById('btnFechaHoy');
            const btnAutoCarpeta = document.getElementById('btnAutoCarpeta');
            const btnAutoResumen = document.getElementById('btnAutoResumen');
            const btnResetVolver = document.getElementById('btnResetVolver');
            const selJmNewsIndex = document.getElementById('selJmNewsIndex');

            const jmProvinceChips = document.getElementById('jmProvinceChips');
            const selJmProvinceAll = document.getElementById('selJmProvinceAll');
            const jmCharCount = document.getElementById('jmCharCount');
            const jmFancyDetectedBadge = document.getElementById('jmFancyDetectedBadge');

            let rawJoomlaCode = '';

            // Función universal para asignar o cambiar la provincia (#Provincia | ...)
            function setProvinceInField(textareaEl, provName, callback, separator = '|') {
                if (!provName) return;
                const tag = '#' + provName;
                let text = textareaEl.value.trimStart();
                const provRegex = /^#[A-ZÁÉÍÓÚÑa-záéíóúñ0-9_]+\s*([\|\-\:])?\s*/i;

                if (text.startsWith('#')) {
                    text = text.replace(provRegex, `${tag} ${separator} `);
                } else if (text) {
                    text = `${tag} ${separator} ${text}`;
                } else {
                    text = `${tag} ${separator} `;
                }

                textareaEl.value = text;
                if (typeof callback === 'function') callback();
                showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#0068AD"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>', `Provincia: ${tag}`);
                textareaEl.focus();
            }

            // Generador de fecha formal en español (18 de noviembre de 2026)
            function getFormalDate(d = new Date()) {
                const months = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
                return `${d.getDate()} de ${months[d.getMonth()]} de ${d.getFullYear()}`;
            }

            // Generador de ruta de carpeta militar (/images/NOT026/NOV/18/1/)
            function getMilitaryFolder(d = new Date(), newsNum = 1) {
                const monthsShort = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
                const yy = d.getFullYear().toString().slice(-2);
                const mm = monthsShort[d.getMonth()];
                const dd = d.getDate().toString().padStart(2, '0');
                return `/images/NOT0${yy}/${mm}/${dd}/${newsNum}/`;
            }

            // Construye el código Joomla completo
            function renderJoomlaTool() {
                const rawTitulo = jmTitulo.value.trim();
                const rawFecha = jmFecha.value.trim();
                const rawResumen = jmResumen.value.trim();
                const rawBody = jmCuerpo.value;

                // Detectar si el texto de entrada contiene fuentes matemáticas o decorativas de WhatsApp (ej. 𝑬𝒍 𝑬𝒋𝒆́𝒓𝒄𝒊𝒕𝒐...)
                const hasFancy = containsFancyText(rawTitulo) || containsFancyText(rawFecha) || containsFancyText(rawResumen) || containsFancyText(rawBody);
                if (jmFancyDetectedBadge) {
                    jmFancyDetectedBadge.style.display = hasFancy ? 'inline-flex' : 'none';
                }

                // Normalizar siempre a texto normal estándar para el código final de Joomla
                const titulo = toNormalText(rawTitulo) || 'TÍTULO DE LA NOTICIA';
                const fecha = toNormalText(rawFecha) || '18 de noviembre de 2026';
                const resumen = toNormalText(rawResumen) || 'Una frase completa que resuma la noticia (es lo que se ve al compartir por WhatsApp).';
                const volver = jmVolver.value.trim() || 'https://ejercitoecuatoriano.mil.ec/index.php/galeria/noticias';
                const carpeta = jmCarpeta.value.trim() || '/images/NOT026/NOV/18/1/';

                // Estructurar el cuerpo en HTML limpio (toNormalText ya se ejecuta dentro de parseBodyToHtml con cleanUnicode: true)
                const cuerpoHtml = parseBodyToHtml(rawBody, {
                    cleanUnicode: true,
                    ensurePeriod: true,
                    boldTitle: false,
                    separator: '|',
                    tagCase: 'original'
                });

                // Indentar las líneas del cuerpo con 4 espacios exactos
                const indentedBody = (cuerpoHtml || '<p><strong>#Ciudad</strong> | Primer párrafo de la noticia.</p>')
                    .split('\n')
                    .map(line => line.trim() ? '    ' + line : '')
                    .join('\n');

                // Escapar metadatos HTML para evitar ruptura de etiquetas en Joomla SP Page Builder
                const esc = (window.OPSIC && window.OPSIC.utils) ? window.OPSIC.utils.escapeHtml : (s => String(s || ''));
                const safeTitulo = esc(titulo);
                const safeFecha = esc(fecha);
                const safeResumen = esc(resumen);
                const safeVolver = esc(volver || 'https://ejercitoecuatoriano.mil.ec/index.php/galeria/noticias');
                const safeCarpeta = esc(carpeta);

                // Ensamblar la plantilla exacta de Joomla SP Page Builder
                rawJoomlaCode = `<link rel="stylesheet" href="/media/ee-noticias/noticia.css?v=1.3.1">

<div id="ee-noticia">

<div style="display:none">
  <div data-ee="titulo">${safeTitulo}</div>
  <div data-ee="fecha">${safeFecha}</div>
  <div data-ee="resumen">${safeResumen}</div>
  <div data-ee="volver">${safeVolver}</div>
  <div data-ee="carpeta">${safeCarpeta}</div>
</div>

  <div data-ee="cuerpo">
${indentedBody}
  </div>

</div>

<script src="/media/ee-noticias/noticia.js?v=1.4.1" defer><\/script>`;

                // Actualizar vistas
                jmCodeOutput.innerHTML = highlightSyntax(rawJoomlaCode);

                // Actualizar vista previa web
                prevTitle.textContent = titulo;
                prevFecha.textContent = `${fecha}`;
                prevCarpeta.textContent = `Galería: ${carpeta}`;
                prevResumen.textContent = resumen;
                prevCuerpo.innerHTML = cuerpoHtml || '<p><strong>#Ciudad</strong> | Primer párrafo de la noticia.</p>';

                auditMilitaryDraft();
                jmCharCount.textContent = rawBody.length === 1 ? '1 carácter' : `${rawBody.length} caracteres`;

                const hasContent = !!rawBody.trim();
                btnJmCopy.disabled = !hasContent;
                btnJmDownload.disabled = !hasContent;
                btnJmCopyWa.disabled = !hasContent;

                document.dispatchEvent(new CustomEvent('opsic:joomla-rendered', {
                    detail: {
                        rawJoomlaCode,
                        titulo,
                        fecha,
                        resumen,
                        carpeta,
                        rawTitulo,
                        rawFecha,
                        rawResumen,
                        rawBody,
                        hasContent
                    }
                }));
            }

            
            // --- AUDITORÍA DE REDACCIÓN MILITAR, PROVINCIAS Y CIFRAS ---
            const jmAuditBox = document.getElementById('jmAuditBox');
            const jmAuditItems = document.getElementById('jmAuditItems');

            const MILITARY_ACRONYMS = [
                { regex: /\b(ff\.?aa|fuerzas\s+armadas)\b/gi, canonical: 'FF.AA.', name: 'FF.AA.' },
                { regex: /\b(camex)\b/gi, canonical: 'CAMEX', name: 'CAMEX' },
                { regex: /\b(comaco)\b/gi, canonical: 'COMACO', name: 'COMACO' },
                { regex: /\b(fuerza\s+terrestre)\b/gi, canonical: 'Fuerza Terrestre', name: 'Fuerza Terrestre' },
                { regex: /\b(polic[ií]a\s+nacional)\b/gi, canonical: 'Policía Nacional', name: 'Policía Nacional' },
                { regex: /\b(bloque\s+de\s+seguridad)\b/gi, canonical: 'Bloque de Seguridad', name: 'Bloque de Seguridad' },
                { regex: /\b(snai|snaí)\b/gi, canonical: 'SNAI', name: 'SNAI' }
            ];

            function auditMilitaryDraft() {
                if (!jmAuditBox || !jmAuditItems) return;
                const text = (jmCuerpo.value || '').trim();
                if (!text) {
                    jmAuditBox.style.display = 'none';
                    return;
                }

                const issues = [];

                // 1. Verificar si falta provincia al inicio
                const startsWithProvince = /^#[a-zA-ZáéíóúÁÉÍÓÚñÑ]+/.test(text);
                if (!startsWithProvince) {
                    issues.push({
                        id: 'provincia',
                        badge: 'PROVINCIA',
                        badgeClass: 'audit-badge-warn',
                        desc: 'Falta la provincia al inicio del comunicado (ej: <strong>#Quito |</strong>)',
                        btnText: 'Elegir Provincia',
                        action: () => {
                            selJmProvinceAll.focus();
                            selJmProvinceAll.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        }
                    });
                }

                // 2. Verificar siglas militares no estandarizadas
                const foundAcronyms = [];
                MILITARY_ACRONYMS.forEach(item => {
                    const matches = text.match(item.regex);
                    if (matches) {
                        const hasUnstandardized = matches.some(m => m !== item.canonical);
                        if (hasUnstandardized) {
                            foundAcronyms.push(item);
                        }
                    }
                });

                if (foundAcronyms.length > 0) {
                    issues.push({
                        id: 'siglas',
                        badge: 'SIGLAS',
                        badgeClass: 'audit-badge-info',
                        desc: `Sugerencia: Estandarizar siglas militares (${foundAcronyms.map(a => a.canonical).join(', ')})`,
                        btnText: 'Corregir Siglas',
                        action: () => {
                            let updated = jmCuerpo.value;
                            foundAcronyms.forEach(item => {
                                updated = updated.replace(item.regex, item.canonical);
                            });
                            jmCuerpo.value = updated;
                            renderJoomlaTool();
                            showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#42783C"><polyline points="20 6 9 17 4 12"/></svg>', 'Siglas militares estandarizadas');
                        }
                    });
                }

                // 3. Verificar cantidades de 4 o más cifras sin punto de millar (excluyendo años 1950-2050)
                const unformattedNumbers = [];
                const numRegex = /\b([1-9]\d{3,})\b/g;
                let numMatch;
                while ((numMatch = numRegex.exec(text)) !== null) {
                    const val = parseInt(numMatch[1], 10);
                    if (val < 1950 || val > 2050) {
                        unformattedNumbers.push(numMatch[1]);
                    }
                }

                if (unformattedNumbers.length > 0) {
                    const sample = unformattedNumbers.slice(0, 3).join(', ');
                    issues.push({
                        id: 'cifras',
                        badge: 'CIFRAS',
                        badgeClass: 'audit-badge-info',
                        desc: `Cantidades sin punto de millar detectadas (ej: ${sample})`,
                        btnText: 'Poner Puntos (1.200)',
                        action: () => {
                            formatMilitaryNumbersInField(jmCuerpo);
                            renderJoomlaTool();
                        }
                    });
                }

                // Renderizar incidencias o esconder caja
                if (issues.length === 0) {
                    jmAuditBox.style.display = 'none';
                    return;
                }

                jmAuditItems.innerHTML = '';
                issues.forEach(iss => {
                    const row = document.createElement('div');
                    row.className = 'audit-item';
                    row.innerHTML = `
                        <div class="audit-desc">
                            <span class="${iss.badgeClass}">${iss.badge}</span>
                            <span>${iss.desc}</span>
                        </div>
                        <button type="button" class="btn-audit-fix">${iss.btnText}</button>
                    `;
                    row.querySelector('.btn-audit-fix').addEventListener('click', iss.action);
                    jmAuditItems.appendChild(row);
                });
                jmAuditBox.style.display = 'block';
            }

            // Cambiar entre código y vista previa en Joomla
            tabJmCode.addEventListener('click', () => {
                tabJmCode.classList.add('is-active');
                tabJmPreview.classList.remove('is-active');
                jmCodeOutput.style.display = 'block';
                jmVisualPreview.style.display = 'none';
            });

            tabJmPreview.addEventListener('click', () => {
                tabJmPreview.classList.add('is-active');
                tabJmCode.classList.remove('is-active');
                jmCodeOutput.style.display = 'none';
                jmVisualPreview.style.display = 'block';
            });

            // Botones de ayuda en campos
            btnTitleUpper.addEventListener('click', () => {
                jmTitulo.value = toNormalText(jmTitulo.value).toUpperCase();
                renderJoomlaTool();
                showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#0068AD"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>', 'Título en mayúsculas normales');
            });

            btnTitleProper.addEventListener('click', () => {
                const norm = toNormalText(jmTitulo.value);
                jmTitulo.value = norm.toLowerCase().replace(/(^|\s)\S/g, l => l.toUpperCase());
                renderJoomlaTool();
                showToast('Aa', 'Título en formato capitalizado');
            });

            btnTitleNormal.addEventListener('click', () => {
                jmTitulo.value = toNormalText(jmTitulo.value);
                renderJoomlaTool();
                showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#0068AD"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>', 'Título normalizado a texto estándar');
            });

            btnFechaHoy.addEventListener('click', () => {
                const now = new Date();
                const num = parseInt(selJmNewsIndex.value, 10) || 1;
                jmFecha.value = getFormalDate(now);
                jmCarpeta.value = getMilitaryFolder(now, num);
                renderJoomlaTool();
                showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#0068AD"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>', 'Fecha y carpeta asignadas');
            });

            selJmNewsIndex.addEventListener('change', () => {
                const num = parseInt(selJmNewsIndex.value, 10) || 1;
                const now = new Date();
                jmCarpeta.value = getMilitaryFolder(now, num);
                renderJoomlaTool();
                showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#0068AD"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>', `Carpeta actualizada para Noticia #${num}`);
            });

            btnAutoCarpeta.addEventListener('click', () => {
                const now = new Date();
                const num = parseInt(selJmNewsIndex.value, 10) || 1;
                jmCarpeta.value = getMilitaryFolder(now, num);
                renderJoomlaTool();
                showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#0068AD"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>', 'Ruta de fotografías auto-generada');
            });

            function autoExtractResumenFromCuerpo(force = false) {
                const raw = toNormalText(jmCuerpo.value).trim();
                if (!raw) return;

                // Buscar dónde empieza un hashtag de provincia (ej: #Quito, #Pichincha, #Guayas, #Imbabura, etc.)
                let targetText = raw;
                const hashMatch = raw.match(/#([a-záéíóúñA-ZÁÉÍÓÚÑ0-9_]+)/);
                if (hashMatch) {
                    const hashIndex = raw.indexOf(hashMatch[0]);
                    if (hashIndex !== -1) {
                        targetText = raw.substring(hashIndex).trim();
                    }
                }

                // Tomar el primer párrafo completo (hasta doble salto o salto simple de párrafo)
                const paragraphs = targetText.split(/\n\s*\n|\r\n\s*\r\n/);
                let firstParagraph = (paragraphs[0] || targetText).trim();

                // Unificar saltos simples en una sola línea continua y limpia
                firstParagraph = firstParagraph.replace(/\s+/g, ' ').trim();

                if (firstParagraph) {
                    if (force || !jmResumen.dataset.userEdited || jmResumen.value.trim() === '') {
                        jmResumen.value = firstParagraph;
                        const prevResumen = document.getElementById('prevResumen');
                        if (prevResumen) prevResumen.textContent = firstParagraph;
                        renderJoomlaTool();
                    }
                }
            }

            // Detectar si el usuario edita a mano el resumen para no sobreescribir sin su permiso
            jmResumen.addEventListener('input', () => {
                if (jmResumen.value.trim().length > 0) {
                    jmResumen.dataset.userEdited = 'true';
                } else {
                    delete jmResumen.dataset.userEdited;
                }
                renderJoomlaTool();
            });

            // Extraer automáticamente al escribir o pegar en el cuerpo del comunicado
            jmCuerpo.addEventListener('input', () => {
                autoExtractResumenFromCuerpo(false);
                renderJoomlaTool();
            });

            btnAutoResumen.addEventListener('click', () => {
                const text = toNormalText(jmCuerpo.value).trim();
                if (!text) {
                    showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#f59e0b"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>', 'Escribe primero el texto del cuerpo');
                    return;
                }
                autoExtractResumenFromCuerpo(true);
                showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#42783C"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>', 'Resumen extraído desde el primer párrafo con provincia');
            });

            if (btnResetVolver) {
                btnResetVolver.addEventListener('click', () => {
                    jmVolver.value = 'https://ejercitoecuatoriano.mil.ec/index.php/galeria/noticias';
                    renderJoomlaTool();
                });
            }

            // Asignar provincia en el cuerpo de Joomla (desde selector desplegable 24 provincias)
            selJmProvinceAll.addEventListener('change', () => {
                const prov = selJmProvinceAll.value;
                if (prov) {
                    setProvinceInField(jmCuerpo, prov, renderJoomlaTool, '|');
                    autoExtractResumenFromCuerpo(true);
                    selJmProvinceAll.value = '';
                }
            });

            // Asignar provincia en el cuerpo de Joomla (desde chips rápidos)
            if (jmProvinceChips) jmProvinceChips.addEventListener('click', (e) => {
                const btn = e.target.closest('.chip-prov');
                if (!btn) return;
                setProvinceInField(jmCuerpo, btn.dataset.prov, renderJoomlaTool, '|');
                autoExtractResumenFromCuerpo(true);
            });

            // Cargar Ejemplo Completo en Joomla
            if (btnJoomlaExample) btnJoomlaExample.addEventListener('click', () => {
                selJmNewsIndex.value = '1';
                jmTitulo.value = 'EJÉRCITO ECUATORIANO DESTRUYE MAQUINARIA DE MINERÍA ILÍCITA EN IMBABURA';
                jmFecha.value = '18 de noviembre de 2026';
                jmResumen.value = 'Operaciones militares en cantón Urcuquí destruyeron 6 chanchas, motores y material utilizado para extracción ilícita de minerales.';
                jmVolver.value = 'https://ejercitoecuatoriano.mil.ec/index.php/galeria/noticias';
                jmCarpeta.value = '/images/NOT026/NOV/18/1/';
                jmCuerpo.value = `#Imbabura | El Ejército Ecuatoriano, como parte de las FF.AA., ejecutó operaciones militares en los sectores de las minas El Cristal y El Olivo, cantón Urcuquí, con el objetivo de combatir la extracción ilícita de minerales. Durante las intervenciones, el personal militar localizó y destruyó maquinaria, equipos e infraestructura utilizados para esta actividad ilícita.

Resultados:
- 2 campamentos con capacidad para 20 personas.
- 6 chanchas.
- 5 tanques de agitación de 1.100 litros.
- 6 motores.
- 3 piscinas de sedimentación.
- 1 rotomartillo.
- 4 taladros.
- 3 artefactos explosivos tipo salchicha.
- 5 cápsulas detonantes.
- 50 metros de cordón detonante.
- 13 canecas de combustible.
- 600 bultos de material mineralizado.
- 150 sacos vacíos.
- 1 cambuche.
- 11 colchones.
- 8 palas.
- 3 radios de comunicación.
- 300 metros de manguera.
- 800 metros de cable de acero.
- 250 metros de extensión eléctrica.
- 1.350 metros de cuerda y soga.
- 4 poleas.
- 1 centro de poleas compuesto por cinco poleas.
- 8 bandas para chanchas.
- Herramientas para actividades mineras.

El Ejército Ecuatoriano reafirma su compromiso de combatir la minería ilegal, proteger los recursos estratégicos del Estado y preservar el medio ambiente en beneficio de todos los ecuatorianos.`;

                renderJoomlaTool();
                showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#42783C"><polyline points="20 6 9 17 4 12"/></svg>', 'Noticia militar completa cargada');
            });

            btnJmPaste.addEventListener('click', async () => {
                jmCuerpo.focus();
                if (navigator.clipboard && navigator.clipboard.readText) {
                    try {
                        let t = await navigator.clipboard.readText();
                        if (t) {
                            if (containsFancyText(t)) {
                                t = toNormalText(t);
                                showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#42783C"><polyline points="20 6 9 17 4 12"/></svg>', 'Texto decorativo pegado y normalizado a estándar');
                            } else {
                                showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#42783C"><polyline points="20 6 9 17 4 12"/></svg>', 'Texto pegado en el cuerpo');
                            }
                            jmCuerpo.value = t;
                            autoExtractResumenFromCuerpo(true);
                            renderJoomlaTool();
                        }
                    } catch (err) { }
                }
            });

            btnJmFormatNumbers.addEventListener('click', () => {
                jmCuerpo.value = jmCuerpo.value.replace(/\b(\d{1,3})(\d{3})\b/g, '$1.$2');
                renderJoomlaTool();
                showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#0068AD"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>', 'Cifras formateadas (1.100)');
            });

            btnJmCleanUnicode.addEventListener('click', () => {
                jmCuerpo.value = toNormalText(jmCuerpo.value);
                jmTitulo.value = toNormalText(jmTitulo.value);
                jmResumen.value = toNormalText(jmResumen.value);
                renderJoomlaTool();
                showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#0068AD"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>', 'Todos los campos convertidos a texto normal');
            });

            btnJmClear.addEventListener('click', () => {
                jmTitulo.value = '';
                jmResumen.value = '';
                delete jmResumen.dataset.userEdited;
                jmCuerpo.value = '';
                selJmNewsIndex.value = '1';
                const now = new Date();
                jmCarpeta.value = getMilitaryFolder(now, 1);
                renderJoomlaTool();
                showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#0068AD"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>', 'Campos vaciados');
            });

            btnJmCopy.addEventListener('click', () => {
                copyPlainText(
                    rawJoomlaCode,
                    btnJmCopy,
                    btnJmCopyLabel,
                    'Copiar Código para Joomla',
                    liveStatus,
                    'Código Joomla copiado'
                );
            });

            btnJmDownload.addEventListener('click', () => {
                if (!rawJoomlaCode) return;
                const blob = new Blob([rawJoomlaCode], { type: 'text/html;charset=utf-8' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `noticia_joomla_${Date.now()}.html`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
                showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#42783C"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>', 'Archivo HTML descargado');
            });

            btnJmCopyWa.addEventListener('click', () => {
                const titulo = jmTitulo.value.trim();
                const resumen = jmResumen.value.trim();
                const wa = `*${titulo}*\n\n${resumen}\n\nMás información en: https://ejercitoecuatoriano.mil.ec`;
                copyPlainText(
                    wa,
                    btnJmCopyWa,
                    btnJmCopyWa.querySelector('span'),
                    'WhatsApp',
                    liveStatus,
                    'Texto de WhatsApp copiado'
                );
            });

            // Listeners en todos los campos de Joomla
            [jmTitulo, jmFecha, jmResumen, jmVolver, jmCarpeta, jmCuerpo].forEach(el => {
                el.addEventListener('input', () => {
                    renderJoomlaTool();
                });
            });

            const chkWatermarkBanner = document.getElementById('chkWatermarkBanner');
            if (chkWatermarkBanner) {
                chkWatermarkBanner.addEventListener('change', renderCropCanvas);
            }

            // ==============================================================
            // 6. HERRAMIENTA 2: FORMATEADOR RÁPIDO DE COMUNICADOS
            // ==============================================================

            const htmlInput = document.getElementById('htmlInput');
            const htmlCodeOutput = document.getElementById('htmlCodeOutput');
            const htmlVisualPreview = document.getElementById('htmlVisualPreview');
            const htmlCopyBtn = document.getElementById('htmlCopyBtn');
            const htmlCopyLabel = document.getElementById('htmlCopyLabel');
            const btnCopyRich = document.getElementById('btnCopyRich');
            const htmlClearBtn = document.getElementById('htmlClearBtn');
            const htmlCharCount = document.getElementById('htmlCharCount');
            const btnHtmlPaste = document.getElementById('btnHtmlPaste');
            const btnCleanUnicode = document.getElementById('btnCleanUnicode');

            const tabViewCode = document.getElementById('tabViewCode');
            const tabViewPreview = document.getElementById('tabViewPreview');

            const chkAutoCleanUnicode = document.getElementById('chkAutoCleanUnicode');
            const chkEnsurePeriod = document.getElementById('chkEnsurePeriod');
            const chkBoldTitle = document.getElementById('chkBoldTitle');
            const selSeparator = document.getElementById('selSeparator');
            const provinceChips = document.getElementById('provinceChips');
            const selHtmlProvinceAll = document.getElementById('selHtmlProvinceAll');

            let rawSimpleHtml = '';

            
            // Pestaña WhatsApp Táctico en Tool 2
            const tabViewWhatsApp = document.getElementById('tabViewWhatsApp');
            const htmlWhatsAppPreview = document.getElementById('htmlWhatsAppPreview');
            const btnCopyWhatsApp = document.getElementById('btnCopyWhatsApp');

            function getWhatsAppFormattedNews() {
                const text = toNormalText(htmlInput.value).trim();
                if (!text) return '';
                const lines = text.split(/\r?\n/).filter(l => l.trim().length > 0);
                if (lines.length === 0) return '';

                let out = '*EJÉRCITO ECUATORIANO*\n*COMUNICADO OFICIAL*\n\n';
                lines.forEach((line, idx) => {
                    const l = line.trim();
                    if (l.startsWith('#')) {
                        out += '*' + l + '*\n\n';
                    } else if (idx === 0 && !lines[0].startsWith('#')) {
                        out += '*' + l + '*\n\n';
                    } else if (/^[\-\•\*\·]/.test(l)) {
                        out += '• ' + l.replace(/^[\-\•\*\·]\s*/, '') + '\n';
                    } else {
                        out += l + '\n\n';
                    }
                });
                out += '*#EjércitoEcuatoriano #DefensaNacional #Ecuador*';
                return out.trim();
            }

            if (tabViewWhatsApp) {
                tabViewWhatsApp.addEventListener('click', () => {
                    tabViewCode.classList.remove('is-active');
                    tabViewPreview.classList.remove('is-active');
                    tabViewWhatsApp.classList.add('is-active');
                    htmlCodeOutput.style.display = 'none';
                    htmlVisualPreview.style.display = 'none';
                    htmlWhatsAppPreview.style.display = 'block';
                    htmlWhatsAppPreview.textContent = getWhatsAppFormattedNews();
                });
            }

            if (tabViewCode) {
                tabViewCode.addEventListener('click', () => {
                    if (htmlWhatsAppPreview) htmlWhatsAppPreview.style.display = 'none';
                });
            }
            if (tabViewPreview) {
                tabViewPreview.addEventListener('click', () => {
                    if (htmlWhatsAppPreview) htmlWhatsAppPreview.style.display = 'none';
                });
            }

            if (btnCopyWhatsApp) {
                btnCopyWhatsApp.addEventListener('click', async () => {
                    const waText = getWhatsAppFormattedNews();
                    if (!waText) return;
                    await navigator.clipboard.writeText(waText);
                    showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#42783C"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>', 'Texto formateado para WhatsApp copiado');
                });
            }

            function renderSimpleHtml() {
                const text = htmlInput.value;
                rawSimpleHtml = parseBodyToHtml(text, {
                    cleanUnicode: chkAutoCleanUnicode.checked,
                    ensurePeriod: chkEnsurePeriod.checked,
                    boldTitle: chkBoldTitle.checked,
                    separator: selSeparator.value
                });

                htmlCodeOutput.innerHTML = highlightSyntax(rawSimpleHtml);
                htmlVisualPreview.innerHTML = rawSimpleHtml;

                htmlCharCount.textContent = `${text.length} caracteres`;
                htmlCopyBtn.disabled = !rawSimpleHtml;
                btnCopyRich.disabled = !rawSimpleHtml;
                htmlClearBtn.disabled = !text;
            }

            tabViewCode.addEventListener('click', () => {
                tabViewCode.classList.add('is-active');
                tabViewPreview.classList.remove('is-active');
                htmlCodeOutput.style.display = 'block';
                htmlVisualPreview.style.display = 'none';
            });

            tabViewPreview.addEventListener('click', () => {
                tabViewPreview.classList.add('is-active');
                tabViewCode.classList.remove('is-active');
                htmlCodeOutput.style.display = 'none';
                htmlVisualPreview.style.display = 'block';
            });

            // Asignar provincia en Formateador Rápido (desde desplegable 24 provincias)
            selHtmlProvinceAll.addEventListener('change', () => {
                const prov = selHtmlProvinceAll.value;
                if (prov) {
                    const sep = selSeparator.value || '|';
                    setProvinceInField(htmlInput, prov, renderSimpleHtml, sep);
                    selHtmlProvinceAll.value = '';
                }
            });

            // Asignar provincia en Formateador Rápido (desde chips rápidos)
            if (provinceChips) provinceChips.addEventListener('click', (e) => {
                const btn = e.target.closest('.chip-prov');
                if (!btn) return;
                const sep = selSeparator.value || '|';
                setProvinceInField(htmlInput, btn.dataset.prov, renderSimpleHtml, sep);
            });

            btnHtmlPaste.addEventListener('click', async () => {
                htmlInput.focus();
                if (navigator.clipboard && navigator.clipboard.readText) {
                    try {
                        const t = await navigator.clipboard.readText();
                        if (t) {
                            htmlInput.value = t;
                            renderSimpleHtml();
                            showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#42783C"><polyline points="20 6 9 17 4 12"/></svg>', 'Texto pegado');
                        }
                    } catch (err) { }
                }
            });

            btnCleanUnicode.addEventListener('click', () => {
                htmlInput.value = toNormalText(htmlInput.value);
                renderSimpleHtml();
                showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#0068AD"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>', 'Texto normalizado');
            });

            htmlClearBtn.addEventListener('click', () => {
                htmlInput.value = '';
                renderSimpleHtml();
                htmlInput.focus();
                showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#0068AD"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>', 'Texto borrado');
            });

            htmlCopyBtn.addEventListener('click', () => {
                copyPlainText(rawSimpleHtml, htmlCopyBtn, htmlCopyLabel, 'Copiar Código HTML', liveStatus, 'HTML copiado');
            });

            btnCopyRich.addEventListener('click', async () => {
                if (!rawSimpleHtml) return;
                if (navigator.clipboard && window.ClipboardItem) {
                    try {
                        const blobHtml = new Blob([rawSimpleHtml], { type: 'text/html' });
                        const blobText = new Blob([htmlVisualPreview.innerText], { type: 'text/plain' });
                        const item = new ClipboardItem({ 'text/html': blobHtml, 'text/plain': blobText });
                        await navigator.clipboard.write([item]);
                        showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#42783C"><polyline points="20 6 9 17 4 12"/></svg>', '¡Copiado para Word / Docs!');
                        return;
                    } catch (err) { }
                }
                copyPlainText(rawSimpleHtml, btnCopyRich, btnCopyRich.querySelector('span'), 'Word / Docs', liveStatus, 'Copiado');
            });

            htmlInput.addEventListener('input', renderSimpleHtml);
            chkAutoCleanUnicode.addEventListener('change', renderSimpleHtml);
            chkEnsurePeriod.addEventListener('change', renderSimpleHtml);
            chkBoldTitle.addEventListener('change', renderSimpleHtml);
            selSeparator.addEventListener('change', renderSimpleHtml);

            // ==============================================================
            // 7. HERRAMIENTA 3: BOLD ITALIC TOOL
            // ==============================================================

            const input = document.getElementById('input');
            const output = document.getElementById('output');
            const copyBtn = document.getElementById('copyBtn');
            const copyLabel = document.getElementById('copyLabel');
            const clearBtn = document.getElementById('clearBtn');
            const charCount = document.getElementById('charCount');
            const btnFlipMode = document.getElementById('btnFlipMode');
            const modeStatus = document.getElementById('modeStatus');
            const btnPasteQuick = document.getElementById('btnPasteQuick');
            const btnSwapBold = document.getElementById('btnSwapBold');
            const selBoldStyle = document.getElementById('selBoldStyle');

            const boxBoldLeft = document.getElementById('boxBoldLeft');
            const boxBoldRight = document.getElementById('boxBoldRight');
            const badgeIconLeft = document.getElementById('badgeIconLeft');
            const badgeIconRight = document.getElementById('badgeIconRight');
            const badgeTextLeft = document.getElementById('badgeTextLeft');
            const badgeTextRight = document.getElementById('badgeTextRight');

            const btnUpper = document.getElementById('btnUpper');
            const btnLower = document.getElementById('btnLower');
            const btnTitle = document.getElementById('btnTitle');
            const btnSpaces = document.getElementById('btnSpaces');

            const statsPanel = document.getElementById('statsPanel');
            const statChars = document.getElementById('statChars');
            const statWords = document.getElementById('statWords');

            let isFlipped = false;

            function updateContainersVisualDistinction() {
                if (!isFlipped) {
                    boxBoldLeft.className = 'workspace-column is-normal-box';
                    badgeIconLeft.innerHTML = '';
                    badgeTextLeft.textContent = 'ENTRADA: TEXTO NORMAL';
                    input.placeholder = 'Escribe o pega aquí texto normal estándar en castellano...';

                    boxBoldRight.className = 'workspace-column is-bold-box';
                    badgeIconRight.textContent = '𝑩';
                    badgeTextRight.textContent = 'SALIDA: BOLD ITALIC';
                    output.classList.remove('normal-font');

                    modeStatus.innerHTML = '<span style="color:var(--muted)">Normal</span> → <span style="color:var(--red)">Bold Italic</span>';
                } else {
                    boxBoldLeft.className = 'workspace-column is-bold-box';
                    badgeIconLeft.textContent = '𝑩';
                    badgeTextLeft.textContent = 'ENTRADA: BOLD ITALIC';
                    input.placeholder = 'Pega aquí texto con fuentes decorativas (WhatsApp, Facebook, 𝑩𝒐𝒍𝒅 𝑰𝒕𝒂𝒍𝒊𝒄)...';

                    boxBoldRight.className = 'workspace-column is-normal-box';
                    badgeIconRight.innerHTML = '';
                    badgeTextRight.textContent = 'SALIDA: TEXTO NORMAL';
                    output.classList.add('normal-font');

                    modeStatus.innerHTML = '<span style="color:var(--red)">Bold Italic</span> → <span style="color:var(--muted)">Normal</span>';
                }
            }

            
            const btnApplySelectedOnly = document.getElementById('btnApplySelectedOnly');
            if (btnApplySelectedOnly) {
                btnApplySelectedOnly.addEventListener('click', () => {
                    const start = input.selectionStart;
                    const end = input.selectionEnd;
                    if (start === end) {
                        showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#f59e0b"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/></svg>', 'Sombrea primero con el mouse la parte que quieres transformar');
                        return;
                    }
                    const selected = input.value.substring(start, end);
                    const transformed = isFlipped
                        ? toNormalText(selected)
                        : convertToStyledUnicode(selected, selBoldStyle.value);
                    input.value = input.value.substring(0, start) + transformed + input.value.substring(end);
                    renderBoldItalic();
                    showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#42783C"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>', 'Fragmento seleccionado transformado');
                });
            }

            function renderBoldItalic() {
                const text = input.value;
                const hasFancy = containsFancyText(text);
                const selectedStyle = selBoldStyle.value;

                let outputText = '';
                if (text) {
                    if (isFlipped || hasFancy) {
                        outputText = toNormalText(text);
                    } else {
                        outputText = convertToStyledUnicode(text, selectedStyle);
                    }

                    statChars.textContent = text.length;
                    statWords.textContent = text.trim().split(/\s+/).filter(Boolean).length;
                    statsPanel.style.display = 'flex';
                } else {
                    statsPanel.style.display = 'none';
                }

                output.textContent = outputText;
                copyBtn.disabled = text.length === 0;
                btnSwapBold.disabled = !outputText;
                clearBtn.disabled = text.length === 0;
                charCount.textContent = `${text.length} caracteres`;
            }

            function toggleMode(showToastMsg = true) {
                isFlipped = !isFlipped;
                btnFlipMode.classList.toggle('is-flipped', isFlipped);
                updateContainersVisualDistinction();
                if (showToastMsg) {
                    showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#0068AD"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>', isFlipped ? 'Modo: Traducir a texto normal' : 'Modo: Convertir a Bold Italic');
                }
                renderBoldItalic();
            }

            btnFlipMode.addEventListener('click', () => toggleMode(true));
            selBoldStyle.addEventListener('change', renderBoldItalic);

            btnPasteQuick.addEventListener('click', async () => {
                input.focus();
                if (navigator.clipboard && navigator.clipboard.readText) {
                    try {
                        const t = await navigator.clipboard.readText();
                        if (t) {
                            input.value = t;
                            renderBoldItalic();
                            showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#42783C"><polyline points="20 6 9 17 4 12"/></svg>', 'Texto pegado');
                        }
                    } catch (err) { }
                }
            });

            btnSwapBold.addEventListener('click', () => {
                const outText = output.textContent;
                if (!outText) return;
                input.value = outText;
                isFlipped = !isFlipped;
                btnFlipMode.classList.toggle('is-flipped', isFlipped);
                updateContainersVisualDistinction();
                renderBoldItalic();
                showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#0068AD"><path d="m16 3 4 4-4 4"/><path d="M20 7H4"/><path d="m8 21-4-4 4-4"/><path d="M4 17h16"/></svg>', 'Textos intercambiados');
            });

            copyBtn.addEventListener('click', () => {
                copyPlainText(output.textContent, copyBtn, copyLabel, 'Copiar Resultado', liveStatus, 'Copiado');
            });

            clearBtn.addEventListener('click', () => {
                input.value = '';
                renderBoldItalic();
                input.focus();
                showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#0068AD"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>', 'Texto borrado');
            });

            btnUpper.addEventListener('click', () => { input.value = input.value.toUpperCase(); renderBoldItalic(); });
            btnLower.addEventListener('click', () => { input.value = input.value.toLowerCase(); renderBoldItalic(); });
            btnTitle.addEventListener('click', () => { input.value = input.value.toLowerCase().replace(/(^|\s)\S/g, l => l.toUpperCase()); renderBoldItalic(); });
            btnSpaces.addEventListener('click', () => { input.value = input.value.replace(/\s+/g, ' ').trim(); renderBoldItalic(); });
            input.addEventListener('input', renderBoldItalic);

            // ==============================================================
            // 8. HERRAMIENTA 4: COMPRESOR DE VIDEO (< 1 MB)
            // ==============================================================

            let currentVideoFile = null;
            let currentCompressedBlob = null;
            let isCompressing = false;
            let isBatchCompressing = false;
            let cancelRequested = false;

            // Estado para múltiples videos en lote
            let batchVideoFiles = [];
            let activeBatchVideoIndex = 0;

            const videoFileInput = document.getElementById('videoFileInput');
            const videoDropZone = document.getElementById('videoDropZone');
            const btnSelectVideo = document.getElementById('btnSelectVideo');
            const videoMetaCard = document.getElementById('videoMetaCard');
            const videoFileName = document.getElementById('videoFileName');
            const videoFileFormat = document.getElementById('videoFileFormat');
            const btnRemoveVideo = document.getElementById('btnRemoveVideo');
            const videoOriginalElement = document.getElementById('videoOriginalElement');
            const statOrigSize = document.getElementById('statOrigSize');
            const statOrigDuration = document.getElementById('statOrigDuration');
            const statOrigRes = document.getElementById('statOrigRes');
            const videoSourceStatus = document.getElementById('videoSourceStatus');

            // Elementos del carrusel en lote de videos
            const batchVideoThumbnailsBar = document.getElementById('batchVideoThumbnailsBar');
            const lblBatchVideoCount = document.getElementById('lblBatchVideoCount');
            const batchVideoList = document.getElementById('batchVideoList');
            const btnCompressBatchAll = document.getElementById('btnCompressBatchAll');
            const btnCompressBatchAllLabel = document.getElementById('btnCompressBatchAllLabel');
            const btnDownloadBatchAllVideos = document.getElementById('btnDownloadBatchAllVideos');
            const btnDownloadBatchAllVideosLabel = document.getElementById('btnDownloadBatchAllVideosLabel');

            // Botón de extracción de portada en fotograma actual (1914 x 1350 px)
            const btnCaptureVideoCover = document.getElementById('btnCaptureVideoCover');

            // Controles de Recorte / Trimming
            const videoTrimSection = document.getElementById('videoTrimSection');
            const trimDurationBadge = document.getElementById('trimDurationBadge');
            const chipTrimAll = document.getElementById('chipTrimAll');
            const chipTrim10 = document.getElementById('chipTrim10');
            const chipTrim15 = document.getElementById('chipTrim15');
            const chipTrim30 = document.getElementById('chipTrim30');
            const chipTrimCustom = document.getElementById('chipTrimCustom');
            const inputTrimStart = document.getElementById('inputTrimStart');
            const inputTrimEnd = document.getElementById('inputTrimEnd');
            const labelStartTimeFormat = document.getElementById('labelStartTimeFormat');
            const labelEndTimeFormat = document.getElementById('labelEndTimeFormat');
            const btnSyncStart = document.getElementById('btnSyncStart');
            const btnSyncEnd = document.getElementById('btnSyncEnd');
            const btnPreviewFragment = document.getElementById('btnPreviewFragment');

            let previewInterval = null;
            let selectedPreset = 'all';

            // Elementos del control dinámico de límite máximo
            const selTopbarMaxLimit = document.getElementById('selTopbarMaxLimit');
            const lblCurrentLimitBadge = document.getElementById('lblCurrentLimitBadge');
            const limitPresetChips = document.getElementById('limitPresetChips');
            const rowCustomLimit = document.getElementById('rowCustomLimit');
            const inputCustomLimitVal = document.getElementById('inputCustomLimitVal');
            const selCustomLimitUnit = document.getElementById('selCustomLimitUnit');
            const btnApplyCustomLimit = document.getElementById('btnApplyCustomLimit');

            let currentMaxLimitKB = 950;
            let currentLimitLabel = '< 1.00 MB';

            function updateMaxLimit(targetKB, displayLabel, isCustom = false) {
                currentMaxLimitKB = targetKB;
                currentLimitLabel = displayLabel;

                if (batchVideoFiles[activeBatchVideoIndex]) {
                    batchVideoFiles[activeBatchVideoIndex].limitKB = targetKB;
                }

                if (lblCurrentLimitBadge) lblCurrentLimitBadge.textContent = displayLabel;

                if (selTopbarMaxLimit) {
                    if (isCustom) {
                        selTopbarMaxLimit.value = 'custom';
                    } else {
                        selTopbarMaxLimit.value = targetKB.toString();
                    }
                }

                if (limitPresetChips) {
                    const chips = limitPresetChips.querySelectorAll('.chip-prov');
                    chips.forEach(chip => {
                        if (isCustom && chip.getAttribute('data-limit') === 'custom') {
                            chip.classList.add('is-active');
                        } else if (!isCustom && chip.getAttribute('data-limit') === targetKB.toString()) {
                            chip.classList.add('is-active');
                        } else {
                            chip.classList.remove('is-active');
                        }
                    });
                }

                if (rowCustomLimit) {
                    rowCustomLimit.style.display = isCustom ? 'flex' : 'none';
                }

                if (btnStartCompressLabel) {
                    btnStartCompressLabel.textContent = 'Comprimir Video a Menos de ' + displayLabel.replace('< ', '');
                }

                showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#CF0A2C"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>', 'Límite Máximo fijado en: ' + displayLabel);
            }

            if (selTopbarMaxLimit) {
                selTopbarMaxLimit.addEventListener('change', (e) => {
                    const val = e.target.value;
                    if (val === 'custom') {
                        updateMaxLimit(currentMaxLimitKB, currentLimitLabel, true);
                    } else {
                        const kb = parseInt(val, 10);
                        const mb = (kb / 1024).toFixed(2);
                        const label = kb < 1000 ? ('<' + kb + ' KB') : ('<' + mb + ' MB');
                        updateMaxLimit(kb, label, false);
                    }
                });
            }

            if (limitPresetChips) {
                limitPresetChips.addEventListener('click', (e) => {
                    const btn = e.target.closest('.chip-prov');
                    if (!btn) return;
                    const limitVal = btn.getAttribute('data-limit');
                    if (limitVal === 'custom') {
                        updateMaxLimit(currentMaxLimitKB, currentLimitLabel, true);
                    } else {
                        const kb = parseInt(limitVal, 10);
                        const mb = (kb / 1024).toFixed(2);
                        const label = kb < 1000 ? ('<' + kb + ' KB') : ('<' + mb + ' MB');
                        updateMaxLimit(kb, label, false);
                    }
                });
            }

            if (btnApplyCustomLimit) {
                btnApplyCustomLimit.addEventListener('click', () => {
                    const num = parseFloat(inputCustomLimitVal.value);
                    if (isNaN(num) || num <= 0) {
                        showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#f59e0b"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/></svg>', 'Ingresa un número válido para el límite');
                        return;
                    }
                    const unit = selCustomLimitUnit.value;
                    let kb = 0;
                    let label = '';
                    if (unit === 'MB') {
                        kb = Math.round(num * 1024);
                        label = '<' + num.toFixed(2) + ' MB';
                    } else {
                        kb = Math.round(num);
                        label = '<' + num + ' KB';
                    }
                    updateMaxLimit(kb, label, true);
                });
            }

            const selTargetRes = document.getElementById('selTargetRes');
            const chkKeepAudio = document.getElementById('chkKeepAudio');
            const btnStartCompress = document.getElementById('btnStartCompress');
            const btnStartCompressLabel = document.getElementById('btnStartCompressLabel');

            const compressIdleBox = document.getElementById('compressIdleBox');
            const compressProgressBox = document.getElementById('compressProgressBox');
            const compressResultBox = document.getElementById('compressResultBox');
            const compressStepText = document.getElementById('compressStepText');
            const compressDetailText = document.getElementById('compressDetailText');
            const compressProgressBar = document.getElementById('compressProgressBar');
            const compressPercentText = document.getElementById('compressPercentText');
            const compressTimeText = document.getElementById('compressTimeText');
            const btnCancelCompress = document.getElementById('btnCancelCompress');

            const videoCompressedElement = document.getElementById('videoCompressedElement');
            const compOriginalSize = document.getElementById('compOriginalSize');
            const compFinalSize = document.getElementById('compFinalSize');
            const compSavings = document.getElementById('compSavings');
            const btnDownloadCompressed = document.getElementById('btnDownloadCompressed');
            const btnDownloadCompressedLabel = document.getElementById('btnDownloadCompressedLabel');
            const btnCompressAnother = document.getElementById('btnCompressAnother');
            const compressStatusBadge = document.getElementById('compressStatusBadge');

            function formatTime(secs) {
                if (!secs || isNaN(secs)) return '00:00';
                const m = Math.floor(secs / 60);
                const s = Math.floor(secs % 60);
                return m.toString().padStart(2, '0') + ':' + s.toString().padStart(2, '0');
            }

            function formatBytes(bytes) {
                if (!bytes || bytes === 0) return '0 B';
                if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(0) + ' KB';
                return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
            }

            function updateTrimUI(source = 'input') {
                const totalDur = (videoOriginalElement && videoOriginalElement.duration) ? videoOriginalElement.duration : 0;
                let s = Math.max(0, parseFloat(inputTrimStart.value) || 0);
                let e = parseFloat(inputTrimEnd.value);
                if (isNaN(e)) e = totalDur > 0 ? totalDur : 10;

                if (totalDur > 0) {
                    e = Math.min(totalDur, e);
                    if (e < s + 0.5) {
                        e = Math.min(totalDur, s + 0.5);
                        inputTrimEnd.value = e.toFixed(1);
                    }
                } else {
                    if (e < s + 0.5) {
                        e = s + 0.5;
                        inputTrimEnd.value = e.toFixed(1);
                    }
                }

                if (labelStartTimeFormat) labelStartTimeFormat.textContent = formatTime(s);
                if (labelEndTimeFormat) labelEndTimeFormat.textContent = formatTime(e);

                const clipDuration = Math.max(0.5, e - s);
                const isFull = (totalDur > 0 && s === 0 && Math.abs(e - totalDur) < 0.5) || (totalDur === 0 && selectedPreset === 'all');

                if (trimDurationBadge) {
                    if (isFull) {
                        trimDurationBadge.textContent = totalDur > 0 ? ('Segmento: Todo el video (' + formatTime(totalDur) + ')') : 'Segmento: Todo el video';
                    } else {
                        trimDurationBadge.textContent = 'Segmento: ' + clipDuration.toFixed(1) + 's (' + formatTime(s) + ' → ' + formatTime(e) + ')';
                    }
                }

                // Guardar en el video activo del lote
                if (batchVideoFiles[activeBatchVideoIndex]) {
                    batchVideoFiles[activeBatchVideoIndex].trimStart = s;
                    batchVideoFiles[activeBatchVideoIndex].trimEnd = e;
                    batchVideoFiles[activeBatchVideoIndex].trimMode = selectedPreset;
                    renderBatchVideoThumbnails();
                }

                [chipTrimAll, chipTrim10, chipTrim15, chipTrim30, chipTrimCustom].forEach(c => c && c.classList.remove('is-active'));
                if (isFull) {
                    if (chipTrimAll) chipTrimAll.classList.add('is-active');
                } else if (selectedPreset === '10' && s === 0 && Math.abs(e - 10) < 0.2) {
                    if (chipTrim10) chipTrim10.classList.add('is-active');
                } else if (selectedPreset === '15' && s === 0 && Math.abs(e - 15) < 0.2) {
                    if (chipTrim15) chipTrim15.classList.add('is-active');
                } else if (selectedPreset === '30' && s === 0 && Math.abs(e - 30) < 0.2) {
                    if (chipTrim30) chipTrim30.classList.add('is-active');
                } else {
                    if (chipTrimCustom) chipTrimCustom.classList.add('is-active');
                }
            }

            function setTrimRange(start, end, preset = 'custom') {
                selectedPreset = preset;
                inputTrimStart.value = start.toFixed(1);
                inputTrimEnd.value = end.toFixed(1);
                updateTrimUI('preset');
                if (videoOriginalElement) videoOriginalElement.currentTime = start;
            }

            function initTrimControls(duration) {
                if (!duration || duration <= 0) return;
                inputTrimStart.max = duration.toFixed(1);
                inputTrimEnd.max = duration.toFixed(1);
                inputTrimStart.step = '0.1';
                inputTrimEnd.step = '0.1';

                const currentItem = batchVideoFiles[activeBatchVideoIndex];
                if (currentItem && currentItem.trimEnd > 0) {
                    inputTrimStart.value = currentItem.trimStart.toFixed(1);
                    inputTrimEnd.value = currentItem.trimEnd.toFixed(1);
                } else {
                    inputTrimStart.value = '0.0';
                    inputTrimEnd.value = duration.toFixed(1);
                }
                updateTrimUI('init');
            }

            // Eventos Trimming
            if (inputTrimStart) inputTrimStart.addEventListener('input', () => { selectedPreset = 'custom'; updateTrimUI('input'); });
            if (inputTrimEnd) inputTrimEnd.addEventListener('input', () => { selectedPreset = 'custom'; updateTrimUI('input'); });
            if (chipTrimAll) chipTrimAll.addEventListener('click', () => {
                const dur = (videoOriginalElement && videoOriginalElement.duration) ? videoOriginalElement.duration : 0;
                setTrimRange(0, dur, 'all');
            });
            if (chipTrim10) chipTrim10.addEventListener('click', () => {
                const dur = (videoOriginalElement && videoOriginalElement.duration) ? videoOriginalElement.duration : 10;
                setTrimRange(0, Math.min(dur, 10), '10');
            });
            if (chipTrim15) chipTrim15.addEventListener('click', () => {
                const dur = (videoOriginalElement && videoOriginalElement.duration) ? videoOriginalElement.duration : 15;
                setTrimRange(0, Math.min(dur, 15), '15');
            });
            if (chipTrim30) chipTrim30.addEventListener('click', () => {
                const dur = (videoOriginalElement && videoOriginalElement.duration) ? videoOriginalElement.duration : 30;
                setTrimRange(0, Math.min(dur, 30), '30');
            });
            if (chipTrimCustom) chipTrimCustom.addEventListener('click', () => {
                selectedPreset = 'custom';
                updateTrimUI('custom');
                inputTrimStart.focus();
            });

            if (btnSyncStart && videoOriginalElement) {
                btnSyncStart.addEventListener('click', () => {
                    const ct = videoOriginalElement.currentTime || 0;
                    inputTrimStart.value = ct.toFixed(1);
                    selectedPreset = 'custom';
                    updateTrimUI('sync');
                    showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#0068AD"><polygon points="5 3 19 12 5 21 5 3"/></svg>', 'Inicio fijado en ' + formatTime(ct));
                });
            }

            if (btnSyncEnd && videoOriginalElement) {
                btnSyncEnd.addEventListener('click', () => {
                    const ct = videoOriginalElement.currentTime || 0;
                    inputTrimEnd.value = ct.toFixed(1);
                    selectedPreset = 'custom';
                    updateTrimUI('sync');
                    showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#0068AD"><polygon points="5 3 19 12 5 21 5 3"/></svg>', 'Final fijado en ' + formatTime(ct));
                });
            }

            if (btnPreviewFragment && videoOriginalElement) {
                btnPreviewFragment.addEventListener('click', () => {
                    if (previewInterval) {
                        clearInterval(previewInterval);
                        previewInterval = null;
                        videoOriginalElement.pause();
                        btnPreviewFragment.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="5 3 19 12 5 21 5 3"/></svg><span>Probar solo este fragmento</span>';
                        return;
                    }

                    const s = Math.max(0, parseFloat(inputTrimStart.value) || 0);
                    const e = parseFloat(inputTrimEnd.value) || videoOriginalElement.duration;

                    videoOriginalElement.currentTime = s;
                    videoOriginalElement.play().then(() => {
                        btnPreviewFragment.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg><span>Detener prueba</span>';

                        previewInterval = setInterval(() => {
                            if (videoOriginalElement.currentTime >= e || videoOriginalElement.ended) {
                                clearInterval(previewInterval);
                                previewInterval = null;
                                videoOriginalElement.pause();
                                btnPreviewFragment.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="5 3 19 12 5 21 5 3"/></svg><span>Probar solo este fragmento</span>';
                            }
                        }, 80);
                    }).catch(() => {});
                });
            }

            // Extracción de fotograma en tiempo real para Portada (1914 x 1350 px)
            if (btnCaptureVideoCover) {
                btnCaptureVideoCover.addEventListener('click', () => {
                    if (!videoOriginalElement || !currentVideoFile) {
                        showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#f59e0b"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>', 'Carga un video para extraer la portada');
                        return;
                    }

                    const canvas = document.createElement('canvas');
                    canvas.width = 1914;
                    canvas.height = 1350;
                    const ctx = canvas.getContext('2d');

                    const vw = videoOriginalElement.videoWidth || 1920;
                    const vh = videoOriginalElement.videoHeight || 1080;
                    const targetRatio = 1914 / 1350;
                    const videoRatio = vw / vh;

                    let sw, sh, sx, sy;
                    if (videoRatio > targetRatio) {
                        sh = vh;
                        sw = vh * targetRatio;
                        sx = (vw - sw) / 2;
                        sy = 0;
                    } else {
                        sw = vw;
                        sh = vw / targetRatio;
                        sx = 0;
                        sy = (vh - sh) / 2;
                    }

                    ctx.drawImage(videoOriginalElement, sx, sy, sw, sh, 0, 0, 1914, 1350);

                    canvas.toBlob((blob) => {
                        if (!blob) return;
                        const coverUrl = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = coverUrl;
                        a.download = 'portada_1914x1350.webp';
                        document.body.appendChild(a);
                        a.click();
                        document.body.removeChild(a);
                        setTimeout(() => URL.revokeObjectURL(coverUrl), 5000);
                        showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#42783C"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>', '¡Portada 1914×1350 px exportada como portada_1914x1350.webp!');
                    }, 'image/webp', 0.92);
                });
            }

            // Guardar configuración actual del video en edición
            function saveActiveVideoSettings() {
                if (!batchVideoFiles || !batchVideoFiles[activeBatchVideoIndex]) return;
                const item = batchVideoFiles[activeBatchVideoIndex];
                item.trimStart = Math.max(0, parseFloat(inputTrimStart.value) || 0);
                item.trimEnd = parseFloat(inputTrimEnd.value) || item.duration || 10;
                item.limitKB = currentMaxLimitKB || 950;
                item.targetRes = selTargetRes ? selTargetRes.value : 'auto';
                item.keepAudio = chkKeepAudio ? chkKeepAudio.checked : true;
            }

            // Cargar configuración de un video específico en la interfaz
            function loadVideoIntoUI(idx) {
                if (!batchVideoFiles || !batchVideoFiles[idx]) return;
                activeBatchVideoIndex = idx;
                const item = batchVideoFiles[idx];
                currentVideoFile = item.file;

                videoFileName.textContent = item.name;
                videoFileFormat.textContent = (item.file.type || 'video') + ' • ' + formatBytes(item.file.size);
                statOrigSize.textContent = formatBytes(item.file.size);
                statOrigDuration.textContent = formatTime(item.duration);
                statOrigRes.textContent = item.width + 'x' + item.height;
                videoSourceStatus.textContent = 'Video (' + (idx + 1) + '/' + batchVideoFiles.length + '): ' + formatBytes(item.file.size);

                videoOriginalElement.src = item.url;
                videoOriginalElement.onloadedmetadata = () => {
                    initTrimControls(item.duration);
                };

                // Actualizar controles con la configuración del video
                if (selTargetRes) selTargetRes.value = item.targetRes || 'auto';
                if (chkKeepAudio) chkKeepAudio.checked = item.keepAudio !== false;
                if (selTopbarMaxLimit) {
                    const kb = item.limitKB || 950;
                    selTopbarMaxLimit.value = kb.toString();
                    currentMaxLimitKB = kb;
                    currentLimitLabel = kb < 1000 ? ('< ' + kb + ' KB') : ('< ' + (kb / 1024).toFixed(2) + ' MB');
                    if (lblCurrentLimitBadge) lblCurrentLimitBadge.textContent = currentLimitLabel;
                }

                initTrimControls(item.duration);

                // Si ya fue comprimido, mostrar resultado; sino estado inicial
                if (item.status === 'done' && item.resultBlob) {
                    displayCompressionResult(item.resultBlob, item.isMp4, {
                        isTrimmed: item.trimStart > 0 || Math.abs(item.trimEnd - item.duration) > 0.5,
                        start: item.trimStart,
                        end: item.trimEnd,
                        clipDuration: Math.max(0.5, item.trimEnd - item.trimStart)
                    });
                } else {
                    compressIdleBox.style.display = 'flex';
                    compressProgressBox.style.display = 'none';
                    compressResultBox.style.display = 'none';
                    compressStatusBadge.style.display = 'none';
                }

                btnStartCompress.disabled = false;
                renderBatchVideoThumbnails();
            }

            // Renderizar la barra de videos en lote
            function renderBatchVideoThumbnails() {
                if (!batchVideoThumbnailsBar || !batchVideoList) return;

                if (!batchVideoFiles || batchVideoFiles.length <= 1) {
                    batchVideoThumbnailsBar.style.display = 'none';
                    if (btnCompressBatchAll) btnCompressBatchAll.style.display = 'none';
                    if (btnDownloadBatchAllVideos) btnDownloadBatchAllVideos.style.display = 'none';
                    return;
                }

                batchVideoThumbnailsBar.style.display = 'block';
                if (lblBatchVideoCount) lblBatchVideoCount.textContent = batchVideoFiles.length + ' videos cargados';

                if (btnCompressBatchAll) {
                    btnCompressBatchAll.style.display = 'inline-flex';
                    if (btnCompressBatchAllLabel) {
                        btnCompressBatchAllLabel.textContent = 'Comprimir Todo el Lote (' + batchVideoFiles.length + ' videos)';
                    }
                }

                const allCompleted = batchVideoFiles.length > 0 && batchVideoFiles.every(v => v.status === 'done' && v.resultBlob);
                if (btnDownloadBatchAllVideos) {
                    btnDownloadBatchAllVideos.style.display = allCompleted ? 'inline-flex' : 'none';
                    if (btnDownloadBatchAllVideosLabel) {
                        btnDownloadBatchAllVideosLabel.textContent = 'Descargar Lote de Videos (' + batchVideoFiles.length + ')';
                    }
                }

                batchVideoList.innerHTML = '';
                batchVideoFiles.forEach((item, idx) => {
                    const card = document.createElement('div');
                    card.className = 'batch-video-item' + (idx === activeBatchVideoIndex ? ' is-active' : '');

                    let badgeHtml = '<span class="batch-video-badge badge-pending">Sin procesar</span>';
                    if (item.status === 'compressing') {
                        badgeHtml = '<span class="batch-video-badge badge-processing">Comprimiendo...</span>';
                    } else if (item.status === 'done') {
                        badgeHtml = '<span class="batch-video-badge badge-done">✓ ' + formatBytes(item.resultSize) + '</span>';
                    } else if (item.status === 'error') {
                        badgeHtml = '<span class="batch-video-badge badge-error">Error</span>';
                    }

                    const clipDur = Math.max(0.5, (item.trimEnd || item.duration) - (item.trimStart || 0));

                    card.innerHTML = '<div style="display:flex;align-items:center;gap:8px;">' +
                        '<div class="batch-video-num">' + (idx + 1) + '</div>' +
                        '<div style="overflow:hidden;flex:1;">' +
                            '<div class="batch-video-title" title="' + item.name + '">' + item.name + '</div>' +
                            '<div class="batch-video-meta">' + formatTime(clipDur) + ' • ' + formatBytes(item.size) + '</div>' +
                        '</div>' +
                        badgeHtml +
                    '</div>';

                    card.addEventListener('click', () => {
                        if (isCompressing || isBatchCompressing) return;
                        saveActiveVideoSettings();
                        loadVideoIntoUI(idx);
                    });

                    batchVideoList.appendChild(card);
                });
            }

            // Manejo de carga de archivos (1 o múltiples)
            async function handleVideoSelection(inputArg) {
                const fileList = inputArg instanceof FileList || Array.isArray(inputArg) ? Array.from(inputArg) : (inputArg ? [inputArg] : []);
                const validFiles = fileList.filter(f => f && (f.type.startsWith('video/') || /\.(mp4|webm|mov|mkv|avi)$/i.test(f.name)));

                if (validFiles.length === 0) {
                    showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#f59e0b"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>', 'Por favor selecciona archivos de video válidos (MP4, WebM, MOV, MKV)');
                    return;
                }

                showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#0068AD"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>', 'Cargando ' + validFiles.length + ' video(s)...');

                batchVideoFiles = [];
                activeBatchVideoIndex = 0;

                for (let i = 0; i < validFiles.length; i++) {
                    const f = validFiles[i];
                    const objUrl = URL.createObjectURL(f);
                    let dur = 10;
                    let vw = 1280;
                    let vh = 720;

                    try {
                        const tempVid = document.createElement('video');
                        tempVid.preload = 'metadata';
                        tempVid.src = objUrl;
                        await new Promise((resolve) => {
                            tempVid.onloadedmetadata = () => {
                                dur = tempVid.duration || 10;
                                vw = tempVid.videoWidth || 1280;
                                vh = tempVid.videoHeight || 720;
                                resolve();
                            };
                            tempVid.onerror = () => resolve();
                            setTimeout(resolve, 2000);
                        });
                    } catch (e) {}

                    batchVideoFiles.push({
                        id: 'vid_' + Date.now() + '_' + i,
                        file: f,
                        name: f.name,
                        size: f.size,
                        url: objUrl,
                        duration: dur,
                        width: vw,
                        height: vh,
                        trimStart: 0,
                        trimEnd: dur,
                        trimMode: 'all',
                        limitKB: currentMaxLimitKB || 950,
                        targetRes: selTargetRes ? selTargetRes.value : 'auto',
                        keepAudio: chkKeepAudio ? chkKeepAudio.checked : true,
                        status: 'pending',
                        resultBlob: null,
                        resultSize: 0,
                        isMp4: false,
                        downloadFileName: ''
                    });
                }

                videoDropZone.style.display = 'none';
                videoMetaCard.style.display = 'flex';

                loadVideoIntoUI(0);
                renderBatchVideoThumbnails();

                if (batchVideoFiles.length > 1) {
                    showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#42783C"><polyline points="20 6 9 17 4 12"/></svg>', '¡Lote de ' + batchVideoFiles.length + ' videos cargado! Configura el tiempo de cada uno o comprime el lote.');
                } else {
                    showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#42783C"><polyline points="20 6 9 17 4 12"/></svg>', 'Video cargado: ' + batchVideoFiles[0].name);
                }
            }

            // Click y Drag & Drop
            btnSelectVideo.addEventListener('click', (e) => {
                e.stopPropagation();
                videoFileInput.click();
            });

            videoDropZone.addEventListener('click', () => {
                videoFileInput.click();
            });

            videoFileInput.addEventListener('change', (e) => {
                if (e.target.files && e.target.files.length > 0) {
                    handleVideoSelection(e.target.files);
                }
            });

            videoDropZone.addEventListener('dragover', (e) => {
                e.preventDefault();
                videoDropZone.classList.add('dragover');
            });

            videoDropZone.addEventListener('dragleave', () => {
                videoDropZone.classList.remove('dragover');
            });

            videoDropZone.addEventListener('drop', (e) => {
                e.preventDefault();
                videoDropZone.classList.remove('dragover');
                if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                    handleVideoSelection(e.dataTransfer.files);
                }
            });

            btnRemoveVideo.addEventListener('click', () => {
                currentVideoFile = null;
                currentCompressedBlob = null;
                if (previewInterval) clearInterval(previewInterval);
                batchVideoFiles.forEach(v => {
                    try { URL.revokeObjectURL(v.url); } catch(e) {}
                });
                batchVideoFiles = [];
                activeBatchVideoIndex = 0;
                renderBatchVideoThumbnails();

                videoFileInput.value = '';
                videoOriginalElement.src = '';
                videoDropZone.style.display = 'flex';
                videoMetaCard.style.display = 'none';
                btnStartCompress.disabled = true;
                videoSourceStatus.textContent = 'MP4, WebM, MOV, MKV';
                compressIdleBox.style.display = 'flex';
                compressProgressBox.style.display = 'none';
                compressResultBox.style.display = 'none';
                compressStatusBadge.style.display = 'none';
            });

            btnCompressAnother.addEventListener('click', () => {
                btnRemoveVideo.click();
            });

            btnCancelCompress.addEventListener('click', () => {
                cancelRequested = true;
                showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#f59e0b"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>', 'Cancelando compresión...');
            });

            // Tarea modular para comprimir un solo video (usado tanto individual como en lote)
            function compressSingleVideoTask(videoItem, onProgress) {
                return new Promise(async (resolve, reject) => {
                    const targetKB = videoItem.limitKB || currentMaxLimitKB || 950;
                    const targetBytes = targetKB * 1024;
                    const keepAudio = videoItem.keepAudio !== false;

                    const offVideo = document.createElement('video');
                    offVideo.src = videoItem.url;
                    offVideo.muted = true;
                    offVideo.playsInline = true;
                    offVideo.preload = 'auto';

                    try {
                        await new Promise((res, rej) => {
                            offVideo.onloadedmetadata = () => res();
                            offVideo.onerror = () => rej(new Error('No se pudo leer la metadata del video'));
                            setTimeout(() => res(), 3000);
                        });
                    } catch (err) {
                        return reject(err);
                    }

                    const totalVideoDuration = offVideo.duration || videoItem.duration || 1;
                    let startSec = Math.max(0, videoItem.trimStart || 0);
                    let endSec = Math.min(totalVideoDuration, videoItem.trimEnd || totalVideoDuration);
                    if (endSec < startSec + 0.5) endSec = Math.min(totalVideoDuration, startSec + 0.5);
                    const clipDuration = Math.max(0.5, endSec - startSec);
                    const isTrimmed = (startSec > 0 || Math.abs(endSec - totalVideoDuration) > 0.5);

                    const origW = offVideo.videoWidth || videoItem.width || 640;
                    const origH = offVideo.videoHeight || videoItem.height || 480;

                    const usableBytes = targetBytes * 0.88;
                    const totalBitrate = Math.max(50000, Math.floor((usableBytes * 8) / clipDuration));
                    const audioBitrate = keepAudio ? Math.min(48000, Math.floor(totalBitrate * 0.15)) : 0;
                    let videoBitrate = Math.max(45000, totalBitrate - audioBitrate);

                    let targetW = origW;
                    let targetH = origH;
                    const chosenRes = videoItem.targetRes || 'auto';

                    if (chosenRes === 'auto') {
                        if (videoBitrate < 250000) {
                            targetH = Math.min(origH, 360);
                        } else if (videoBitrate < 550000) {
                            targetH = Math.min(origH, 480);
                        } else {
                            targetH = Math.min(origH, 720);
                        }
                        targetW = Math.round((origW / origH) * targetH);
                    } else {
                        const reqH = parseInt(chosenRes, 10);
                        if (reqH && reqH < origH) {
                            targetH = reqH;
                            targetW = Math.round((origW / origH) * targetH);
                        }
                    }

                    targetW = targetW - (targetW % 2);
                    targetH = targetH - (targetH % 2);

                    const canvas = document.createElement('canvas');
                    canvas.width = targetW;
                    canvas.height = targetH;
                    const ctx = canvas.getContext('2d', { alpha: false });

                    const targetFPS = clipDuration > 30 ? 20 : 24;
                    const canvasStream = canvas.captureStream(targetFPS);

                    if (keepAudio) {
                        try {
                            if (typeof offVideo.captureStream === 'function') {
                                const vStream = offVideo.captureStream();
                                const aTracks = vStream.getAudioTracks();
                                if (aTracks.length > 0) canvasStream.addTrack(aTracks[0]);
                            }
                        } catch (e) {}
                    }

                    const selFmtEl = document.getElementById('selVideoFormatTarget');
                    const preferredFmt = videoItem.formatTarget || (selFmtEl ? selFmtEl.value : 'mp4');
                    const mp4Types = [
                        'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
                        'video/mp4;codecs=avc1',
                        'video/mp4'
                    ];
                    const webmTypes = [
                        'video/webm;codecs=vp9,opus',
                        'video/webm;codecs=vp8,opus',
                        'video/webm'
                    ];
                    const candidateTypes = preferredFmt === 'webm'
                        ? [...webmTypes, ...mp4Types]
                        : [...mp4Types, ...webmTypes];
                    let selectedMime = candidateTypes.find(t => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) || '';

                    let recorder = null;
                    try {
                        const recOpts = { videoBitsPerSecond: videoBitrate };
                        if (selectedMime) recOpts.mimeType = selectedMime;
                        if (audioBitrate > 0) recOpts.audioBitsPerSecond = audioBitrate;
                        recorder = new MediaRecorder(canvasStream, recOpts);
                    } catch (err) {
                        recorder = new MediaRecorder(canvasStream);
                    }

                    const chunks = [];
                    recorder.ondataavailable = (e) => {
                        if (e.data && e.data.size > 0) chunks.push(e.data);
                    };

                    const startTime = Date.now();
                    let animId = null;

                    recorder.onstop = () => {
                        if (animId) cancelAnimationFrame(animId);

                        if (cancelRequested) {
                            return reject(new Error('Compresión cancelada'));
                        }

                        const isMp4 = (recorder.mimeType || selectedMime).includes('mp4');
                        const finalMime = isMp4 ? 'video/mp4' : 'video/webm';
                        const compressedBlob = new Blob(chunks, { type: finalMime });
                        const ext = isMp4 ? 'mp4' : 'webm';
                        const baseName = (videoItem.name || 'video').replace(/\.[^/.]+$/, '');
                        const downloadFileName = isTrimmed
                            ? (baseName + '_recorte_' + Math.round(startSec) + 's-' + Math.round(endSec) + 's_menor1MB.' + ext)
                            : (baseName + '_menor1MB.' + ext);

                        resolve({
                            blob: compressedBlob,
                            isMp4,
                            downloadFileName,
                            size: compressedBlob.size,
                            trimInfo: { isTrimmed, start: startSec, end: endSec, clipDuration }
                        });
                    };

                    if (onProgress) {
                        onProgress({
                            pct: 0,
                            step: 'Ajustando inicio (' + formatTime(startSec) + ')...',
                            detail: 'Res: ' + targetW + 'x' + targetH + ' | Dur: ' + clipDuration.toFixed(1) + 's | Bitrate: ' + Math.round(videoBitrate / 1000) + ' kbps',
                            timeRemaining: 'Calculando...'
                        });
                    }

                    await new Promise((res) => {
                        const onSeeked = () => {
                            offVideo.removeEventListener('seeked', onSeeked);
                            res();
                        };
                        offVideo.addEventListener('seeked', onSeeked);
                        offVideo.currentTime = startSec;
                    });

                    recorder.start(200);

                    offVideo.play().then(() => {
                        function renderLoop() {
                            if (cancelRequested) {
                                offVideo.pause();
                                try { recorder.stop(); } catch(e) {}
                                return;
                            }

                            if (offVideo.ended || offVideo.currentTime >= endSec) {
                                if (onProgress) {
                                    onProgress({
                                        pct: 100,
                                        step: 'Empaquetando video final (< ' + (targetKB < 1000 ? (targetKB + ' KB') : ((targetKB / 1024).toFixed(1) + ' MB')) + ')...',
                                        detail: 'Finalizando codificación...',
                                        timeRemaining: 'Listo'
                                    });
                                }
                                setTimeout(() => {
                                    try { recorder.stop(); } catch(e) {}
                                }, 250);
                                return;
                            }

                            ctx.drawImage(offVideo, 0, 0, targetW, targetH);

                            const currentOffset = Math.max(0, offVideo.currentTime - startSec);
                            const pct = Math.min(99, Math.round((currentOffset / clipDuration) * 100));

                            const elapsed = (Date.now() - startTime) / 1000;
                            const remaining = Math.max(0, Math.round(((elapsed / (pct || 1)) * (100 - pct))));

                            if (onProgress) {
                                onProgress({
                                    pct,
                                    step: isTrimmed
                                        ? ('Codificando fragmento (' + formatTime(startSec) + ' a ' + formatTime(endSec) + ')...')
                                        : 'Codificando fotogramas...',
                                    detail: 'Res: ' + targetW + 'x' + targetH + ' | Bitrate: ' + Math.round(videoBitrate / 1000) + ' kbps',
                                    timeRemaining: '~' + remaining + 's'
                                });
                            }

                            animId = requestAnimationFrame(renderLoop);
                        }

                        animId = requestAnimationFrame(renderLoop);
                    }).catch(err => {
                        reject(err);
                    });
                });
            }

            // Compresión de Video Individual (o el video seleccionado)
            async function compressVideoEngine() {
                saveActiveVideoSettings();
                const activeItem = batchVideoFiles[activeBatchVideoIndex] || {
                    file: currentVideoFile,
                    url: videoOriginalElement ? videoOriginalElement.src : '',
                    name: currentVideoFile ? currentVideoFile.name : 'video',
                    duration: videoOriginalElement ? videoOriginalElement.duration : 10,
                    width: videoOriginalElement ? videoOriginalElement.videoWidth : 1280,
                    height: videoOriginalElement ? videoOriginalElement.videoHeight : 720,
                    trimStart: Math.max(0, parseFloat(inputTrimStart.value) || 0),
                    trimEnd: parseFloat(inputTrimEnd.value) || (videoOriginalElement ? videoOriginalElement.duration : 10),
                    limitKB: currentMaxLimitKB || 950,
                    targetRes: selTargetRes ? selTargetRes.value : 'auto',
                    keepAudio: chkKeepAudio ? chkKeepAudio.checked : true
                };

                if (!activeItem.file || isCompressing) return;
                isCompressing = true;
                cancelRequested = false;

                compressIdleBox.style.display = 'none';
                compressResultBox.style.display = 'none';
                compressProgressBox.style.display = 'flex';
                compressStatusBadge.style.display = 'none';
                btnStartCompress.disabled = true;

                if (batchVideoFiles[activeBatchVideoIndex]) {
                    batchVideoFiles[activeBatchVideoIndex].status = 'compressing';
                    renderBatchVideoThumbnails();
                }

                try {
                    const result = await compressSingleVideoTask(activeItem, (prog) => {
                        compressProgressBar.style.width = prog.pct + '%';
                        compressPercentText.textContent = prog.pct + '%';
                        compressStepText.textContent = prog.step;
                        compressDetailText.textContent = prog.detail;
                        compressTimeText.textContent = 'Tiempo restante: ' + prog.timeRemaining;
                    });

                    currentCompressedBlob = result.blob;
                    if (batchVideoFiles[activeBatchVideoIndex]) {
                        batchVideoFiles[activeBatchVideoIndex].status = 'done';
                        batchVideoFiles[activeBatchVideoIndex].resultBlob = result.blob;
                        batchVideoFiles[activeBatchVideoIndex].resultSize = result.size;
                        batchVideoFiles[activeBatchVideoIndex].isMp4 = result.isMp4;
                        batchVideoFiles[activeBatchVideoIndex].downloadFileName = result.downloadFileName;
                        renderBatchVideoThumbnails();
                    }

                    displayCompressionResult(result.blob, result.isMp4, result.trimInfo);
                } catch (err) {
                    if (err.message !== 'Compresión cancelada') {
                        alert('Error al comprimir el video: ' + err.message);
                    }
                    if (batchVideoFiles[activeBatchVideoIndex]) {
                        batchVideoFiles[activeBatchVideoIndex].status = 'error';
                        renderBatchVideoThumbnails();
                    }
                    compressProgressBox.style.display = 'none';
                    compressIdleBox.style.display = 'flex';
                } finally {
                    isCompressing = false;
                    btnStartCompress.disabled = false;
                }
            }

            // Compresión de TODO el lote de videos en secuencia
            async function compressBatchAllVideos() {
                if (!batchVideoFiles || batchVideoFiles.length === 0 || isBatchCompressing) return;
                saveActiveVideoSettings();

                isBatchCompressing = true;
                cancelRequested = false;
                btnCompressBatchAll.disabled = true;
                btnStartCompress.disabled = true;

                compressIdleBox.style.display = 'none';
                compressResultBox.style.display = 'none';
                compressProgressBox.style.display = 'flex';
                compressStatusBadge.style.display = 'none';

                showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#0068AD"><path d="m22 8-6 4 6 4V8Z"/><rect width="14" height="12" x="2" y="6" rx="2" ry="2"/></svg>', 'Iniciando compresión de lote (' + batchVideoFiles.length + ' videos)...');

                let completedCount = 0;

                for (let i = 0; i < batchVideoFiles.length; i++) {
                    if (cancelRequested) break;
                    const item = batchVideoFiles[i];
                    item.status = 'compressing';
                    activeBatchVideoIndex = i;
                    renderBatchVideoThumbnails();

                    compressStepText.textContent = 'Comprimiendo video ' + (i + 1) + ' de ' + batchVideoFiles.length + ': ' + item.name;

                    try {
                        const result = await compressSingleVideoTask(item, (prog) => {
                            const globalPct = Math.round(((i / batchVideoFiles.length) * 100) + (prog.pct / batchVideoFiles.length));
                            compressProgressBar.style.width = globalPct + '%';
                            compressPercentText.textContent = globalPct + '% (Video ' + (i + 1) + '/' + batchVideoFiles.length + ': ' + prog.pct + '%)';
                            compressDetailText.textContent = item.name + ' • ' + prog.detail;
                            compressTimeText.textContent = 'Tiempo restante del video: ' + prog.timeRemaining;
                        });

                        item.status = 'done';
                        item.resultBlob = result.blob;
                        item.resultSize = result.size;
                        item.isMp4 = result.isMp4;
                        item.downloadFileName = result.downloadFileName;
                        completedCount++;
                        renderBatchVideoThumbnails();
                    } catch (err) {
                        if (cancelRequested) break;
                        item.status = 'error';
                        renderBatchVideoThumbnails();
                    }
                }

                isBatchCompressing = false;
                btnCompressBatchAll.disabled = false;
                btnStartCompress.disabled = false;

                if (cancelRequested) {
                    showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#f59e0b"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/></svg>', 'Compresión de lote detenida');
                    compressProgressBox.style.display = 'none';
                    compressIdleBox.style.display = 'flex';
                    return;
                }

                loadVideoIntoUI(0);
                showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#42783C"><polyline points="20 6 9 17 4 12"/></svg>', '¡Lote completado! ' + completedCount + ' de ' + batchVideoFiles.length + ' videos comprimidos.');
            }

            // Descarga de todo el lote de videos con intervalo de 350ms
            function downloadAllBatchVideos() {
                const doneItems = batchVideoFiles.filter(v => v.status === 'done' && v.resultBlob);
                if (doneItems.length === 0) {
                    showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#f59e0b"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/></svg>', 'No hay videos comprimidos listos para descargar');
                    return;
                }

                showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#42783C"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>', 'Descargando ' + doneItems.length + ' videos en lote...');

                doneItems.forEach((item, idx) => {
                    setTimeout(() => {
                        const url = URL.createObjectURL(item.resultBlob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = item.downloadFileName || ('video_' + (idx + 1) + '_menor1MB.' + (item.isMp4 ? 'mp4' : 'webm'));
                        document.body.appendChild(a);
                        a.click();
                        document.body.removeChild(a);
                        setTimeout(() => URL.revokeObjectURL(url), 5000);
                    }, idx * 350);
                });
            }

            if (btnCompressBatchAll) {
                btnCompressBatchAll.addEventListener('click', compressBatchAllVideos);
            }

            if (btnDownloadBatchAllVideos) {
                btnDownloadBatchAllVideos.addEventListener('click', downloadAllBatchVideos);
            }

            function displayCompressionResult(blob, isMp4, trimInfo = null) {
                const origBytes = (currentVideoFile && currentVideoFile.size) ? currentVideoFile.size : blob.size;
                const finalBytes = blob.size;

                const origText = formatBytes(origBytes);
                const finalKB = (finalBytes / 1024).toFixed(0) + ' KB';
                const finalMB = (finalBytes / (1024 * 1024)).toFixed(2) + ' MB';
                const finalDisplay = finalBytes < 1048576 ? (finalKB + ' (< 1 MB)') : finalMB;

                compOriginalSize.textContent = origText;
                compFinalSize.textContent = finalDisplay;

                const savingsPct = Math.max(0, Math.round(((origBytes - finalBytes) / origBytes) * 100));
                compSavings.textContent = '-' + savingsPct + '%';

                const compUrl = URL.createObjectURL(blob);
                videoCompressedElement.src = compUrl;

                const ext = isMp4 ? 'mp4' : 'webm';
                const baseName = ((currentVideoFile && currentVideoFile.name) || 'video').replace(/\.[^/.]+$/, '');
                const downloadFileName = (trimInfo && trimInfo.isTrimmed)
                    ? (baseName + '_recorte_' + Math.round(trimInfo.start) + 's-' + Math.round(trimInfo.end) + 's_menor1MB.' + ext)
                    : (baseName + '_menor1MB.' + ext);

                btnDownloadCompressedLabel.textContent = 'Descargar Video (' + (finalBytes < 1048576 ? finalKB : finalMB) + ')';
                btnDownloadCompressed.onclick = () => {
                    const a = document.createElement('a');
                    a.href = compUrl;
                    a.download = downloadFileName;
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#42783C"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>', 'Descargando ' + downloadFileName);
                };

                compressProgressBox.style.display = 'none';
                compressResultBox.style.display = 'flex';
                compressStatusBadge.style.display = 'inline-flex';

                if (finalBytes < 1048576) {
                    showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#42783C"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>', '¡Video listo! Pesa ' + finalKB + ' (Menor a 1 MB)');
                } else {
                    showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#42783C"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>', 'Video comprimido a ' + finalMB);
                }
            }

            btnStartCompress.addEventListener('click', compressVideoEngine);

            // ==============================================================
            // 9. HERRAMIENTA 5: REDIMENSIONADOR Y ENCUADRE DE FOTOS PRO
            // ==============================================================

            let currentImg = null;
            let currentImgFile = null;
            let targetW = 1914;
            let targetH = 1350;
            let isLockRatio = false;
            let lockedRatio = 1914 / 1350;

            let cropPosX = 50; // 0% a 100%, 50% = Centro
            let cropPosY = 50; // 0% a 100%, 50% = Centro
            let cropZoom = 1.0; // 1.0 a 3.0
            let cropRotation = 0; // 0, 90, 180, 270
            let cropFlipH = false;
            let cropFlipV = false;

            let cropFitMode = 'cover'; // 'cover' o 'contain'
            let cropBgColor = '#000000';

            let cropBrightness = 0; // -50 a 50
            let cropContrast = 0;   // -50 a 50
            let cropSaturation = 100; // 0 a 200

            let exportFormat = 'image/webp';
            let exportQuality = 0.90;

            const imgFileInput = document.getElementById('imgFileInput');
            const imgDropZone = document.getElementById('imgDropZone');
            const btnSelectImg = document.getElementById('btnSelectImg');
            const btnLoadExampleImg = document.getElementById('btnLoadExampleImg');
            const imgMetaCard = document.getElementById('imgMetaCard');
            const imgFileName = document.getElementById('imgFileName');
            const imgFileSub = document.getElementById('imgFileSub');
            const btnRemoveImg = document.getElementById('btnRemoveImg');
            const cropSourceStatus = document.getElementById('cropSourceStatus');

            // Presets y dimensiones de píxeles
            const dimPresetsRow = document.getElementById('dimPresetsRow');
            const inputTargetW = document.getElementById('inputTargetW');
            const inputTargetH = document.getElementById('inputTargetH');
            const btnLockRatio = document.getElementById('btnLockRatio');
            const iconLockRatio = document.getElementById('iconLockRatio');
            const btnSwapDim = document.getElementById('btnSwapDim');

            // Modos de ajuste
            const btnModeCover = document.getElementById('btnModeCover');
            const btnModeContain = document.getElementById('btnModeContain');
            const rowContainBg = document.getElementById('rowContainBg');
            const selContainBg = document.getElementById('selContainBg');

            // Posicionamiento X e Y
            const btnAlignTop = document.getElementById('btnAlignTop');
            const btnAlignCenterY = document.getElementById('btnAlignCenterY');
            const btnAlignBottom = document.getElementById('btnAlignBottom');
            const cropRangeY = document.getElementById('cropRangeY');
            const cropPosYVal = document.getElementById('cropPosYVal');

            const btnAlignLeft = document.getElementById('btnAlignLeft');
            const btnAlignCenterX = document.getElementById('btnAlignCenterX');
            const btnAlignRight = document.getElementById('btnAlignRight');
            const cropRangeX = document.getElementById('cropRangeX');
            const cropPosXVal = document.getElementById('cropPosXVal');

            const cropRangeZoom = document.getElementById('cropRangeZoom');
            const cropZoomVal = document.getElementById('cropZoomVal');

            const btnRotateLeft = document.getElementById('btnRotateLeft');
            const btnRotateRight = document.getElementById('btnRotateRight');
            const btnFlipH = document.getElementById('btnFlipH');
            const btnFlipV = document.getElementById('btnFlipV');
            const chkShowGuides = document.getElementById('chkShowGuides');
            const cropGuides = document.getElementById('cropGuides');

            // Filtros tácticos
            const rangeBrightness = document.getElementById('rangeBrightness');
            const rangeContrast = document.getElementById('rangeContrast');
            const rangeSaturation = document.getElementById('rangeSaturation');
            const valBrightness = document.getElementById('valBrightness');
            const valContrast = document.getElementById('valContrast');
            const valSaturation = document.getElementById('valSaturation');
            const btnResetFilters = document.getElementById('btnResetFilters');

            // Formato y calidad
            const btnFmtWebp = document.getElementById('btnFmtWebp');
            const btnFmtJpg = document.getElementById('btnFmtJpg');
            const btnFmtPng = document.getElementById('btnFmtPng');
            const selExportQuality = document.getElementById('selExportQuality');
            const rowQualitySelector = document.getElementById('rowQualitySelector');

            // Lienzo y vistas previas
            const cropCanvasContainer = document.getElementById('cropCanvasContainer');
            const cropCanvas = document.getElementById('cropCanvas');
            const cropCtx = cropCanvas.getContext('2d');
            const badgeCanvasDim = document.getElementById('badgeCanvasDim');
            const cropDragHint = document.getElementById('cropDragHint');
            const cropResultBadge = document.getElementById('cropResultBadge');
            const tagLiveDim = document.getElementById('tagLiveDim');
            const tagLiveFormat = document.getElementById('tagLiveFormat');
            const cropEstimatedSize = document.getElementById('cropEstimatedSize');

            const btnDownloadCropped = document.getElementById('btnDownloadCropped');
            const btnDownloadCroppedLabel = document.getElementById('btnDownloadCroppedLabel');
            const btnCopyCropped = document.getElementById('btnCopyCropped');

            function getFormatShortName(mime) {
                if (mime === 'image/png') return 'PNG';
                if (mime === 'image/jpeg') return 'JPG';
                return 'WEBP';
            }

            function updatePosDisplay() {
                const rx = Math.round(cropPosX);
                const ry = Math.round(cropPosY);

                cropPosXVal.textContent = rx === 50 ? '50% (Centro)' : `${rx}%`;
                cropPosYVal.textContent = ry === 50 ? '50% (Centro)' : (ry === 0 ? '0% (Arriba)' : (ry === 100 ? '100% (Abajo)' : `${ry}%`));

                btnAlignLeft.classList.toggle('is-active', rx === 0);
                btnAlignCenterX.classList.toggle('is-active', rx === 50);
                btnAlignRight.classList.toggle('is-active', rx === 100);

                btnAlignTop.classList.toggle('is-active', ry === 0);
                btnAlignCenterY.classList.toggle('is-active', ry === 50);
                btnAlignBottom.classList.toggle('is-active', ry === 100);
            }

            function setDimensions(w, h, presetId = null) {
                targetW = Math.max(50, Math.min(8000, Math.round(w)));
                targetH = Math.max(50, Math.min(8000, Math.round(h)));

                inputTargetW.value = targetW;
                inputTargetH.value = targetH;
                lockedRatio = targetW / targetH;

                // Actualizar chips de preset
                if (dimPresetsRow) {
                    dimPresetsRow.querySelectorAll('.btn-dim-preset').forEach(btn => {
                        const bw = btn.dataset.w;
                        const bh = btn.dataset.h;
                        const match = (bw === String(targetW) && bh === String(targetH));
                        btn.classList.toggle('is-active', match || (presetId && btn.id === presetId));
                    });
                }

                renderCropCanvas();
            }

            function renderCropCanvas() {
                targetW = parseInt(inputTargetW.value, 10) || 1914;
                targetH = parseInt(inputTargetH.value, 10) || 1350;

                cropCanvas.width = targetW;
                cropCanvas.height = targetH;

                // Sincronizar aspecto visual del contenedor
                cropCanvasContainer.style.aspectRatio = `${targetW} / ${targetH}`;
                badgeCanvasDim.textContent = `${targetW} × ${targetH} px`;
                tagLiveDim.textContent = `${targetW} × ${targetH} px`;

                const fmtShort = getFormatShortName(exportFormat);
                tagLiveFormat.textContent = fmtShort;
                tagLiveFormat.style.background = exportFormat === 'image/webp' ? 'var(--red-soft)' : (exportFormat === 'image/jpeg' ? 'var(--azul-soft)' : 'var(--mist)');
                tagLiveFormat.style.color = exportFormat === 'image/webp' ? 'var(--red)' : (exportFormat === 'image/jpeg' ? 'var(--azul)' : 'var(--text)');
                tagLiveFormat.style.borderColor = 'transparent';

                if (!currentImg) {
                    // Estado inicial o sin foto
                    cropCtx.fillStyle = '#161616';
                    cropCtx.fillRect(0, 0, targetW, targetH);

                    // Rejilla técnica sutil
                    cropCtx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
                    cropCtx.lineWidth = 1;
                    const stepGrid = Math.max(32, Math.round(targetW / 24));
                    for (let x = 0; x < targetW; x += stepGrid) {
                        cropCtx.beginPath(); cropCtx.moveTo(x, 0); cropCtx.lineTo(x, targetH); cropCtx.stroke();
                    }
                    for (let y = 0; y < targetH; y += stepGrid) {
                        cropCtx.beginPath(); cropCtx.moveTo(0, y); cropCtx.lineTo(targetW, y); cropCtx.stroke();
                    }

                    // Mensaje central informativo
                    cropCtx.fillStyle = '#ffffff';
                    cropCtx.font = `bold ${Math.max(18, Math.round(targetW / 45))}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
                    cropCtx.textAlign = 'center';
                    cropCtx.textBaseline = 'middle';
                    cropCtx.fillText('Arrastra o sube una fotografía para comenzar', targetW / 2, targetH / 2 - 20);

                    cropCtx.fillStyle = '#888888';
                    cropCtx.font = `${Math.max(13, Math.round(targetW / 65))}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
                    cropCtx.fillText(`Resolución activa: ${targetW} × ${targetH} px | Formato: ${fmtShort}`, targetW / 2, targetH / 2 + 25);

                    btnDownloadCropped.disabled = true;
                    btnCopyCropped.disabled = true;
                    cropResultBadge.textContent = `${targetW} × ${targetH} px`;
                    cropResultBadge.style.color = 'var(--muted)';
                    cropEstimatedSize.textContent = 'Estimado: --';
                    cropDragHint.style.display = 'none';
                    btnDownloadCroppedLabel.textContent = `Descargar Foto ${fmtShort} (${targetW} × ${targetH} px)`;
                    return;
                }

                btnDownloadCropped.disabled = false;
                btnCopyCropped.disabled = false;
                cropResultBadge.textContent = `${targetW} × ${targetH} px`;
                cropResultBadge.style.color = 'var(--ee-verde)';
                cropDragHint.style.display = 'block';
                btnDownloadCroppedLabel.textContent = `Descargar Foto ${fmtShort} (${targetW} × ${targetH} px)`;

                cropCtx.save();

                // Aplicar fondo
                if (cropFitMode === 'contain' && cropBgColor !== 'transparent') {
                    cropCtx.fillStyle = cropBgColor;
                    cropCtx.fillRect(0, 0, targetW, targetH);
                } else if (cropFitMode === 'contain' && cropBgColor === 'transparent') {
                    cropCtx.clearRect(0, 0, targetW, targetH);
                } else {
                    cropCtx.fillStyle = '#000000';
                    cropCtx.fillRect(0, 0, targetW, targetH);
                }

                // Aplicar filtros tácticos de imagen
                const bVal = 100 + cropBrightness;
                const cVal = 100 + cropContrast;
                const sVal = cropSaturation;
                cropCtx.filter = `brightness(${bVal}%) contrast(${cVal}%) saturate(${sVal}%)`;

                // Dimensiones efectivas según rotación
                const isRotated90 = (cropRotation === 90 || cropRotation === 270);
                const effW = isRotated90 ? currentImg.height : currentImg.width;
                const effH = isRotated90 ? currentImg.width : currentImg.height;
                const canvasRatio = targetW / targetH;
                const imgRatio = effW / effH;

                let baseW, baseH;
                if (cropFitMode === 'cover') {
                    if (imgRatio > canvasRatio) {
                        baseH = targetH;
                        baseW = targetH * imgRatio;
                    } else {
                        baseW = targetW;
                        baseH = targetW / imgRatio;
                    }
                } else {
                    // Contain
                    if (imgRatio > canvasRatio) {
                        baseW = targetW;
                        baseH = targetW / imgRatio;
                    } else {
                        baseH = targetH;
                        baseW = targetH * imgRatio;
                    }
                }

                // Aplicar Zoom
                const drawW = baseW * cropZoom;
                const drawH = baseH * cropZoom;

                // Desbordes disponibles para mover
                const overflowX = Math.max(0, drawW - targetW);
                const overflowY = Math.max(0, drawH - targetH);

                let offsetX, offsetY;
                if (cropFitMode === 'cover') {
                    offsetX = overflowX > 0 ? -(overflowX * (cropPosX / 100)) : (targetW - drawW) / 2;
                    offsetY = overflowY > 0 ? -(overflowY * (cropPosY / 100)) : (targetH - drawH) / 2;
                } else {
                    // En Contain podemos mover dentro del margen o cuando hay zoom
                    offsetX = ((targetW - drawW) / 2) - (overflowX * ((cropPosX - 50) / 100));
                    offsetY = ((targetH - drawH) / 2) - (overflowY * ((cropPosY - 50) / 100));
                }

                const drawCenterX = offsetX + (drawW / 2);
                const drawCenterY = offsetY + (drawH / 2);

                cropCtx.translate(drawCenterX, drawCenterY);
                if (cropRotation !== 0) {
                    cropCtx.rotate((cropRotation * Math.PI) / 180);
                }
                if (cropFlipH) {
                    cropCtx.scale(-1, 1);
                }
                if (cropFlipV) {
                    cropCtx.scale(1, -1);
                }

                const renderW = isRotated90 ? drawH : drawW;
                const renderH = isRotated90 ? drawW : drawH;

                cropCtx.drawImage(currentImg, -renderW / 2, -renderH / 2, renderW, renderH);
                cropCtx.restore();

                if (chkWatermarkBanner && chkWatermarkBanner.checked) {
                    drawMilitaryWatermarkBanner(cropCtx, targetW, targetH);
                }

                // Actualizar estimado de peso
                const qual = parseFloat(selExportQuality.value) || 0.90;
                cropCanvas.toBlob((blob) => {
                    if (blob) {
                        cropEstimatedSize.textContent = `Estimado: ~${formatBytes(blob.size)}`;
                    }
                }, exportFormat, qual);
            }

            
            // Cintilla institucional al pie de la foto: franja gris 430 C + barra roja 186 C
            // con franjas diagonales, nombre de la institución y el sitio web oficial.
            function drawMilitaryWatermarkBanner(ctx, w, h) {
                const bh = Math.max(18, Math.round(h * 0.036));
                const grayH = Math.max(2, Math.round(bh * 0.16));
                const y = h - bh;
                const stripesW = Math.round(Math.min(w * 0.1, bh * 5));

                ctx.save();
                ctx.filter = 'none';
                ctx.fillStyle = '#84898F';
                ctx.fillRect(0, y - grayH, w, grayH);
                ctx.fillStyle = '#CF0A2C';
                ctx.fillRect(0, y, w, bh);

                ctx.save();
                ctx.beginPath();
                ctx.rect(0, y, stripesW, bh);
                ctx.clip();
                ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
                const step = bh * 0.85;
                const band = bh * 0.38;
                for (let x = -bh; x < stripesW + bh; x += step) {
                    ctx.beginPath();
                    ctx.moveTo(x, y + bh);
                    ctx.lineTo(x + band, y + bh);
                    ctx.lineTo(x + band + bh * 0.55, y);
                    ctx.lineTo(x + bh * 0.55, y);
                    ctx.closePath();
                    ctx.fill();
                }
                ctx.restore();

                ctx.fillStyle = '#ffffff';
                ctx.textBaseline = 'middle';
                const fontSize = Math.round(bh * 0.52);
                const leftInput = document.getElementById('inputBannerLeft');
                const rightInput = document.getElementById('inputBannerRight');
                const leftLabel = (leftInput && leftInput.value.trim()) ? leftInput.value.trim() : 'EJÉRCITO ECUATORIANO';
                const rightLabel = (rightInput && rightInput.value.trim()) ? rightInput.value.trim() : 'www.ejercitoecuatoriano.mil.ec';
                ctx.font = '800 ' + fontSize + 'px Outfit, Arial, sans-serif';
                ctx.textAlign = 'left';
                ctx.fillText(leftLabel, stripesW + bh * 0.5, y + bh / 2 + 1);
                ctx.font = '600 ' + fontSize + 'px Outfit, Arial, sans-serif';
                ctx.textAlign = 'right';
                ctx.fillText(rightLabel, w - bh * 0.6, y + bh / 2 + 1);
                ctx.restore();
            }

            // --- MANEJO DE LOTE MULTI-FOTO & CONTROL DE PESO ESTRICTO ---
            let batchCropFiles = [];
            let activeBatchIndex = 0;
            const batchThumbnailsBar = document.getElementById('batchThumbnailsBar');
            const batchThumbnailsList = document.getElementById('batchThumbnailsList');
            const lblBatchCount = document.getElementById('lblBatchCount');
            const btnDownloadBatchAll = document.getElementById('btnDownloadBatchAll');
            const selTargetFileSize = document.getElementById('selTargetFileSize');

            // Función para obtener blob optimizado respetando peso objetivo (< 150 KB, etc.)
            async function getStrictOptimizedBlob(canvas, format, initialQuality, targetKB) {
                if (targetKB === 'auto' || isNaN(targetKB) || targetKB <= 0 || format === 'image/png') {
                    return new Promise(resolve => canvas.toBlob(resolve, format, initialQuality));
                }

                const maxBytes = targetKB * 1024;
                let low = 0.35;
                let high = initialQuality;
                let bestBlob = null;

                for (let i = 0; i < 4; i++) {
                    const mid = (low + high) / 2;
                    const blob = await new Promise(resolve => canvas.toBlob(resolve, format, mid));
                    if (!blob) break;

                    if (blob.size <= maxBytes) {
                        bestBlob = blob;
                        low = mid;
                    } else {
                        high = mid;
                    }
                }

                if (!bestBlob) {
                    bestBlob = await new Promise(resolve => canvas.toBlob(resolve, format, low));
                }
                return bestBlob;
            }

            function renderBatchThumbnails() {
                if (!batchThumbnailsBar || !batchThumbnailsList) return;
                if (!batchCropFiles || batchCropFiles.length <= 1) {
                    batchThumbnailsBar.style.display = 'none';
                    if (btnDownloadBatchAll) btnDownloadBatchAll.style.display = 'none';
                    return;
                }

                batchThumbnailsBar.style.display = 'block';
                if (btnDownloadBatchAll) {
                    btnDownloadBatchAll.style.display = 'inline-flex';
                    const spanLabel = btnDownloadBatchAll.querySelector('span');
                    if (spanLabel) spanLabel.textContent = `Descargar Lote (${batchCropFiles.length} fotos)`;
                }
                if (lblBatchCount) lblBatchCount.textContent = `${batchCropFiles.length} fotos en lote`;

                batchThumbnailsList.innerHTML = '';
                batchCropFiles.forEach((item, idx) => {
                    const div = document.createElement('div');
                    div.className = `batch-thumb-item ${idx === activeBatchIndex ? 'is-active' : ''}`;
                    div.title = `Foto ${idx + 1} (${idx + 1}.webp) - Clic para encuadrar en el lienzo`;
                    div.innerHTML = `
                        <img src="${item.url}" alt="Foto ${idx + 1}">
                        <span class="batch-thumb-badge">${idx + 1}.webp</span>
                    `;
                    div.addEventListener('click', () => {
                        activeBatchIndex = idx;
                        activateImageInEditor(item.file, item.img);
                        renderBatchThumbnails();
                        showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#0068AD"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>', `Editando Foto #${idx + 1} (${idx + 1}.webp)`);
                    });
                    batchThumbnailsList.appendChild(div);
                });
            }

            // Descarga en lote de todas las fotos (1.webp, 2.webp...)
            if (btnDownloadBatchAll) {
                btnDownloadBatchAll.addEventListener('click', async () => {
                    if (!batchCropFiles || batchCropFiles.length === 0) return;
                    const targetW = parseInt(inputTargetW.value) || 1914;
                    const targetH = parseInt(inputTargetH.value) || 1350;
                    const targetKB = selTargetFileSize ? selTargetFileSize.value : 'auto';
                    const qual = parseFloat(selExportQuality.value) || 0.90;
                    const fmt = exportFormat;
                    const fmtExt = getFormatShortName(fmt).toLowerCase();

                    showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#0068AD"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>', `Generando lote de ${batchCropFiles.length} fotos a ${targetW} × ${targetH} px...`);

                    for (let i = 0; i < batchCropFiles.length; i++) {
                        const item = batchCropFiles[i];
                        const off = document.createElement('canvas');
                        off.width = targetW;
                        off.height = targetH;
                        const ctx = off.getContext('2d');

                        ctx.fillStyle = '#111827';
                        ctx.fillRect(0, 0, targetW, targetH);

                        const scale = Math.max(targetW / item.img.width, targetH / item.img.height);
                        const dw = item.img.width * scale;
                        const dh = item.img.height * scale;
                        const dx = (targetW - dw) / 2;
                        const dy = (targetH - dh) / 2;

                        ctx.drawImage(item.img, dx, dy, dw, dh);

                        if (chkWatermarkBanner && chkWatermarkBanner.checked) {
                            drawMilitaryWatermarkBanner(ctx, targetW, targetH);
                        }

                        const targetKBNum = targetKB === 'auto' ? 'auto' : parseFloat(targetKB);
                        const blob = await getStrictOptimizedBlob(off, fmt, qual, targetKBNum);

                        if (blob) {
                            const fileName = `${i + 1}.${fmtExt}`;
                            const a = document.createElement('a');
                            a.href = URL.createObjectURL(blob);
                            a.download = fileName;
                            document.body.appendChild(a);
                            a.click();
                            document.body.removeChild(a);
                        }

                        await new Promise(r => setTimeout(r, 260));
                    }

                    showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#42783C"><polyline points="20 6 9 17 4 12"/></svg>', `¡Lote de ${batchCropFiles.length} fotos descargado con éxito (1.${fmtExt}, 2.${fmtExt}...)!`);
                });
            }

            function handleImageSelection(inputArg) {
                const fileList = inputArg instanceof FileList || Array.isArray(inputArg) ? Array.from(inputArg) : (inputArg ? [inputArg] : []);
                const validFiles = fileList.filter(f => f && f.type && f.type.startsWith('image/'));

                if (validFiles.length === 0) {
                    showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#f59e0b"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>', 'Por favor selecciona imágenes válidas (JPG, PNG, WEBP)');
                    return;
                }

                if (validFiles.length > 1) {
                    batchCropFiles = [];
                    activeBatchIndex = 0;
                    let loadedCount = 0;

                    showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#0068AD"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>', `Cargando lote de ${validFiles.length} fotos...`);

                    validFiles.forEach((file, idx) => {
                        const reader = new FileReader();
                        reader.onload = (e) => {
                            const img = new Image();
                            img.onload = () => {
                                batchCropFiles[idx] = { file, img, url: e.target.result };
                                loadedCount++;
                                if (loadedCount === validFiles.length) {
                                    batchCropFiles = batchCropFiles.filter(Boolean);
                                    renderBatchThumbnails();
                                    activateImageInEditor(batchCropFiles[0].file, batchCropFiles[0].img);
                                    showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#42783C"><polyline points="20 6 9 17 4 12"/></svg>', `¡Lote de ${batchCropFiles.length} fotos cargado! Puedes encuadrar cada una o descargar todo.`);
                                }
                            };
                            img.src = e.target.result;
                        };
                        reader.readAsDataURL(file);
                    });
                } else {
                    batchCropFiles = [];
                    renderBatchThumbnails();
                    const file = validFiles[0];
                    const reader = new FileReader();
                    reader.onload = (e) => {
                        const img = new Image();
                        img.onload = () => {
                            activateImageInEditor(file, img);
                            showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#0068AD"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>', `Foto cargada: ${file.name}`);
                        };
                        img.src = e.target.result;
                    };
                    reader.readAsDataURL(file);
                }
            }

            function activateImageInEditor(file, img) {
                currentImg = img;
                currentImgFile = file;
                imgFileName.textContent = file.name;
                imgFileSub.textContent = `${img.width} × ${img.height} px • ${formatBytes(file.size)}`;
                cropSourceStatus.textContent = `Foto: ${img.width}×${img.height} px`;

                imgDropZone.style.display = 'none';
                imgMetaCard.style.display = 'flex';

                cropPosX = 50;
                cropPosY = 50;
                cropZoom = 1.0;
                cropRotation = 0;
                cropFlipH = false;
                cropFlipV = false;
                cropRangeX.value = 50;
                cropRangeY.value = 50;
                cropRangeZoom.value = 100;
                cropZoomVal.textContent = '100%';
                updatePosDisplay();

                renderCropCanvas();
            }

            // Presets de resolución
            if (dimPresetsRow) {
                dimPresetsRow.addEventListener('click', (e) => {
                    const btn = e.target.closest('.btn-dim-preset');
                    if (!btn) return;
                    const w = btn.dataset.w;
                    const h = btn.dataset.h;

                    if (w === 'original' && currentImg) {
                        setDimensions(currentImg.width, currentImg.height, 'presetOrig');
                        showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#0068AD"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>', `Resolución original: ${currentImg.width} × ${currentImg.height} px`);
                    } else if (w !== 'original') {
                        setDimensions(parseInt(w, 10), parseInt(h, 10), btn.id);
                        showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#0068AD"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>', `Resolución cambiada a ${w} × ${h} px`);
                    }
                });
            }

            // Inputs manuales de dimensiones
            inputTargetW.addEventListener('input', () => {
                const w = parseInt(inputTargetW.value, 10) || 1914;
                if (isLockRatio && lockedRatio > 0) {
                    inputTargetH.value = Math.round(w / lockedRatio);
                }
                renderCropCanvas();
            });

            inputTargetH.addEventListener('input', () => {
                const h = parseInt(inputTargetH.value, 10) || 1350;
                if (isLockRatio && lockedRatio > 0) {
                    inputTargetW.value = Math.round(h * lockedRatio);
                }
                renderCropCanvas();
            });

            btnLockRatio.addEventListener('click', () => {
                isLockRatio = !isLockRatio;
                btnLockRatio.classList.toggle('is-locked', isLockRatio);
                if (isLockRatio) {
                    const w = parseInt(inputTargetW.value, 10) || 1914;
                    const h = parseInt(inputTargetH.value, 10) || 1350;
                    lockedRatio = w / h;
                    iconLockRatio.textContent = 'Proporcional (Bloqueado)';
                    showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#42783C"><polyline points="20 6 9 17 4 12"/></svg>', 'Proporción de aspecto bloqueada');
                } else {
                    iconLockRatio.textContent = 'Libre (Desbloqueado)';
                    showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#0068AD"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>', 'Proporción libre');
                }
            });

            btnSwapDim.addEventListener('click', () => {
                const w = inputTargetW.value;
                const h = inputTargetH.value;
                inputTargetW.value = h;
                inputTargetH.value = w;
                if (isLockRatio) lockedRatio = parseFloat(h) / parseFloat(w);
                renderCropCanvas();
                showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#0068AD"><path d="m16 3 4 4-4 4"/><path d="M20 7H4"/><path d="m8 21-4-4 4-4"/><path d="M4 17h16"/></svg>', `Orientación invertida: ${inputTargetW.value} × ${inputTargetH.value} px`);
            });

            // Escalar resolución (0.5x, 1x, 1.5x, 2x)
            document.querySelectorAll('[data-scale-dim]').forEach(btn => {
                btn.addEventListener('click', () => {
                    const factor = parseFloat(btn.dataset.scaleDim);
                    const curW = parseInt(inputTargetW.value, 10) || 1914;
                    const curH = parseInt(inputTargetH.value, 10) || 1350;
                    document.querySelectorAll('[data-scale-dim]').forEach(b => b.classList.remove('is-active'));
                    btn.classList.add('is-active');

                    // Base de 1914 x 1350
                    const newW = Math.round(1914 * factor);
                    const newH = Math.round(1350 * factor);
                    setDimensions(newW, newH);
                    showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#0068AD"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>', `Escalado a ${factor}x: ${newW} × ${newH} px`);
                });
            });

            // Modos Cover vs Contain
            btnModeCover.addEventListener('click', () => {
                cropFitMode = 'cover';
                btnModeCover.classList.add('is-active');
                btnModeContain.classList.remove('is-active');
                rowContainBg.style.display = 'none';
                renderCropCanvas();
            });

            btnModeContain.addEventListener('click', () => {
                cropFitMode = 'contain';
                btnModeContain.classList.add('is-active');
                btnModeCover.classList.remove('is-active');
                rowContainBg.style.display = 'flex';
                renderCropCanvas();
            });

            selContainBg.addEventListener('change', () => {
                cropBgColor = selContainBg.value;
                renderCropCanvas();
            });

            // Posición Vertical (Y)
            btnAlignTop.addEventListener('click', () => {
                cropPosY = 0;
                cropRangeY.value = 0;
                updatePosDisplay();
                renderCropCanvas();
            });

            btnAlignCenterY.addEventListener('click', () => {
                cropPosY = 50;
                cropRangeY.value = 50;
                updatePosDisplay();
                renderCropCanvas();
            });

            btnAlignBottom.addEventListener('click', () => {
                cropPosY = 100;
                cropRangeY.value = 100;
                updatePosDisplay();
                renderCropCanvas();
            });

            cropRangeY.addEventListener('input', () => {
                cropPosY = parseFloat(cropRangeY.value);
                updatePosDisplay();
                renderCropCanvas();
            });

            // Posición Horizontal (X)
            btnAlignLeft.addEventListener('click', () => {
                cropPosX = 0;
                cropRangeX.value = 0;
                updatePosDisplay();
                renderCropCanvas();
            });

            btnAlignCenterX.addEventListener('click', () => {
                cropPosX = 50;
                cropRangeX.value = 50;
                updatePosDisplay();
                renderCropCanvas();
            });

            btnAlignRight.addEventListener('click', () => {
                cropPosX = 100;
                cropRangeX.value = 100;
                updatePosDisplay();
                renderCropCanvas();
            });

            cropRangeX.addEventListener('input', () => {
                cropPosX = parseFloat(cropRangeX.value);
                updatePosDisplay();
                renderCropCanvas();
            });

            // Zoom
            cropRangeZoom.addEventListener('input', () => {
                cropZoom = parseFloat(cropRangeZoom.value) / 100;
                cropZoomVal.textContent = `${cropRangeZoom.value}%`;
                renderCropCanvas();
            });

            // Rotación y espejo
            btnRotateLeft.addEventListener('click', () => {
                cropRotation = (cropRotation + 270) % 360;
                renderCropCanvas();
                showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#0068AD"><path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/></svg>', `Rotación: ${cropRotation}°`);
            });

            btnRotateRight.addEventListener('click', () => {
                cropRotation = (cropRotation + 90) % 360;
                renderCropCanvas();
                showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#0068AD"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/></svg>', `Rotación: ${cropRotation}°`);
            });

            btnFlipH.addEventListener('click', () => {
                cropFlipH = !cropFlipH;
                renderCropCanvas();
                showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#0068AD"><path d="m16 3 4 4-4 4"/><path d="M20 7H4"/><path d="m8 21-4-4 4-4"/><path d="M4 17h16"/></svg>', cropFlipH ? 'Espejo H activado' : 'Espejo H desactivado');
            });

            btnFlipV.addEventListener('click', () => {
                cropFlipV = !cropFlipV;
                renderCropCanvas();
                showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#0068AD"><path d="m3 8 4-4 4 4"/><path d="M7 4v16"/><path d="m21 16-4 4-4-4"/><path d="M17 20V4"/></svg>', cropFlipV ? 'Espejo V activado' : 'Espejo V desactivado');
            });

            chkShowGuides.addEventListener('change', () => {
                cropGuides.style.display = chkShowGuides.checked ? 'grid' : 'none';
            });

            // Filtros de imagen
            rangeBrightness.addEventListener('input', () => {
                cropBrightness = parseInt(rangeBrightness.value, 10);
                valBrightness.textContent = `${cropBrightness > 0 ? '+' : ''}${cropBrightness}%`;
                renderCropCanvas();
            });

            rangeContrast.addEventListener('input', () => {
                cropContrast = parseInt(rangeContrast.value, 10);
                valContrast.textContent = `${cropContrast > 0 ? '+' : ''}${cropContrast}%`;
                renderCropCanvas();
            });

            rangeSaturation.addEventListener('input', () => {
                cropSaturation = parseInt(rangeSaturation.value, 10);
                valSaturation.textContent = `${cropSaturation}%`;
                renderCropCanvas();
            });

            btnResetFilters.addEventListener('click', () => {
                cropBrightness = 0;
                cropContrast = 0;
                cropSaturation = 100;
                rangeBrightness.value = 0;
                rangeContrast.value = 0;
                rangeSaturation.value = 100;
                valBrightness.textContent = '0%';
                valContrast.textContent = '0%';
                valSaturation.textContent = '100%';
                renderCropCanvas();
                showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#0068AD"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>', 'Filtros restablecidos');
            });

            // Chips de Formato (WEBP, JPG, PNG)
            function selectFormat(fmt) {
                exportFormat = fmt;
                btnFmtWebp.classList.toggle('is-active', fmt === 'image/webp');
                btnFmtJpg.classList.toggle('is-active', fmt === 'image/jpeg');
                btnFmtPng.classList.toggle('is-active', fmt === 'image/png');
                rowQualitySelector.style.display = fmt === 'image/png' ? 'none' : 'flex';
                renderCropCanvas();
                showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#42783C"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>', `Formato de exportación: ${getFormatShortName(fmt)}`);
            }

            btnFmtWebp.addEventListener('click', () => selectFormat('image/webp'));
            btnFmtJpg.addEventListener('click', () => selectFormat('image/jpeg'));
            btnFmtPng.addEventListener('click', () => selectFormat('image/png'));
            selExportQuality.addEventListener('change', renderCropCanvas);

            // Carga de archivo
            if (btnLoadExampleImg) {
                btnLoadExampleImg.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const img = new Image();
                    img.onload = () => {
                        currentImg = img;
                        currentImgFile = { name: 'noticia_operacion_militar_1914x1350.webp', size: 135168 };
                        imgFileName.textContent = 'noticia_operacion_militar_1914x1350.webp';
                        imgFileSub.textContent = `${img.width} × ${img.height} px • 132 KB`;
                        cropSourceStatus.textContent = `Foto: ${img.width}×${img.height} px`;
                        imgDropZone.style.display = 'none';
                        imgMetaCard.style.display = 'flex';

                        // Fijar 1914 x 1350
                        setDimensions(1914, 1350, 'preset1914');
                        selectFormat('image/webp');
                        selExportQuality.value = '0.90';

                        cropPosX = 50;
                        cropPosY = 50;
                        cropZoom = 1.0;
                        cropRotation = 0;
                        cropFlipH = false;
                        cropFlipV = false;
                        cropRangeX.value = 50;
                        cropRangeY.value = 50;
                        cropRangeZoom.value = 100;
                        cropZoomVal.textContent = '100%';
                        updatePosDisplay();

                        renderCropCanvas();
                        showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#42783C"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>', 'Foto de muestra (1914 × 1350 WEBP) cargada con éxito');
                    };
                    img.src = 'ejemplo_referencia_1024x722.webp';
                });
            }

            btnSelectImg.addEventListener('click', (e) => {
                e.stopPropagation();
                imgFileInput.click();
            });

            imgDropZone.addEventListener('click', () => imgFileInput.click());

            imgFileInput.addEventListener('change', (e) => {
                if (e.target.files && e.target.files[0]) {
                    handleImageSelection(e.target.files);
                }
            });

            imgDropZone.addEventListener('dragover', (e) => {
                e.preventDefault();
                imgDropZone.classList.add('dragover');
            });

            imgDropZone.addEventListener('dragleave', () => {
                imgDropZone.classList.remove('dragover');
            });

            imgDropZone.addEventListener('drop', (e) => {
                e.preventDefault();
                imgDropZone.classList.remove('dragover');
                if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                    handleImageSelection(e.dataTransfer.files);
                }
            });

            btnRemoveImg.addEventListener('click', () => {
                currentImg = null;
                currentImgFile = null;
                batchCropFiles = [];
                activeBatchIndex = 0;
                renderBatchThumbnails();
                imgFileInput.value = '';
                imgDropZone.style.display = 'flex';
                imgMetaCard.style.display = 'none';
                cropSourceStatus.textContent = 'JPG, PNG, WEBP, AVIF';
                renderCropCanvas();
            });

            // Arrastre interactivo bidireccional (X e Y) con mouse o pantalla táctil
            let isDraggingCrop = false;
            let dragStartX = 0;
            let dragStartY = 0;
            let dragStartPosX = 50;
            let dragStartPosY = 50;

            cropCanvasContainer.addEventListener('pointerdown', (e) => {
                if (!currentImg) return;
                isDraggingCrop = true;
                dragStartX = e.clientX;
                dragStartY = e.clientY;
                dragStartPosX = cropPosX;
                dragStartPosY = cropPosY;
                cropCanvasContainer.setPointerCapture(e.pointerId);
                cropDragHint.style.opacity = '0.3';
            });

            cropCanvasContainer.addEventListener('pointermove', (e) => {
                if (!isDraggingCrop || !currentImg) return;
                const dx = e.clientX - dragStartX;
                const dy = e.clientY - dragStartY;
                const cW = cropCanvasContainer.clientWidth || 1;
                const cH = cropCanvasContainer.clientHeight || 1;

                const deltaXPct = -(dx / cW) * 75;
                const deltaYPct = -(dy / cH) * 75;

                cropPosX = Math.max(0, Math.min(100, dragStartPosX + deltaXPct));
                cropPosY = Math.max(0, Math.min(100, dragStartPosY + deltaYPct));

                cropRangeX.value = Math.round(cropPosX);
                cropRangeY.value = Math.round(cropPosY);
                updatePosDisplay();
                renderCropCanvas();
            });

            const stopDrag = () => {
                if (isDraggingCrop) {
                    isDraggingCrop = false;
                    cropDragHint.style.opacity = '1';
                }
            };

            cropCanvasContainer.addEventListener('pointerup', stopDrag);
            cropCanvasContainer.addEventListener('pointercancel', stopDrag);

            // Descarga de la imagen final
            btnDownloadCropped.addEventListener('click', () => {
                if (!currentImg) {
                    showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#f59e0b"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>', 'Carga una fotografía primero');
                    return;
                }

                const qual = parseFloat(selExportQuality.value) || 0.90;
                const ext = exportFormat === 'image/png' ? 'png' : (exportFormat === 'image/webp' ? 'webp' : 'jpg');
                const baseName = (currentImgFile ? currentImgFile.name : 'foto').replace(/\.[^/.]+$/, '');
                const downloadName = `${baseName}_${targetW}x${targetH}.${ext}`;

                cropCanvas.toBlob((blob) => {
                    if (!blob) return;
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = downloadName;
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    URL.revokeObjectURL(url);
                    showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#42783C"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>', `Descargando ${downloadName} (${formatBytes(blob.size)})`);
                }, exportFormat, qual);
            });

            // Copiar imagen al portapapeles
            btnCopyCropped.addEventListener('click', () => {
                if (!currentImg) {
                    showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#f59e0b"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>', 'Carga una fotografía primero');
                    return;
                }

                cropCanvas.toBlob(async (blob) => {
                    if (!blob) return;
                    try {
                        if (navigator.clipboard && window.ClipboardItem) {
                            await navigator.clipboard.write([
                                new ClipboardItem({ 'image/png': blob })
                            ]);
                            showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#42783C"><polyline points="20 6 9 17 4 12"/></svg>', `¡Imagen (${targetW} × ${targetH} px) copiada al portapapeles!`);
                        } else {
                            showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#f59e0b"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>', 'Tu navegador no soporta copiar imágenes directamente');
                        }
                    } catch (err) {
                        showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#f59e0b"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>', 'No se pudo copiar la imagen al portapapeles');
                    }
                }, 'image/png');
            });

            // ==============================================================
            // 10. ATAJOS DE TECLADO
            // ==============================================================

            document.addEventListener('keydown', (e) => {
                // Tecla Escape para cerrar drawer o modales
                if (e.key === 'Escape') {
                    if (shortcutsModal && shortcutsModal.classList.contains('is-open')) {
                        closeShortcutsModal();
                        return;
                    }
                    if (drawerOverlay && drawerOverlay.classList.contains('is-open')) {
                        closeDrawer();
                        return;
                    }
                }

                // Alt + M para alternar menú de hamburguesa
                if (e.altKey && (e.key.toLowerCase() === 'm' || e.code === 'KeyM')) {
                    e.preventDefault();
                    toggleDrawer();
                    return;
                }

                if (e.ctrlKey && e.shiftKey && e.key === '1') {
                    e.preventDefault();
                    switchTool('joomla');
                } else if (e.ctrlKey && e.shiftKey && e.key === '2') {
                    e.preventDefault();
                    switchTool('html');
                } else if (e.ctrlKey && e.shiftKey && e.key === '3') {
                    e.preventDefault();
                    switchTool('bold');
                } else if (e.ctrlKey && e.shiftKey && e.key === '4') {
                    e.preventDefault();
                    switchTool('video');
                } else if (e.ctrlKey && e.shiftKey && e.key === '5') {
                    e.preventDefault();
                    switchTool('image');
                } else if (e.ctrlKey && e.shiftKey && e.key === '6') {
                    e.preventDefault();
                    switchTool('media');
                } else if (e.ctrlKey && e.shiftKey && e.key === '7') {
                    e.preventDefault();
                    switchTool('pdfclean');
                } else if (e.ctrlKey && e.shiftKey && e.key === '8') {
                    e.preventDefault();
                    switchTool('mapstudio');
                } else if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'f') {
                    e.preventDefault();
                    toggleMode(true);
                } else if (e.ctrlKey && e.key.toLowerCase() === 's' && !cardJoomla.classList.contains('is-hidden')) {
                    e.preventDefault();
                    btnJmDownload.click();
                } else if (e.ctrlKey && e.key === 'Enter') {
                    if (!cardJoomla.classList.contains('is-hidden') && !btnJmCopy.disabled) {
                        e.preventDefault();
                        btnJmCopy.click();
                    } else if (!cardHtmlNews.classList.contains('is-hidden') && !htmlCopyBtn.disabled) {
                        e.preventDefault();
                        htmlCopyBtn.click();
                    } else if (!cardBoldItalic.classList.contains('is-hidden') && !copyBtn.disabled) {
                        e.preventDefault();
                        copyBtn.click();
                    } else if (!cardImageCrop.classList.contains('is-hidden') && !btnDownloadCropped.disabled) {
                        e.preventDefault();
                        btnDownloadCropped.click();
                    }
                }
            });

            // ==============================================================
            // 11. INICIALIZACIÓN
            // ==============================================================

            
            // ==============================================================
            // BÚSQUEDA EN DRAWER
            // ==============================================================

            const drawerSearchInput = document.getElementById('drawerSearchInput');
            if (drawerSearchInput) {
                drawerSearchInput.addEventListener('input', (e) => {
                    const q = e.target.value.toLowerCase().trim();
                    const items = document.querySelectorAll('.drawer-nav-item');
                    items.forEach(item => {
                        const text = item.textContent.toLowerCase();
                        if (!q || text.includes(q)) {
                            item.style.display = 'flex';
                        } else {
                            item.style.display = 'none';
                        }
                    });
                });
            }

            // --- REGISTRO DE SERVICE WORKER, ACTUALIZACIÓN EN VIVO & INSTALACIÓN PWA ---
            let deferredInstallPrompt = null;
            const btnInstallPWA = document.getElementById('btnInstallPWA');

            if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
                window.addEventListener('load', () => {
                    navigator.serviceWorker.register('./sw.js').then((reg) => {
                        console.log('OPSIC Service Worker registrado.');
                        function notifyNewVersion(worker) {
                            document.dispatchEvent(new CustomEvent('opsic:sw-update', { detail: { worker } }));
                        }
                        if (reg.waiting) notifyNewVersion(reg.waiting);
                        reg.addEventListener('updatefound', () => {
                            const newWorker = reg.installing;
                            if (!newWorker) return;
                            newWorker.addEventListener('statechange', () => {
                                if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                                    notifyNewVersion(newWorker);
                                }
                            });
                        });
                    }).catch(err => {
                        console.log('Nota SW:', err.message);
                    });
                });
            }

            window.addEventListener('beforeinstallprompt', (e) => {
                e.preventDefault();
                deferredInstallPrompt = e;
                if (btnInstallPWA) {
                    btnInstallPWA.style.display = 'inline-flex';
                }
            });

            if (btnInstallPWA) {
                btnInstallPWA.addEventListener('click', async () => {
                    if (!deferredInstallPrompt) {
                        showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#0068AD"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>', 'Usa el menú del navegador: Instalar aplicación');
                        return;
                    }
                    deferredInstallPrompt.prompt();
                    const { outcome } = await deferredInstallPrompt.userChoice;
                    if (outcome === 'accepted') {
                        showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#42783C"><polyline points="20 6 9 17 4 12"/></svg>', '¡Aplicación OPSIC instalada!');
                        btnInstallPWA.style.display = 'none';
                    }
                    deferredInstallPrompt = null;
                });
            }

            // ==============================================================
// 10. HERRAMIENTA 6: DESCARGADOR UNIVERSAL DE VIDEO & AUDIO
// ==============================================================

const inputMediaUrl = document.getElementById('inputMediaUrl');
const btnClearMediaUrl = document.getElementById('btnClearMediaUrl');
const btnPasteMediaUrl = document.getElementById('btnPasteMediaUrl');
const badgeDetectedPlatform = document.getElementById('badgeDetectedPlatform');
const lblDetectedPlatform = document.getElementById('lblDetectedPlatform');
const sampleUrlBtns = document.querySelectorAll('.btn-sample-url');

const selMediaMode = document.getElementById('selMediaMode');
const selMediaQuality = document.getElementById('selMediaQuality');
const selAudioBitrate = document.getElementById('selAudioBitrate');
const selExtractionEngine = document.getElementById('selExtractionEngine');
const btnFetchMedia = document.getElementById('btnFetchMedia');
const btnFetchMediaLabel = document.getElementById('btnFetchMediaLabel');

const mediaIdleBox = document.getElementById('mediaIdleBox');
const mediaProgressBox = document.getElementById('mediaProgressBox');
const mediaProgressStep = document.getElementById('mediaProgressStep');
const mediaProgressDetail = document.getElementById('mediaProgressDetail');
const mediaProgressBar = document.getElementById('mediaProgressBar');
const btnCancelMediaFetch = document.getElementById('btnCancelMediaFetch');

const mediaResultBox = document.getElementById('mediaResultBox');
const mediaVideoPlayer = document.getElementById('mediaVideoPlayer');
const mediaAudioPlayer = document.getElementById('mediaAudioPlayer');
const mediaResultTitle = document.getElementById('mediaResultTitle');
const mediaResultBadgePlatform = document.getElementById('mediaResultBadgePlatform');
const mediaResultBadgeQuality = document.getElementById('mediaResultBadgeQuality');
const mediaResultSize = document.getElementById('mediaResultSize');
const btnDownloadMediaDirect = document.getElementById('btnDownloadMediaDirect');
const btnDownloadMediaDirectLabel = document.getElementById('btnDownloadMediaDirectLabel');
const btnCopyMediaLink = document.getElementById('btnCopyMediaLink');
const btnSendToCompressor = document.getElementById('btnSendToCompressor');
const btnCaptureCoverFromMedia = document.getElementById('btnCaptureCoverFromMedia');
const btnDownloadAnotherMedia = document.getElementById('btnDownloadAnotherMedia');

const bridgeCobalt = document.getElementById('bridgeCobalt');
const bridgeSnapSave = document.getElementById('bridgeSnapSave');
const bridgeSaveFrom = document.getElementById('bridgeSaveFrom');
const bridge9x = document.getElementById('bridge9x');

let currentExtractedMedia = null;
let mediaFetchCancelled = false;

// Detector inteligente de plataforma en vivo
function detectMediaPlatform(rawUrl) {
    const url = (rawUrl || '').trim();
    if (!url) {
        return {
            name: 'Sin enlace',
            type: 'none',
            badgeClass: '',
            icon: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>'
        };
    }

    const lower = url.toLowerCase();
    if (lower.includes('youtube.com') || lower.includes('youtu.be')) {
        return {
            name: 'YouTube / Shorts',
            type: 'youtube',
            badgeClass: 'is-yt',
            icon: '<polygon points="5 3 19 12 5 21 5 3"/>'
        };
    }

    if (lower.includes('facebook.com') || lower.includes('fb.watch')) {
        return {
            name: 'Facebook Video / Watch / Reels',
            type: 'facebook',
            badgeClass: 'is-fb',
            icon: '<path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/>'
        };
    }

    if (lower.includes('twitter.com') || lower.includes('x.com')) {
        return {
            name: 'X (Twitter) Video',
            type: 'twitter',
            badgeClass: 'is-x',
            icon: '<path d="M4 4l11.733 16h4.267l-11.733 -16z"/><path d="M4 20l6.768 -6.768m2.46 -2.46l6.772 -6.772"/>'
        };
    }

    if (lower.includes('tiktok.com')) {
        return {
            name: 'TikTok Video HD',
            type: 'tiktok',
            badgeClass: 'is-tiktok',
            icon: '<path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5"/>'
        };
    }

    if (lower.includes('instagram.com')) {
        return {
            name: 'Instagram Reel / Video',
            type: 'instagram',
            badgeClass: 'is-insta',
            icon: '<rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/>'
        };
    }

    const isDirectExt = ['.mp4', '.webm', '.mkv', '.mov', '.avi', '.mp3', '.m4a', '.wav'].some(ext => lower.includes(ext)) || lower.includes('/images/') || lower.includes('/media/') || lower.includes('/video/');
    if (isDirectExt) {
        return {
            name: 'Archivo Directo / Portal Web de Noticias',
            type: 'direct',
            badgeClass: 'is-direct',
            icon: '<circle cx="12" cy="12" r="10"/><path d="m10 15 5-3-5-3v6Z"/>'
        };
    }

    return {
        name: 'Enlace Web Genérico',
        type: 'web',
        badgeClass: 'is-direct',
        icon: '<circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>'
    };
}

function updateMediaPlatformUI() {
    const val = (inputMediaUrl ? inputMediaUrl.value : '').trim();
    const detected = detectMediaPlatform(val);

    if (badgeDetectedPlatform && lblDetectedPlatform) {
        badgeDetectedPlatform.className = 'media-platform-badge ' + (detected.badgeClass || '');
        badgeDetectedPlatform.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">' + detected.icon + '</svg><span id="lblDetectedPlatform">' + (val ? ('Detectado: ' + detected.name) : 'Pega un enlace para detectar la plataforma') + '</span>';
    }

    if (val) {
        const enc = encodeURIComponent(val);
        if (bridgeCobalt) bridgeCobalt.href = 'https://cobalt.tools#' + enc;
        if (bridgeSnapSave) bridgeSnapSave.href = 'https://snapsave.app/?url=' + enc;
        if (bridgeSaveFrom) bridgeSaveFrom.href = 'https://en.savefrom.net/1-youtube-video-downloader-4.html?url=' + enc;
        if (bridge9x) bridge9x.href = 'https://9xbuddy.com/process?url=' + enc;
    } else {
        if (bridgeCobalt) bridgeCobalt.href = 'https://cobalt.tools';
        if (bridgeSnapSave) bridgeSnapSave.href = 'https://snapsave.app';
        if (bridgeSaveFrom) bridgeSaveFrom.href = 'https://en.savefrom.net';
        if (bridge9x) bridge9x.href = 'https://9xbuddy.com';
    }
}

if (inputMediaUrl) {
    inputMediaUrl.addEventListener('input', updateMediaPlatformUI);
    inputMediaUrl.addEventListener('paste', () => setTimeout(updateMediaPlatformUI, 50));
}

if (btnClearMediaUrl) {
    btnClearMediaUrl.addEventListener('click', () => {
        inputMediaUrl.value = '';
        updateMediaPlatformUI();
        inputMediaUrl.focus();
    });
}

if (btnPasteMediaUrl) {
    btnPasteMediaUrl.addEventListener('click', async () => {
        try {
            const clipText = await navigator.clipboard.readText();
            if (clipText) {
                inputMediaUrl.value = clipText.trim();
                updateMediaPlatformUI();
                showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#42783C"><polyline points="20 6 9 17 4 12"/></svg>', 'Enlace pegado desde el portapapeles');
            }
        } catch (e) {
            inputMediaUrl.focus();
            showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#f59e0b"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/></svg>', 'Presiona Ctrl+V para pegar el enlace');
        }
    });
}

if (sampleUrlBtns) {
    sampleUrlBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const sample = btn.getAttribute('data-sample');
            if (sample && inputMediaUrl) {
                inputMediaUrl.value = sample;
                updateMediaPlatformUI();
                showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#0068AD"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>', 'Ejemplo cargado: presiona Analizar y Descargar');
            }
        });
    });
}

if (btnCancelMediaFetch) {
    btnCancelMediaFetch.addEventListener('click', () => {
        mediaFetchCancelled = true;
        if (mediaProgressBox) mediaProgressBox.style.display = 'none';
        if (mediaIdleBox) mediaIdleBox.style.display = 'flex';
        showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#f59e0b"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/></svg>', 'Extracción cancelada');
    });
}

if (btnDownloadAnotherMedia) {
    btnDownloadAnotherMedia.addEventListener('click', () => {
        if (mediaResultBox) mediaResultBox.style.display = 'none';
        if (mediaIdleBox) mediaIdleBox.style.display = 'flex';
        if (mediaVideoPlayer) {
            mediaVideoPlayer.pause();
            mediaVideoPlayer.src = '';
        }
        if (mediaAudioPlayer) {
            mediaAudioPlayer.pause();
            mediaAudioPlayer.src = '';
        }
        if (inputMediaUrl) {
            inputMediaUrl.value = '';
            updateMediaPlatformUI();
            inputMediaUrl.focus();
        }
    });
}

// Motor de extracción y descarga
async function executeMediaExtraction() {
    const rawUrl = (inputMediaUrl ? inputMediaUrl.value : '').trim();
    if (!rawUrl) {
        showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#f59e0b"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/></svg>', 'Por favor ingresa o pega el enlace del video');
        if (inputMediaUrl) inputMediaUrl.focus();
        return;
    }

    mediaFetchCancelled = false;
    if (mediaIdleBox) mediaIdleBox.style.display = 'none';
    if (mediaResultBox) mediaResultBox.style.display = 'none';
    if (mediaProgressBox) mediaProgressBox.style.display = 'flex';

    if (mediaProgressBar) mediaProgressBar.style.width = '20%';
    if (mediaProgressStep) mediaProgressStep.textContent = 'Analizando enlace y plataforma...';
    if (mediaProgressDetail) mediaProgressDetail.textContent = rawUrl;

    const detected = detectMediaPlatform(rawUrl);
    const reqMode = selMediaMode ? selMediaMode.value : 'auto';
    const reqQuality = selMediaQuality ? selMediaQuality.value : '720';
    const reqAudio = selAudioBitrate ? selAudioBitrate.value : 'mp3';

    // Caso 1: Archivo directo de video o audio
    const lower = rawUrl.toLowerCase();
    const isDirectExt = ['.mp4', '.webm', '.mkv', '.mov', '.avi', '.mp3', '.m4a', '.wav'].some(ext => lower.includes(ext));
    if (detected.type === 'direct' || isDirectExt) {
        if (mediaProgressBar) mediaProgressBar.style.width = '70%';
        if (mediaProgressStep) mediaProgressStep.textContent = 'Verificando flujo directo del servidor...';

        setTimeout(() => {
            if (mediaFetchCancelled) return;
            displayMediaResult({
                url: rawUrl,
                title: rawUrl.split('/').pop().split('?')[0] || 'video_institucional.mp4',
                platform: 'Portal Web / Directo',
                quality: 'Directo HD',
                format: reqMode === 'audio' ? 'MP3' : 'MP4',
                isAudio: reqMode === 'audio' || ['.mp3', '.m4a', '.wav'].some(ext => lower.includes(ext))
            });
        }, 600);
        return;
    }

    // Caso 1.5: Resolver vía Cloudflare Pages Function (/api/resolve) si está disponible para portales web
    const reqEngine = selExtractionEngine ? selExtractionEngine.value : 'auto';
    if (reqEngine !== 'assisted' && location.protocol.startsWith('http') && detected.type === 'web') {
        try {
            if (mediaProgressBar) mediaProgressBar.style.width = '40%';
            if (mediaProgressStep) mediaProgressStep.textContent = 'Extrayendo video del portal web (Cloudflare Edge)...';
            const ctrl = new AbortController();
            const tId = setTimeout(() => ctrl.abort(), 4500);
            const apiRes = await fetch('/api/resolve', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ url: rawUrl }),
                signal: ctrl.signal
            });
            clearTimeout(tId);
            if (apiRes.ok) {
                const apiData = await apiRes.json();
                if (apiData && apiData.ok && apiData.url) {
                    if (mediaProgressBar) mediaProgressBar.style.width = '100%';
                    displayMediaResult({
                        url: apiData.url,
                        title: apiData.filename || apiData.title || 'video_portal.mp4',
                        platform: 'Portal Web (Resuelto)',
                        quality: 'Directo HD',
                        format: apiData.isAudio ? 'MP3' : 'MP4',
                        isAudio: !!apiData.isAudio
                    });
                    return;
                }
            }
        } catch (_) {}
    }

    // Caso 2: Redes Sociales — consulta rápida en paralelo (máx. 3s) en lugar de esperar 28s en serie
    if (mediaProgressBar) mediaProgressBar.style.width = '55%';
    if (mediaProgressStep) mediaProgressStep.textContent = 'Consultando servidores en paralelo (máx. 3s)...';
    if (mediaProgressDetail) mediaProgressDetail.textContent = 'Procesando ' + detected.name + ' (' + reqQuality + 'p)...';

    const COBALT_SERVERS = [
        'https://api.cobalt.tools',
        'https://cobalt-api.kwiatekm.pl',
        'https://cobalt.hyonsu.com'
    ];

    let downloadUrl = '';
    let downloadFilename = '';
    let success = false;

    if (reqEngine !== 'assisted') {
        const postPayload = {
            url: rawUrl,
            videoQuality: reqQuality === 'max' ? 'max' : reqQuality,
            audioFormat: reqAudio,
            downloadMode: reqMode
        };

        const probeServer = async (server) => {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 3000);
            try {
                const response = await fetch(server + '/', {
                    method: 'POST',
                    headers: {
                        'Accept': 'application/json',
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(postPayload),
                    signal: controller.signal
                });
                clearTimeout(timeoutId);
                if (!response.ok) throw new Error('HTTP ' + response.status);
                const data = await response.json();
                if (data && (data.url || (data.picker && data.picker.length > 0))) {
                    return {
                        url: data.url || data.picker[0].url,
                        filename: data.filename || ('video_' + detected.type + '_' + Date.now() + (reqMode === 'audio' ? '.mp3' : '.mp4'))
                    };
                }
                throw new Error('Sin URL');
            } catch (err) {
                clearTimeout(timeoutId);
                throw err;
            }
        };

        try {
            const winner = await Promise.any(COBALT_SERVERS.map(probeServer));
            if (winner && winner.url) {
                downloadUrl = winner.url;
                downloadFilename = winner.filename;
                success = true;
            }
        } catch (_) {
            success = false;
        }
    }

    if (mediaFetchCancelled) return;

    if (success && downloadUrl) {
        if (mediaProgressBar) mediaProgressBar.style.width = '100%';
        if (mediaProgressStep) mediaProgressStep.textContent = '¡Enlace de descarga obtenido con éxito!';

        displayMediaResult({
            url: downloadUrl,
            title: downloadFilename,
            platform: detected.name,
            quality: reqQuality + 'p HD',
            format: reqMode === 'audio' ? 'MP3' : 'MP4',
            isAudio: reqMode === 'audio'
        });
    } else {
        // Si las APIs públicas tienen protección temporal contra bots o rate-limit, activar pasarela asistida inmediata
        if (mediaProgressBox) mediaProgressBox.style.display = 'none';
        if (mediaIdleBox) mediaIdleBox.style.display = 'flex';

        showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#0068AD"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>', 'Usa las Pasarelas Web Asistidas abajo para descargar con 1 clic');
        
        if (mediaBridgesBox) {
            mediaBridgesBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
            mediaBridgesBox.style.borderColor = 'var(--red)';
            setTimeout(() => { if (mediaBridgesBox) mediaBridgesBox.style.borderColor = ''; }, 2000);
        }
    }
}

// Mostrar tarjeta de resultado interactiva
function displayMediaResult(item) {
    currentExtractedMedia = item;
    if (mediaProgressBox) mediaProgressBox.style.display = 'none';
    if (mediaResultBox) mediaResultBox.style.display = 'flex';

    if (mediaResultTitle) mediaResultTitle.textContent = item.title;
    if (mediaResultBadgePlatform) mediaResultBadgePlatform.textContent = item.platform;
    if (mediaResultBadgeQuality) mediaResultBadgeQuality.textContent = item.quality;
    if (mediaResultSize) mediaResultSize.textContent = 'Formato: ' + item.format + ' (Verificado)';

    if (item.isAudio) {
        if (mediaVideoPlayer) mediaVideoPlayer.style.display = 'none';
        if (mediaAudioPlayer) {
            mediaAudioPlayer.src = item.url;
            mediaAudioPlayer.style.display = 'block';
        }
        if (btnDownloadMediaDirectLabel) btnDownloadMediaDirectLabel.textContent = 'Descargar Audio MP3';
    } else {
        if (mediaAudioPlayer) mediaAudioPlayer.style.display = 'none';
        if (mediaVideoPlayer) {
            mediaVideoPlayer.src = item.url;
            mediaVideoPlayer.style.display = 'block';
        }
        if (btnDownloadMediaDirectLabel) btnDownloadMediaDirectLabel.textContent = 'Descargar Video MP4';
    }

    // Configurar botón de descarga directa
    if (btnDownloadMediaDirect) {
        btnDownloadMediaDirect.onclick = () => {
            const a = document.createElement('a');
            a.href = item.url;
            a.download = item.title;
            a.target = '_blank';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#42783C"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>', 'Iniciando descarga: ' + item.title);
        };
    }

    // Configurar copiar enlace
    if (btnCopyMediaLink) {
        btnCopyMediaLink.onclick = () => {
            navigator.clipboard.writeText(item.url).then(() => {
                showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#42783C"><polyline points="20 6 9 17 4 12"/></svg>', 'Enlace directo copiado al portapapeles');
            }).catch(() => {
                prompt('Copia el enlace de descarga:', item.url);
            });
        };
    }

    // Botón interconectado: Enviar directamente a Compresor de Video (< 1 MB)
    if (btnSendToCompressor) {
        btnSendToCompressor.onclick = async () => {
            showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#CF0A2C"><path d="m22 8-6 4 6 4V8Z"/><rect width="14" height="12" x="2" y="6" rx="2" ry="2"/></svg>', 'Transfiriendo video a Compresor...');
            try {
                const res = await fetch(item.url);
                const blob = await res.blob();
                const file = new File([blob], item.title.endsWith('.mp4') ? item.title : (item.title + '.mp4'), { type: 'video/mp4' });
                switchTool('video');
                handleVideoSelection([file]);
            } catch (err) {
                switchTool('video');
                if (videoOriginalElement) {
                    videoOriginalElement.src = item.url;
                    videoFileName.textContent = item.title;
                    videoDropZone.style.display = 'none';
                    videoMetaCard.style.display = 'flex';
                }
            }
        };
    }

    // Botón interconectado: Extraer Portada Oficial (1914 × 1350 px)
    if (btnCaptureCoverFromMedia) {
        btnCaptureCoverFromMedia.onclick = () => {
            if (!mediaVideoPlayer) return;
            const canvas = document.createElement('canvas');
            canvas.width = 1914;
            canvas.height = 1350;
            const ctx = canvas.getContext('2d');

            const vw = mediaVideoPlayer.videoWidth || 1280;
            const vh = mediaVideoPlayer.videoHeight || 720;
            const targetRatio = 1914 / 1350;
            const videoRatio = vw / vh;

            let sw, sh, sx, sy;
            if (videoRatio > targetRatio) {
                sh = vh;
                sw = vh * targetRatio;
                sx = (vw - sw) / 2;
                sy = 0;
            } else {
                sw = vw;
                sh = vw / targetRatio;
                sx = 0;
                sy = (vh - sh) / 2;
            }

            ctx.drawImage(mediaVideoPlayer, sx, sy, sw, sh, 0, 0, 1914, 1350);

            canvas.toBlob((blob) => {
                if (!blob) return;
                const coverUrl = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = coverUrl;
                a.download = 'portada_1914x1350.webp';
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                setTimeout(() => URL.revokeObjectURL(coverUrl), 5000);
                showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#42783C"><polyline points="20 6 9 17 4 12"/></svg>', '¡Portada oficial 1914×1350 px exportada!');
            }, 'image/webp', 0.92);
        };
    }

    showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#42783C"><polyline points="20 6 9 17 4 12"/></svg>', '¡Multimedia lista para descargar!');
}

if (btnFetchMedia) {
    btnFetchMedia.addEventListener('click', executeMediaExtraction);
}

if (inputMediaUrl) {
    inputMediaUrl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            executeMediaExtraction();
        }
    });
}

            // ==============================================================
// 11. HERRAMIENTA 7: LIMPIADOR DE MARCA DE AGUA PDF (VECTORIAL + HD)
// ==============================================================

const pdfCleanFileInput = document.getElementById('pdfCleanFileInput');
const pdfCleanDropZone = document.getElementById('pdfCleanDropZone');
const btnSelectPdfClean = document.getElementById('btnSelectPdfClean');
const pdfCleanMetaCard = document.getElementById('pdfCleanMetaCard');
const pdfCleanFileName = document.getElementById('pdfCleanFileName');
const pdfCleanFileInfo = document.getElementById('pdfCleanFileInfo');
const btnRemovePdfClean = document.getElementById('btnRemovePdfClean');
const pdfCleanSourceStatus = document.getElementById('pdfCleanSourceStatus');

const selPdfCleanEngine = document.getElementById('selPdfCleanEngine');
const btnModeRemoveWm = document.getElementById('btnModeRemoveWm');
const btnModeAddWm = document.getElementById('btnModeAddWm');
const panelRemoveWatermark = document.getElementById('panelRemoveWatermark');
const panelAddWatermark = document.getElementById('panelAddWatermark');
const inputWmLine1 = document.getElementById('inputWmLine1');
const inputWmLine2 = document.getElementById('inputWmLine2');
const btnWmTodayDate = document.getElementById('btnWmTodayDate');
const selWmLayout = document.getElementById('selWmLayout');
const inputWmColor = document.getElementById('inputWmColor');
const wmColorSwatches = document.querySelectorAll('.wm-color-swatch');
const rangeWmOpacity = document.getElementById('rangeWmOpacity');
const valWmOpacity = document.getElementById('valWmOpacity');
const rangeWmSize = document.getElementById('rangeWmSize');
const valWmSize = document.getElementById('valWmSize');
const rangeWmAngle = document.getElementById('rangeWmAngle');
const valWmAngle = document.getElementById('valWmAngle');
const rangeWmSpacing = document.getElementById('rangeWmSpacing');
const valWmSpacing = document.getElementById('valWmSpacing');
const chkWmCleanBefore = document.getElementById('chkWmCleanBefore');
const rowPdfCleanMode = document.getElementById('rowPdfCleanMode');
const pdfCleanVectorInfo = document.getElementById('pdfCleanVectorInfo');
const pdfCleanRasterControls = document.getElementById('pdfCleanRasterControls');
const rowPdfCleanDpi = document.getElementById('rowPdfCleanDpi');

const selPdfCleanMode = document.getElementById('selPdfCleanMode');
const rangePdfCleanSens = document.getElementById('rangePdfCleanSens');
const valPdfCleanSens = document.getElementById('valPdfCleanSens');
const chkProtectLogos = document.getElementById('chkProtectLogos');
const btnResetPdfCleanSettings = document.getElementById('btnResetPdfCleanSettings');
const selPdfCleanDpi = document.getElementById('selPdfCleanDpi');

const pdfCleanProgressWrap = document.getElementById('pdfCleanProgressWrap');
const pdfCleanProgressText = document.getElementById('pdfCleanProgressText');
const pdfCleanProgressPct = document.getElementById('pdfCleanProgressPct');
const pdfCleanProgressFill = document.getElementById('pdfCleanProgressFill');

const btnExportCleanPdf = document.getElementById('btnExportCleanPdf');
const btnExportCleanPdfLabel = document.getElementById('btnExportCleanPdfLabel');
const btnExportCleanPagePng = document.getElementById('btnExportCleanPagePng');

const pdfCleanToolbar = document.getElementById('pdfCleanToolbar');
const btnPdfPrevPage = document.getElementById('btnPdfPrevPage');
const btnPdfNextPage = document.getElementById('btnPdfNextPage');
const lblPdfPageCounter = document.getElementById('lblPdfPageCounter');
const btnViewCleaned = document.getElementById('btnViewCleaned');
const btnViewOriginal = document.getElementById('btnViewOriginal');

const pdfCleanIdleBox = document.getElementById('pdfCleanIdleBox');
const pdfCleanStage = document.getElementById('pdfCleanStage');
const pdfCleanCanvas = document.getElementById('pdfCleanCanvas');
const pdfCleanStatsBar = document.getElementById('pdfCleanStatsBar');
const lblPdfCleanedPixels = document.getElementById('lblPdfCleanedPixels');
const pdfCleanLiveStatus = document.getElementById('pdfCleanLiveStatus');

if (window.pdfjsLib && window.pdfjsLib.GlobalWorkerOptions) {
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
}

let pdfCleanFile = null;
let pdfCleanOriginalBytes = null;
let pdfCleanVectorBytes = null;
let pdfCleanVectorStats = null;
let pdfCleanOriginalDoc = null;
let pdfCleanVectorDoc = null;
let pdfCleanImageObj = null;
let pdfCleanTotalPages = 0;
let pdfCleanCurrentPage = 1;
let pdfCleanCompareMode = 'cleaned'; // 'cleaned' | 'original'
let pdfCleanIsExporting = false;
let pdfCleanActionMode = 'remove'; // 'remove' | 'add'
let pdfWatermarkBytes = null;
let pdfWatermarkDoc = null;
let wmPreviewDebounce = null;

// Lienzo oculto para modo escaneado/píxeles
const pdfCleanSourceCanvas = document.createElement('canvas');
const pdfCleanSourceCtx = pdfCleanSourceCanvas.getContext('2d', { willReadFrequently: true });

function updatePdfCleanEngineUI() {
    const isAddMode = (pdfCleanActionMode === 'add');
    if (panelRemoveWatermark) panelRemoveWatermark.style.display = isAddMode ? 'none' : 'block';
    if (panelAddWatermark) panelAddWatermark.style.display = isAddMode ? 'block' : 'none';
    if (btnModeRemoveWm) btnModeRemoveWm.classList.toggle('is-active', !isAddMode);
    if (btnModeAddWm) btnModeAddWm.classList.toggle('is-active', isAddMode);

    if (btnViewCleaned) {
        const sp = btnViewCleaned.querySelector('span');
        if (sp) sp.textContent = isAddMode ? 'Con Marca' : 'Sin Marca';
    }

    if (isAddMode) {
        if (rowPdfCleanDpi) rowPdfCleanDpi.style.display = 'none';
        if (btnExportCleanPdfLabel) {
            btnExportCleanPdfLabel.textContent = 'Descargar PDF Con Marca de Agua Vectorial';
        }
        return;
    }

    const engine = selPdfCleanEngine ? selPdfCleanEngine.value : 'vector';
    const isVector = (engine === 'vector') && !pdfCleanImageObj;
    if (pdfCleanVectorInfo) pdfCleanVectorInfo.style.display = isVector ? 'block' : 'none';
    if (rowPdfCleanMode) rowPdfCleanMode.style.display = isVector ? 'none' : 'flex';
    if (pdfCleanRasterControls) pdfCleanRasterControls.style.display = isVector ? 'none' : 'block';
    if (rowPdfCleanDpi) rowPdfCleanDpi.style.display = isVector ? 'none' : 'grid';
    if (btnExportCleanPdfLabel) {
        btnExportCleanPdfLabel.textContent = isVector
            ? 'Descargar PDF Vectorial Sin Marca (Calidad 100%)'
            : 'Descargar PDF Limpio Ultra HD';
    }
}

// ==============================================================
// MOTOR VECTORIAL QUIRÚRGICO (pdf-lib + pako) — ZERO PIXELATION
// ==============================================================

function getPdfStreamDecodedBytes(stream) {
    if (!stream) return new Uint8Array(0);
    if (typeof stream.getUnencodedContents === 'function') {
        try { return stream.getUnencodedContents(); } catch (e) {}
    }
    const raw = stream.contents || (typeof stream.getContents === 'function' ? stream.getContents() : new Uint8Array(0));
    if (!raw || raw.length === 0) return new Uint8Array(0);

    const filter = stream.dict ? stream.dict.lookup(window.PDFLib.PDFName.of('Filter')) : null;
    const filterStr = filter ? filter.toString() : '';
    if (filterStr.includes('FlateDecode') && window.pako) {
        try {
            return window.pako.inflate(raw);
        } catch (e) {
            return raw;
        }
    }
    return raw;
}

function bytesToLatin1(bytes) {
    let out = '';
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
        out += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
    }
    return out;
}

function latin1ToBytes(str) {
    const bytes = new Uint8Array(str.length);
    for (let i = 0; i < str.length; i++) {
        bytes[i] = str.charCodeAt(i) & 0xff;
    }
    return bytes;
}

// Analiza si un Image XObject (FlateDecode o JPEG) es una marca de agua roja/rosada
async function analyzeImageXObjectForWatermark(stream, drawCount) {
    const { PDFName } = window.PDFLib;
    const dict = stream.dict;
    if (!dict) return { isWatermark: false, reason: '' };

    const widthObj = dict.lookup(PDFName.of('Width'));
    const heightObj = dict.lookup(PDFName.of('Height'));
    const width = widthObj ? Number(widthObj.toString()) : 0;
    const height = heightObj ? Number(heightObj.toString()) : 0;

    // 1) Si la misma imagen se dibuja 3 o más veces en una sola página -> mosaico de marca de agua
    if (drawCount >= 3) {
        return { isWatermark: true, reason: 'tiled-image' };
    }

    const filter = dict.lookup(PDFName.of('Filter'));
    const filterStr = filter ? filter.toString() : '';
    const smask = dict.lookup(PDFName.of('SMask')) || dict.lookup(PDFName.of('Mask'));
    const colorSpace = dict.lookup(PDFName.of('ColorSpace'));
    const csStr = colorSpace ? colorSpace.toString() : '';
    const bpcObj = dict.lookup(PDFName.of('BitsPerComponent'));
    const bpc = bpcObj ? Number(bpcObj.toString()) : 8;

    // 2) Inspección directa de píxeles para imágenes JPEG (DCTDecode)
    if (filterStr.includes('DCTDecode') && stream.contents && stream.contents.length > 0) {
        try {
            const blob = new Blob([stream.contents], { type: 'image/jpeg' });
            const bmp = await createImageBitmap(blob);
            const sampleW = Math.min(200, bmp.width);
            const sampleH = Math.min(200, bmp.height);
            const c = document.createElement('canvas');
            c.width = sampleW;
            c.height = sampleH;
            const ctx = c.getContext('2d');
            ctx.drawImage(bmp, 0, 0, sampleW, sampleH);
            bmp.close();

            const px = ctx.getImageData(0, 0, sampleW, sampleH).data;
            let nonWhite = 0, pinkRed = 0, otherColors = 0, darkNeutral = 0;
            for (let i = 0; i < px.length; i += 4) {
                const r = px[i], g = px[i + 1], b = px[i + 2];
                if (r > 246 && g > 246 && b > 246) continue;
                nonWhite++;
                const minGB = g < b ? g : b;
                if (r > g + 6 && r > b + 6 && r > 155 && minGB > 95) {
                    pinkRed++;
                } else if (r < 75 && g < 75 && b < 75) {
                    darkNeutral++;
                } else if (Math.abs(r - g) > 25 || Math.abs(r - b) > 25 || Math.abs(g - b) > 25) {
                    otherColors++;
                }
            }
            if (nonWhite > 15 && (pinkRed / nonWhite) >= 0.62 && (otherColors / nonWhite) < 0.15 && (darkNeutral / nonWhite) < 0.15) {
                return { isWatermark: true, reason: 'pink-jpeg' };
            }
        } catch (e) {}
    }

    // 3) Inspección directa de píxeles para imágenes FlateDecode RGB (8-bit)
    if (filterStr.includes('FlateDecode') && bpc === 8 && (csStr.includes('DeviceRGB') || csStr.includes('ICCBased'))) {
        try {
            const decoded = getPdfStreamDecodedBytes(stream);
            if (decoded && decoded.length >= width * height * 3) {
                const totalPixels = width * height;
                const step = Math.max(1, Math.floor(totalPixels / 15000));
                let nonWhite = 0, pinkRed = 0, otherColors = 0, darkNeutral = 0;

                for (let p = 0; p < totalPixels; p += step) {
                    const idx = p * 3;
                    const r = decoded[idx], g = decoded[idx + 1], b = decoded[idx + 2];
                    if (r > 246 && g > 246 && b > 246) continue;
                    nonWhite++;
                    const minGB = g < b ? g : b;
                    if (r > g + 6 && r > b + 6 && r > 155 && minGB > 95) {
                        pinkRed++;
                    } else if (r < 75 && g < 75 && b < 75) {
                        darkNeutral++;
                    } else if (Math.abs(r - g) > 25 || Math.abs(r - b) > 25 || Math.abs(g - b) > 25) {
                        otherColors++;
                    }
                }
                if (nonWhite > 15 && (pinkRed / nonWhite) >= 0.60 && (otherColors / nonWhite) < 0.15 && (darkNeutral / nonWhite) < 0.15) {
                    return { isWatermark: true, reason: 'pink-flate-rgb' };
                }
                // Si tiene SMask (capa transparente) y es roja/rosada pura (incluso rojo oscuro con alpha baja!)
                if (smask && nonWhite > 15 && (otherColors / nonWhite) < 0.15 && (darkNeutral / nonWhite) < 0.15) {
                    let anyRed = 0;
                    for (let p = 0; p < totalPixels; p += step) {
                        const idx = p * 3;
                        const r = decoded[idx], g = decoded[idx + 1], b = decoded[idx + 2];
                        if (r > 246 && g > 246 && b > 246) continue;
                        if (r > g + 15 && r > b + 15) anyRed++;
                    }
                    if ((anyRed / nonWhite) >= 0.72 && (width >= 180 || height >= 180)) {
                        return { isWatermark: true, reason: 'red-smask-overlay' };
                    }
                }
            }
        } catch (e) {}
    }

    return { isWatermark: false, reason: '' };
}

// Reemplaza un Image XObject por un píxel 1x1 100% transparente (mantiene intacta la estructura PDF)
function makeImageXObjectTransparent(pdfDoc, imgRef) {
    const { PDFName, PDFNumber, PDFDict, PDFRawStream } = window.PDFLib;
    const ctx = pdfDoc.context;

    // SMask 1x1 con alpha = 0 (completamente invisible)
    const smaskDict = ctx.obj({
        Type: 'XObject',
        Subtype: 'Image',
        Width: 1,
        Height: 1,
        ColorSpace: 'DeviceGray',
        BitsPerComponent: 8
    });
    const smaskStream = PDFRawStream.of(smaskDict, new Uint8Array([0]));
    const smaskRef = ctx.register(smaskStream);

    const blankImgDict = ctx.obj({
        Type: 'XObject',
        Subtype: 'Image',
        Width: 1,
        Height: 1,
        ColorSpace: 'DeviceRGB',
        BitsPerComponent: 8,
        SMask: smaskRef
    });
    const blankImgStream = PDFRawStream.of(blankImgDict, new Uint8Array([255, 255, 255]));
    ctx.assign(imgRef, blankImgStream);
}

// Limpia bloques de texto (BT ... ET) rotados/rojos/translúcidos en un content stream vectorial
function stripWatermarkTextFromStream(streamText, lowOpacityGsNames, watermarkXObjNames) {
    let removedTextBlocks = 0;
    let removedDoCalls = 0;

    // 1) Eliminar llamadas /Name Do para XObjects marcados como marca de agua
    let working = streamText;
    if (watermarkXObjNames && watermarkXObjNames.size > 0) {
        watermarkXObjNames.forEach((name) => {
            const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const doRegex = new RegExp('/' + escaped + '\\s+Do\\b', 'g');
            working = working.replace(doRegex, () => {
                removedDoCalls++;
                return ' ';
            });
        });
    }

    // 2) Analizar bloques BT ... ET manteniendo estado gráfico aproximado
    const stateStack = [];
    let state = {
        r: 0, g: 0, b: 0,
        isReddish: false,
        isLightPink: false,
        isLowOpacity: false,
        isRotated: false
    };

    function updateStateFromChunk(chunk) {
        // q / Q stack
        const tokens = chunk.match(/(\/[^\s\[\]<>()\/]+|\b(?:q|Q|rg|RG|g|G|k|K|cm|gs)\b|[-+]?\d*\.?\d+)/g);
        if (!tokens) return;
        const numStack = [];
        for (let i = 0; i < tokens.length; i++) {
            const t = tokens[i];
            if (t === 'q') {
                stateStack.push({ ...state });
                numStack.length = 0;
            } else if (t === 'Q') {
                if (stateStack.length > 0) state = stateStack.pop();
                numStack.length = 0;
            } else if (t === 'rg' || t === 'RG') {
                if (numStack.length >= 3) {
                    const b = numStack[numStack.length - 1];
                    const g = numStack[numStack.length - 2];
                    const r = numStack[numStack.length - 3];
                    state.r = r; state.g = g; state.b = b;
                    state.isReddish = (r > g + 0.08 && r > b + 0.08);
                    state.isLightPink = (r > 0.65 && g > 0.42 && b > 0.42 && r > g + 0.05 && r > b + 0.05);
                }
                numStack.length = 0;
            } else if (t === 'g' || t === 'G') {
                if (numStack.length >= 1) {
                    const gray = numStack[numStack.length - 1];
                    state.r = gray; state.g = gray; state.b = gray;
                    state.isReddish = false;
                    state.isLightPink = false;
                }
                numStack.length = 0;
            } else if (t === 'k' || t === 'K') {
                if (numStack.length >= 4) {
                    const k = numStack[numStack.length - 1];
                    const y = numStack[numStack.length - 2];
                    const m = numStack[numStack.length - 3];
                    const c = numStack[numStack.length - 4];
                    const r = (1 - c) * (1 - k);
                    const g = (1 - m) * (1 - k);
                    const b = (1 - y) * (1 - k);
                    state.r = r; state.g = g; state.b = b;
                    state.isReddish = (r > g + 0.08 && r > b + 0.08);
                    state.isLightPink = (r > 0.65 && g > 0.42 && b > 0.42 && r > g + 0.05 && r > b + 0.05);
                }
                numStack.length = 0;
            } else if (t === 'cm') {
                if (numStack.length >= 6) {
                    const cMat = numStack[numStack.length - 4];
                    const bMat = numStack[numStack.length - 5];
                    if (Math.abs(bMat) > 0.05 || Math.abs(cMat) > 0.05) {
                        state.isRotated = true;
                    }
                }
                numStack.length = 0;
            } else if (t === 'gs') {
                if (i > 0 && tokens[i - 1].startsWith('/')) {
                    const gsName = tokens[i - 1].slice(1);
                    state.isLowOpacity = lowOpacityGsNames.has(gsName);
                }
                numStack.length = 0;
            } else if (!t.startsWith('/')) {
                const n = parseFloat(t);
                if (!isNaN(n)) numStack.push(n);
            }
        }
    }

    let result = '';
    let pos = 0;
    const btRegex = /\bBT\b[\s\S]*?\bET\b/g;
    let match;

    while ((match = btRegex.exec(working)) !== null) {
        const before = working.slice(pos, match.index);
        updateStateFromChunk(before);
        result += before;

        const block = match[0];
        // Verificar también color / rotación / gs dentro del propio bloque BT...ET
        let blockRotated = state.isRotated;
        let blockReddish = state.isReddish;
        let blockLightPink = state.isLightPink;
        let blockLowOpacity = state.isLowOpacity;

        const tmMatches = block.match(/([-+]?\d*\.?\d+)\s+([-+]?\d*\.?\d+)\s+([-+]?\d*\.?\d+)\s+([-+]?\d*\.?\d+)\s+([-+]?\d*\.?\d+)\s+([-+]?\d*\.?\d+)\s+Tm\b/g);
        if (tmMatches) {
            for (const tm of tmMatches) {
                const parts = tm.trim().split(/\s+/).map(parseFloat);
                if (Math.abs(parts[1]) > 0.05 || Math.abs(parts[2]) > 0.05) {
                    blockRotated = true;
                }
            }
        }

        const rgMatches = block.match(/([-+]?\d*\.?\d+)\s+([-+]?\d*\.?\d+)\s+([-+]?\d*\.?\d+)\s+r[gG]\b/g);
        if (rgMatches) {
            const lastRg = rgMatches[rgMatches.length - 1].trim().split(/\s+/).map(parseFloat);
            const r = lastRg[0], g = lastRg[1], b = lastRg[2];
            blockReddish = (r > g + 0.08 && r > b + 0.08);
            blockLightPink = (r > 0.65 && g > 0.42 && b > 0.42 && r > g + 0.05 && r > b + 0.05);
        }

        const gsMatches = block.match(/\/([^\s\[\]<>()\/]+)\s+gs\b/g);
        if (gsMatches) {
            for (const gm of gsMatches) {
                const gsName = gm.trim().split(/\s+/)[0].slice(1);
                if (lowOpacityGsNames.has(gsName)) blockLowOpacity = true;
            }
        }

        // Criterio quirúrgico: texto rotado + (rojizo o baja opacidad) O texto rosado claro
        const isWatermarkText = (blockRotated && (blockReddish || blockLowOpacity)) || blockLightPink;

        if (isWatermarkText) {
            removedTextBlocks++;
            // Reemplazar bloque BT...ET con espacio
            result += ' ';
        } else {
            result += block;
        }

        pos = match.index + block.length;
    }

    result += working.slice(pos);
    return { text: result, removedTextBlocks, removedDoCalls };
}

function getLowOpacityExtGStates(resourcesDict) {
    const lowOpacity = new Set();
    if (!resourcesDict) return lowOpacity;
    const { PDFName, PDFDict } = window.PDFLib;
    const extGState = resourcesDict.lookup(PDFName.of('ExtGState'));
    if (extGState && extGState instanceof PDFDict) {
        const entries = extGState.entries();
        for (const [key, val] of entries) {
            const gsDict = resourcesDict.context.lookup(val);
            if (gsDict && gsDict instanceof PDFDict) {
                const ca = gsDict.lookup(PDFName.of('ca'));
                const CA = gsDict.lookup(PDFName.of('CA'));
                const caVal = ca ? parseFloat(ca.toString()) : 1;
                const CAVal = CA ? parseFloat(CA.toString()) : 1;
                if (caVal < 0.72 || CAVal < 0.72) {
                    lowOpacity.add(key.decodeText ? key.decodeText() : key.toString().replace(/^\//, ''));
                }
            }
        }
    }
    return lowOpacity;
}

async function cleanPdfVectorial(arrayBuffer) {
    const { PDFDocument, PDFName, PDFDict, PDFArray, PDFRawStream } = window.PDFLib;
    const pdfDoc = await PDFDocument.load(arrayBuffer, { ignoreEncryption: true, updateMetadata: false });
    const ctx = pdfDoc.context;
    const pages = pdfDoc.getPages();

    const stats = {
        removedImages: 0,
        removedForms: 0,
        removedPatterns: 0,
        removedTextBlocks: 0,
        removedAnnots: 0,
        totalRemoved: 0
    };

    const processedImageRefs = new Map(); // refKey -> boolean (isWatermark)
    const processedFormRefs = new Set();

    async function inspectAndCleanResources(resourcesDict, combinedStreamText) {
        const watermarkXObjNames = new Set();
        if (!resourcesDict || !(resourcesDict instanceof PDFDict)) return watermarkXObjNames;

        const lowOpacityGs = getLowOpacityExtGStates(resourcesDict);

        // A) Revisar Patterns (mosaicos de marca de agua)
        const patterns = resourcesDict.lookup(PDFName.of('Pattern'));
        if (patterns && patterns instanceof PDFDict) {
            for (const [, patVal] of patterns.entries()) {
                const patRef = patVal;
                const patObj = ctx.lookup(patVal);
                if (patObj && patObj.dict) {
                    const decoded = bytesToLatin1(getPdfStreamDecodedBytes(patObj));
                    if (decoded && (/\bBT\b/.test(decoded) || /Do\b/.test(decoded))) {
                        const patClean = stripWatermarkTextFromStream(decoded, lowOpacityGs, new Set());
                        if (patClean.removedTextBlocks > 0) {
                            ctx.assign(patRef, ctx.flateStream(latin1ToBytes(patClean.text)));
                            stats.removedPatterns++;
                        }
                    }
                }
            }
        }

        // B) Revisar XObjects (Imágenes y Formularios)
        const xObjects = resourcesDict.lookup(PDFName.of('XObject'));
        if (xObjects && xObjects instanceof PDFDict) {
            for (const [keyObj, valRef] of xObjects.entries()) {
                const xName = keyObj.decodeText ? keyObj.decodeText() : keyObj.toString().replace(/^\//, '');
                const xObj = ctx.lookup(valRef);
                if (!xObj || !xObj.dict) continue;

                const subtype = xObj.dict.lookup(PDFName.of('Subtype'));
                const subtypeStr = subtype ? subtype.toString() : '';

                // Contar cuántas veces se dibuja este XObject en el stream actual
                const escapedName = xName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                const drawMatches = combinedStreamText.match(new RegExp('/' + escapedName + '\\s+Do\\b', 'g'));
                const drawCount = drawMatches ? drawMatches.length : 0;

                if (subtypeStr === '/Image') {
                    const refKey = valRef.toString();
                    let isWm = false;
                    if (processedImageRefs.has(refKey)) {
                        isWm = processedImageRefs.get(refKey);
                    } else {
                        const analysis = await analyzeImageXObjectForWatermark(xObj, drawCount);
                        isWm = analysis.isWatermark;
                        processedImageRefs.set(refKey, isWm);
                        if (isWm) {
                            makeImageXObjectTransparent(pdfDoc, valRef);
                            stats.removedImages++;
                        }
                    }
                    if (isWm) {
                        watermarkXObjNames.add(xName);
                    }
                } else if (subtypeStr === '/Form') {
                    const refKey = valRef.toString();
                    const isNamedWm = /watermark|marca|wm|stamp/i.test(xName);
                    if (isNamedWm || drawCount >= 3) {
                        if (!processedFormRefs.has(refKey)) {
                            processedFormRefs.add(refKey);
                            const emptyFormDict = xObj.dict.clone(ctx);
                            emptyFormDict.delete(PDFName.of('Filter'));
                            emptyFormDict.delete(PDFName.of('Length'));
                            ctx.assign(valRef, PDFRawStream.of(emptyFormDict, new Uint8Array(0)));
                            stats.removedForms++;
                        }
                        watermarkXObjNames.add(xName);
                    } else if (!processedFormRefs.has(refKey)) {
                        processedFormRefs.add(refKey);
                        const formBytes = getPdfStreamDecodedBytes(xObj);
                        const formText = bytesToLatin1(formBytes);
                        const formResources = xObj.dict.lookup(PDFName.of('Resources'));
                        const nestedWmNames = await inspectAndCleanResources(formResources, formText);
                        const formGs = getLowOpacityExtGStates(formResources);
                        const mergedGs = new Set([...lowOpacityGs, ...formGs]);
                        const cleanedForm = stripWatermarkTextFromStream(formText, mergedGs, nestedWmNames);
                        if (cleanedForm.removedTextBlocks > 0 || cleanedForm.removedDoCalls > 0) {
                            stats.removedTextBlocks += cleanedForm.removedTextBlocks;
                            const newDict = xObj.dict.clone(ctx);
                            newDict.delete(PDFName.of('Length'));
                            const outBytes = latin1ToBytes(cleanedForm.text);
                            if (window.pako) {
                                const deflated = window.pako.deflate(outBytes);
                                newDict.set(PDFName.of('Filter'), PDFName.of('FlateDecode'));
                                ctx.assign(valRef, PDFRawStream.of(newDict, deflated));
                            } else {
                                newDict.delete(PDFName.of('Filter'));
                                ctx.assign(valRef, PDFRawStream.of(newDict, outBytes));
                            }
                        }
                    }
                }
            }
        }

        return watermarkXObjNames;
    }

    for (let i = 0; i < pages.length; i++) {
        const page = pages[i];
        const pageDict = page.node;

        // 1) Eliminar anotaciones de marca de agua (/Watermark o /Stamp)
        const annots = pageDict.lookup(PDFName.of('Annots'));
        if (annots && annots instanceof PDFArray) {
            for (let aIdx = annots.size() - 1; aIdx >= 0; aIdx--) {
                const annotObj = annots.lookup(aIdx);
                if (annotObj && annotObj instanceof PDFDict) {
                    const sub = annotObj.lookup(PDFName.of('Subtype'));
                    const subStr = sub ? sub.toString() : '';
                    if (subStr === '/Watermark' || subStr === '/Stamp') {
                        annots.remove(aIdx);
                        stats.removedAnnots++;
                    }
                }
            }
        }

        // 2) Obtener content streams de la página
        const contentsObj = pageDict.lookup(PDFName.of('Contents'));
        const streamRefs = [];
        if (contentsObj instanceof PDFArray) {
            for (let s = 0; s < contentsObj.size(); s++) {
                streamRefs.push(contentsObj.get(s));
            }
        } else if (contentsObj) {
            const rawRef = pageDict.get(PDFName.of('Contents'));
            if (rawRef) streamRefs.push(rawRef);
        }

        // Leer texto combinado para contar apariciones de XObjects
        const decodedStreams = [];
        let combinedText = '';
        for (const sRef of streamRefs) {
            const sObj = ctx.lookup(sRef);
            const txt = sObj ? bytesToLatin1(getPdfStreamDecodedBytes(sObj)) : '';
            decodedStreams.push({ ref: sRef, obj: sObj, text: txt });
            combinedText += '\n' + txt;
        }

        // 3) Inspeccionar recursos de la página (Images, Forms, Patterns, ExtGState)
        const resources = pageDict.lookup(PDFName.of('Resources'));
        const lowOpacityGs = getLowOpacityExtGStates(resources);
        const watermarkXObjNames = await inspectAndCleanResources(resources, combinedText);

        // 4) Limpiar cada content stream manteniendo 100% del resto del contenido vectorial intacto
        for (const item of decodedStreams) {
            if (!item.text) continue;
            const cleaned = stripWatermarkTextFromStream(item.text, lowOpacityGs, watermarkXObjNames);
            if (cleaned.removedTextBlocks > 0 || cleaned.removedDoCalls > 0) {
                stats.removedTextBlocks += cleaned.removedTextBlocks;
                const outBytes = latin1ToBytes(cleaned.text);
                ctx.assign(item.ref, ctx.flateStream(outBytes));
            }
        }
    }

    stats.totalRemoved = stats.removedImages + stats.removedForms + stats.removedPatterns + stats.removedTextBlocks + stats.removedAnnots;
    const cleanedBytes = await pdfDoc.save({ useObjectStreams: false });
    return { cleanedBytes, stats };
}

// ==============================================================
// MOTOR DE PÍXELES ULTRA HD (SOLO PARA PDFs ESCANEADOS O IMÁGENES)
// ==============================================================

function cleanWatermarkImageData(imageData, mode, sensitivity, protectLogos) {
    const data = imageData.data;
    const len = data.length;
    let cleanedPixels = 0;

    const lumThreshold = 235 - sensitivity * 0.95;
    const minGBThreshold = 215 - sensitivity * 1.15;
    const minRedExcess = Math.max(3, 16 - sensitivity * 0.14);
    const lightAllThreshold = 248 - sensitivity * 0.85;
    const bwThreshold = 225 - sensitivity * 0.65;

    for (let i = 0; i < len; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];

        if (r >= 252 && g >= 252 && b >= 252) continue;

        const maxC = r > g ? (r > b ? r : b) : (g > b ? g : b);
        const minC = r < g ? (r < b ? r : b) : (g < b ? g : b);
        const chroma = maxC - minC;
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;

        if (mode === 'red-chasqui') {
            if (b > r + 12 && b > g + 8) continue;
            if (protectLogos && chroma >= 58 && minC <= 132) continue;

            const minGB = g < b ? g : b;
            const redExcess = r - (g + b) * 0.5;
            const isRedWatermark = (r > g && r > b && lum >= lumThreshold && minGB >= minGBThreshold && redExcess >= minRedExcess);
            const isPinkHalo = (lum >= 224 && r >= g && r >= b && (r - minGB) >= 3);

            if (isRedWatermark || isPinkHalo) {
                data[i] = 255; data[i + 1] = 255; data[i + 2] = 255;
                cleanedPixels++;
            }
        } else if (mode === 'all-light') {
            if (protectLogos && chroma >= 58 && minC <= 132) continue;
            if (b > r + 15 && b > g + 10 && lum < 210) continue;

            const minGB = g < b ? g : b;
            const redExcess = r - (g + b) * 0.5;
            const isRedWatermark = (r > g && r > b && lum >= lumThreshold && minGB >= minGBThreshold && redExcess >= minRedExcess);

            if (lum >= lightAllThreshold || isRedWatermark) {
                data[i] = 255; data[i + 1] = 255; data[i + 2] = 255;
                cleanedPixels++;
            }
        } else if (mode === 'bw-clean') {
            const minGB = g < b ? g : b;
            const redExcess = r - (g + b) * 0.5;
            const isRedWatermark = (r > g && r > b && lum >= (lumThreshold - 15) && minGB >= (minGBThreshold - 15) && redExcess >= minRedExcess);

            if (isRedWatermark || lum >= bwThreshold) {
                data[i] = 255; data[i + 1] = 255; data[i + 2] = 255;
                cleanedPixels++;
            } else {
                const gray = Math.max(0, Math.min(255, Math.round(lum * 0.92)));
                data[i] = gray; data[i + 1] = gray; data[i + 2] = gray;
            }
        }
    }

    return cleanedPixels;
}

function applyPdfCleanPreviewFilter() {
    if (!pdfCleanCanvas || pdfCleanSourceCanvas.width === 0 || pdfCleanSourceCanvas.height === 0) return;

    pdfCleanCanvas.width = pdfCleanSourceCanvas.width;
    pdfCleanCanvas.height = pdfCleanSourceCanvas.height;
    const ctx = pdfCleanCanvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(pdfCleanSourceCanvas, 0, 0);

    if (pdfCleanCompareMode === 'original') {
        if (pdfCleanLiveStatus) pdfCleanLiveStatus.textContent = 'Mostrando Original (con marca)';
        return;
    }

    const mode = selPdfCleanMode ? selPdfCleanMode.value : 'red-chasqui';
    const sensitivity = rangePdfCleanSens ? parseInt(rangePdfCleanSens.value, 10) : 65;
    const protectLogos = chkProtectLogos ? chkProtectLogos.checked : true;

    const imgData = ctx.getImageData(0, 0, pdfCleanCanvas.width, pdfCleanCanvas.height);
    const cleanedCount = cleanWatermarkImageData(imgData, mode, sensitivity, protectLogos);
    ctx.putImageData(imgData, 0, 0);

    if (lblPdfCleanedPixels) {
        lblPdfCleanedPixels.textContent = cleanedCount.toLocaleString('es-EC') + ' píxeles de marca eliminados (Modo Escaneado)';
    }
    if (pdfCleanLiveStatus) {
        pdfCleanLiveStatus.textContent = 'Limpio • Página ' + pdfCleanCurrentPage + ' de ' + pdfCleanTotalPages;
    }
}

async function renderPdfCleanPage(pageNum) {
    if (!pdfCleanOriginalDoc && !pdfCleanImageObj) return;

    if (pdfCleanImageObj) {
        pdfCleanSourceCanvas.width = pdfCleanImageObj.naturalWidth || pdfCleanImageObj.width;
        pdfCleanSourceCanvas.height = pdfCleanImageObj.naturalHeight || pdfCleanImageObj.height;
        pdfCleanSourceCtx.fillStyle = '#ffffff';
        pdfCleanSourceCtx.fillRect(0, 0, pdfCleanSourceCanvas.width, pdfCleanSourceCanvas.height);
        pdfCleanSourceCtx.drawImage(pdfCleanImageObj, 0, 0);

        if (lblPdfPageCounter) lblPdfPageCounter.textContent = 'Imagen 1 de 1';
        if (btnPdfPrevPage) btnPdfPrevPage.disabled = true;
        if (btnPdfNextPage) btnPdfNextPage.disabled = true;
        applyPdfCleanPreviewFilter();
        return;
    }

    pdfCleanCurrentPage = Math.max(1, Math.min(pdfCleanTotalPages, pageNum));
    if (pdfCleanLiveStatus) pdfCleanLiveStatus.textContent = 'Renderizando página ' + pdfCleanCurrentPage + '...';

    const isAddMode = (pdfCleanActionMode === 'add');
    const engine = selPdfCleanEngine ? selPdfCleanEngine.value : 'vector';
    const useAddDoc = (isAddMode && pdfWatermarkDoc && pdfCleanCompareMode === 'cleaned');
    const useVectorDoc = (!isAddMode && engine === 'vector' && pdfCleanVectorDoc && pdfCleanCompareMode === 'cleaned');
    const targetDoc = useAddDoc ? pdfWatermarkDoc : (useVectorDoc ? pdfCleanVectorDoc : pdfCleanOriginalDoc);

    try {
        const page = await targetDoc.getPage(pdfCleanCurrentPage);
        const previewScale = 2.0;
        const viewport = page.getViewport({ scale: previewScale });

        if (isAddMode && pdfWatermarkDoc) {
            pdfCleanCanvas.width = Math.floor(viewport.width);
            pdfCleanCanvas.height = Math.floor(viewport.height);
            const ctx = pdfCleanCanvas.getContext('2d');
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, pdfCleanCanvas.width, pdfCleanCanvas.height);
            await page.render({ canvasContext: ctx, viewport: viewport }).promise;

            if (lblPdfCleanedPixels) {
                lblPdfCleanedPixels.textContent = 'Marca de agua vectorial aplicada • Textos 100% nítidos';
            }
            if (pdfCleanLiveStatus) {
                pdfCleanLiveStatus.textContent = (pdfCleanCompareMode === 'original' ? 'Original' : 'Con Marca Vectorial') + ' • Página ' + pdfCleanCurrentPage + ' de ' + pdfCleanTotalPages;
            }
        } else if (!isAddMode && engine === 'vector' && pdfCleanVectorDoc) {
            pdfCleanCanvas.width = Math.floor(viewport.width);
            pdfCleanCanvas.height = Math.floor(viewport.height);
            const ctx = pdfCleanCanvas.getContext('2d');
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, pdfCleanCanvas.width, pdfCleanCanvas.height);
            await page.render({ canvasContext: ctx, viewport: viewport }).promise;

            if (lblPdfCleanedPixels && pdfCleanVectorStats) {
                lblPdfCleanedPixels.textContent = 'Vectorial 100% nítido • ' + pdfCleanVectorStats.totalRemoved + ' objeto(s) de marca eliminados sin pixelar';
            }
            if (pdfCleanLiveStatus) {
                pdfCleanLiveStatus.textContent = (pdfCleanCompareMode === 'original' ? 'Original' : 'Limpio Vectorial') + ' • Página ' + pdfCleanCurrentPage + ' de ' + pdfCleanTotalPages;
            }
        } else {
            pdfCleanSourceCanvas.width = Math.floor(viewport.width);
            pdfCleanSourceCanvas.height = Math.floor(viewport.height);
            pdfCleanSourceCtx.fillStyle = '#ffffff';
            pdfCleanSourceCtx.fillRect(0, 0, pdfCleanSourceCanvas.width, pdfCleanSourceCanvas.height);
            await page.render({ canvasContext: pdfCleanSourceCtx, viewport: viewport }).promise;
            applyPdfCleanPreviewFilter();
        }

        if (lblPdfPageCounter) lblPdfPageCounter.textContent = 'Página ' + pdfCleanCurrentPage + ' de ' + pdfCleanTotalPages;
        if (btnPdfPrevPage) btnPdfPrevPage.disabled = (pdfCleanCurrentPage <= 1);
        if (btnPdfNextPage) btnPdfNextPage.disabled = (pdfCleanCurrentPage >= pdfCleanTotalPages);
        document.dispatchEvent(new CustomEvent('opsic:pdf-rendered', {
            detail: { page: pdfCleanCurrentPage, total: pdfCleanTotalPages, mode: pdfCleanActionMode }
        }));
    } catch (err) {
        console.error('Error al renderizar página PDF:', err);
        showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#f59e0b"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/></svg>', 'No se pudo renderizar la página del PDF');
    }
}

async function handlePdfCleanFile(file) {
    if (!file) return;

    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    const isImage = file.type.startsWith('image/');

    if (!isPdf && !isImage) {
        showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#f59e0b"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/></svg>', 'Selecciona un archivo PDF o una imagen válida');
        return;
    }

    pdfCleanFile = file;
    pdfCleanOriginalBytes = null;
    pdfCleanVectorBytes = null;
    pdfCleanVectorStats = null;
    pdfCleanOriginalDoc = null;
    pdfCleanVectorDoc = null;
    pdfWatermarkBytes = null;
    pdfWatermarkDoc = null;
    pdfCleanImageObj = null;

    if (pdfCleanFileName) pdfCleanFileName.textContent = file.name;
    if (pdfCleanDropZone) pdfCleanDropZone.style.display = 'none';
    if (pdfCleanMetaCard) pdfCleanMetaCard.style.display = 'flex';
    if (pdfCleanIdleBox) pdfCleanIdleBox.style.display = 'none';
    if (pdfCleanStage) pdfCleanStage.style.display = 'flex';
    if (pdfCleanToolbar) pdfCleanToolbar.style.display = 'flex';
    if (pdfCleanStatsBar) pdfCleanStatsBar.style.display = 'flex';

    if (isPdf) {
        if (!window.pdfjsLib || !window.PDFLib) {
            if (pdfCleanLiveStatus) pdfCleanLiveStatus.textContent = 'Cargando motores PDF bajo demanda...';
            try {
                if (window.OPSIC && window.OPSIC.utils) {
                    await window.OPSIC.utils.ensurePdfLibs();
                }
            } catch (loadErr) {
                showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#CF0A2C"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>', 'No se pudieron cargar los motores PDF. Verifica tu conexión.');
                resetPdfCleanTool();
                return;
            }
        }
        if (!window.pdfjsLib || !window.PDFLib) {
            showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#f59e0b"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/></svg>', 'Motores PDF no disponibles');
            resetPdfCleanTool();
            return;
        }

        try {
            if (pdfCleanLiveStatus) pdfCleanLiveStatus.textContent = 'Analizando estructura vectorial del PDF...';
            const arrayBuffer = await file.arrayBuffer();
            pdfCleanOriginalBytes = new Uint8Array(arrayBuffer);

            // Cargar documento original para comparador
            pdfCleanOriginalDoc = await window.pdfjsLib.getDocument({ data: pdfCleanOriginalBytes.slice() }).promise;
            pdfCleanTotalPages = pdfCleanOriginalDoc.numPages;
            pdfCleanCurrentPage = 1;

            // Ejecutar motor vectorial quirúrgico automáticamente
            const vecResult = await cleanPdfVectorial(pdfCleanOriginalBytes.slice().buffer);
            pdfCleanVectorBytes = vecResult.cleanedBytes;
            pdfCleanVectorStats = vecResult.stats;

            if (vecResult.stats.totalRemoved > 0) {
                pdfCleanVectorDoc = await window.pdfjsLib.getDocument({ data: pdfCleanVectorBytes.slice() }).promise;
                if (selPdfCleanEngine) selPdfCleanEngine.value = 'vector';
                showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#42783C"><polyline points="20 6 9 17 4 12"/></svg>', '¡Marca eliminada en Modo Vectorial! Textos 100% nítidos sin pixelado.');
            } else {
                // Fallback automático a modo escaneado si el PDF es una imagen plana
                if (selPdfCleanEngine) selPdfCleanEngine.value = 'raster';
                showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#0068AD"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>', 'PDF detectado como escaneado: activado filtro Ultra HD automático.');
            }

            updatePdfCleanEngineUI();
            if (pdfCleanFileInfo) pdfCleanFileInfo.textContent = pdfCleanTotalPages + (pdfCleanTotalPages === 1 ? ' página' : ' páginas') + ' • ' + formatBytes(file.size);
            if (pdfCleanSourceStatus) pdfCleanSourceStatus.textContent = pdfCleanTotalPages + ' pág. listas';
            if (btnExportCleanPdf) btnExportCleanPdf.disabled = false;
            if (btnExportCleanPagePng) btnExportCleanPagePng.disabled = false;

            if (pdfCleanActionMode === 'add') {
                await generateCustomWatermarkedPdf(false);
            }
            await renderPdfCleanPage(1);
        } catch (err) {
            console.error('Error al procesar PDF:', err);
            showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#CF0A2C"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>', 'Error al leer el PDF. Verifica que no tenga contraseña.');
            resetPdfCleanTool();
        }
    } else {
        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                pdfCleanImageObj = img;
                pdfCleanTotalPages = 1;
                pdfCleanCurrentPage = 1;
                if (selPdfCleanEngine) selPdfCleanEngine.value = 'raster';
                updatePdfCleanEngineUI();
                if (pdfCleanFileInfo) pdfCleanFileInfo.textContent = img.width + '×' + img.height + ' px • ' + formatBytes(file.size);
                if (pdfCleanSourceStatus) pdfCleanSourceStatus.textContent = 'Imagen cargada';
                if (btnExportCleanPdf) btnExportCleanPdf.disabled = false;
                if (btnExportCleanPagePng) btnExportCleanPagePng.disabled = false;
                renderPdfCleanPage(1);
                showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#42783C"><polyline points="20 6 9 17 4 12"/></svg>', 'Imagen cargada y marca de agua limpiada');
            };
            img.src = e.target.result;
        };
        reader.readAsDataURL(file);
    }
}

function resetPdfCleanTool() {
    pdfCleanFile = null;
    pdfCleanOriginalBytes = null;
    pdfCleanVectorBytes = null;
    pdfCleanVectorStats = null;
    pdfCleanOriginalDoc = null;
    pdfCleanVectorDoc = null;
    pdfCleanImageObj = null;
    pdfCleanTotalPages = 0;
    pdfCleanCurrentPage = 1;
    if (pdfCleanFileInput) pdfCleanFileInput.value = '';
    if (pdfCleanDropZone) pdfCleanDropZone.style.display = 'flex';
    if (pdfCleanMetaCard) pdfCleanMetaCard.style.display = 'none';
    if (pdfCleanIdleBox) pdfCleanIdleBox.style.display = 'flex';
    if (pdfCleanStage) pdfCleanStage.style.display = 'none';
    if (pdfCleanToolbar) pdfCleanToolbar.style.display = 'none';
    if (pdfCleanStatsBar) pdfCleanStatsBar.style.display = 'none';
    if (pdfCleanProgressWrap) pdfCleanProgressWrap.style.display = 'none';
    if (btnExportCleanPdf) btnExportCleanPdf.disabled = true;
    if (btnExportCleanPagePng) btnExportCleanPagePng.disabled = true;
    if (pdfCleanSourceStatus) pdfCleanSourceStatus.textContent = 'PDF, PNG, JPG, WEBP';
    if (pdfCleanLiveStatus) pdfCleanLiveStatus.textContent = 'Esperando documento';
    updatePdfCleanEngineUI();
}

async function exportCleanedPdfDocument() {
    if ((!pdfCleanOriginalDoc && !pdfCleanImageObj) || pdfCleanIsExporting) return;

    const engine = selPdfCleanEngine ? selPdfCleanEngine.value : 'vector';
    const baseName = ((pdfCleanFile && pdfCleanFile.name) || 'documento').replace(/\.[^/.]+$/, '');
    const pageRangeEl = document.getElementById('inputPdfPageRange');
    const pageRangeText = pageRangeEl ? pageRangeEl.value.trim() : '';
    const selectedPages = (!pdfCleanImageObj && window.OPSIC && window.OPSIC.utils)
        ? window.OPSIC.utils.parsePageRanges(pageRangeText, pdfCleanTotalPages || 1)
        : Array.from({ length: pdfCleanTotalPages || 1 }, (_, i) => i + 1);
    const isSubsetPages = !pdfCleanImageObj && pageRangeText && selectedPages.length < pdfCleanTotalPages;

    async function slicePdfBytesByPages(srcBytes, pages1Based) {
        if (!isSubsetPages || !window.PDFLib) return srcBytes;
        const srcDoc = await window.PDFLib.PDFDocument.load(srcBytes, { ignoreEncryption: true });
        const outDoc = await window.PDFLib.PDFDocument.create();
        const zeroIdx = pages1Based.map(n => n - 1).filter(i => i >= 0 && i < srcDoc.getPageCount());
        const copied = await outDoc.copyPages(srcDoc, zeroIdx);
        copied.forEach(p => outDoc.addPage(p));
        return await outDoc.save({ useObjectStreams: false });
    }

    // EXPORTACIÓN CON MARCA DE AGUA PERSONALIZADA VECTORIAL
    if (pdfCleanActionMode === 'add') {
        if (!pdfWatermarkBytes) {
            await generateCustomWatermarkedPdf(false);
        }
        if (pdfWatermarkBytes) {
            const finalBytes = await slicePdfBytesByPages(pdfWatermarkBytes, selectedPages);
            const wmFileName = baseName + (isSubsetPages ? '_pags_sel' : '') + '_con_marca.pdf';
            const blob = new Blob([finalBytes], { type: 'application/pdf' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = wmFileName;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            setTimeout(() => URL.revokeObjectURL(url), 5000);
            showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#42783C"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>', '¡PDF con marca de agua descargado: ' + wmFileName + '!');
            return;
        }
    }

    const outFileName = baseName + (isSubsetPages ? '_pags_sel' : '') + '_sin_marca.pdf';

    // EXPORTACIÓN VECTORIAL INSTANTÁNEA (100% CALIDAD ORIGINAL, ZERO PIXELATION)
    if (engine === 'vector' && pdfCleanVectorBytes && !pdfCleanImageObj) {
        const finalBytes = await slicePdfBytesByPages(pdfCleanVectorBytes, selectedPages);
        const blob = new Blob([finalBytes], { type: 'application/pdf' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = outFileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 5000);
        showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#42783C"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>', '¡PDF Vectorial descargado sin pérdida: ' + outFileName + '!');
        return;
    }

    // EXPORTACIÓN MODO ESCANEADO ULTRA HD (PNG SIN PÉRDIDA EN PDF)
    if ((!window.jspdf || !window.jspdf.jsPDF) && window.OPSIC && window.OPSIC.utils) {
        try { await window.OPSIC.utils.ensurePdfLibs(); } catch (_) {}
    }
    if (!window.jspdf || !window.jspdf.jsPDF) {
        showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#f59e0b"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/></svg>', 'Generador PDF no disponible. Recarga la página.');
        return;
    }

    pdfCleanIsExporting = true;
    if (btnExportCleanPdf) btnExportCleanPdf.disabled = true;
    if (btnExportCleanPagePng) btnExportCleanPagePng.disabled = true;
    if (pdfCleanProgressWrap) pdfCleanProgressWrap.style.display = 'flex';

    const mode = selPdfCleanMode ? selPdfCleanMode.value : 'red-chasqui';
    const sensitivity = rangePdfCleanSens ? parseInt(rangePdfCleanSens.value, 10) : 65;
    const protectLogos = chkProtectLogos ? chkProtectLogos.checked : true;
    const exportScale = selPdfCleanDpi ? parseFloat(selPdfCleanDpi.value) : 3.2;

    const { jsPDF } = window.jspdf;
    const tempCanvas = document.createElement('canvas');
    const tempCtx = tempCanvas.getContext('2d', { willReadFrequently: true });

    try {
        let outPdf = null;
        const pagesToRender = pdfCleanImageObj ? [1] : selectedPages;
        const total = pagesToRender.length;

        for (let idx = 0; idx < total; idx++) {
            const p = pagesToRender[idx];
            const pct = Math.round((idx / total) * 100);
            if (pdfCleanProgressText) pdfCleanProgressText.textContent = 'Limpiando en Ultra HD página ' + p + ' (' + (idx + 1) + '/' + total + ')...';
            if (pdfCleanProgressPct) pdfCleanProgressPct.textContent = pct + '%';
            if (pdfCleanProgressFill) pdfCleanProgressFill.style.width = pct + '%';

            let pageWidthPt = 595.28;
            let pageHeightPt = 841.89;

            if (pdfCleanImageObj) {
                tempCanvas.width = pdfCleanImageObj.naturalWidth || pdfCleanImageObj.width;
                tempCanvas.height = pdfCleanImageObj.naturalHeight || pdfCleanImageObj.height;
                tempCtx.fillStyle = '#ffffff';
                tempCtx.fillRect(0, 0, tempCanvas.width, tempCanvas.height);
                tempCtx.drawImage(pdfCleanImageObj, 0, 0);
                pageWidthPt = tempCanvas.width * 0.75;
                pageHeightPt = tempCanvas.height * 0.75;
            } else {
                const page = await pdfCleanOriginalDoc.getPage(p);
                const baseViewport = page.getViewport({ scale: 1.0 });
                pageWidthPt = baseViewport.width;
                pageHeightPt = baseViewport.height;

                const viewport = page.getViewport({ scale: exportScale });
                tempCanvas.width = Math.floor(viewport.width);
                tempCanvas.height = Math.floor(viewport.height);
                tempCtx.fillStyle = '#ffffff';
                tempCtx.fillRect(0, 0, tempCanvas.width, tempCanvas.height);

                await page.render({
                    canvasContext: tempCtx,
                    viewport: viewport
                }).promise;
            }

            const imgData = tempCtx.getImageData(0, 0, tempCanvas.width, tempCanvas.height);
            cleanWatermarkImageData(imgData, mode, sensitivity, protectLogos);
            tempCtx.putImageData(imgData, 0, 0);

            // PNG sin artefactos JPEG para que los textos escaneados se mantengan nítidos
            const dataUrl = tempCanvas.toDataURL('image/png');
            const orientation = pageWidthPt > pageHeightPt ? 'landscape' : 'portrait';

            if (!outPdf) {
                outPdf = new jsPDF({
                    orientation: orientation,
                    unit: 'pt',
                    format: [pageWidthPt, pageHeightPt],
                    compress: true
                });
            } else {
                outPdf.addPage([pageWidthPt, pageHeightPt], orientation);
            }

            outPdf.addImage(dataUrl, 'PNG', 0, 0, pageWidthPt, pageHeightPt, undefined, 'FAST');
            await new Promise(r => setTimeout(r, 20));
        }

        if (pdfCleanProgressText) pdfCleanProgressText.textContent = '¡PDF Ultra HD generado! Descargando...';
        if (pdfCleanProgressPct) pdfCleanProgressPct.textContent = '100%';
        if (pdfCleanProgressFill) pdfCleanProgressFill.style.width = '100%';

        outPdf.save(outFileName);
        showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#42783C"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>', '¡Descargado: ' + outFileName + '!');
    } catch (err) {
        console.error('Error al exportar PDF limpio:', err);
        showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#CF0A2C"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>', 'Error al generar el PDF limpio: ' + err.message);
    } finally {
        pdfCleanIsExporting = false;
        if (btnExportCleanPdf) btnExportCleanPdf.disabled = false;
        if (btnExportCleanPagePng) btnExportCleanPagePng.disabled = false;
        setTimeout(() => {
            if (pdfCleanProgressWrap) pdfCleanProgressWrap.style.display = 'none';
        }, 1800);
    }
}

// Eventos de carga Drag & Drop y Selector
if (btnSelectPdfClean && pdfCleanFileInput) {
    btnSelectPdfClean.addEventListener('click', (e) => {
        e.stopPropagation();
        pdfCleanFileInput.click();
    });
}
if (pdfCleanDropZone && pdfCleanFileInput) {
    pdfCleanDropZone.addEventListener('click', () => pdfCleanFileInput.click());
    pdfCleanDropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        pdfCleanDropZone.classList.add('dragover');
    });
    pdfCleanDropZone.addEventListener('dragleave', () => {
        pdfCleanDropZone.classList.remove('dragover');
    });
    pdfCleanDropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        pdfCleanDropZone.classList.remove('dragover');
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            handlePdfCleanFile(e.dataTransfer.files[0]);
        }
    });
}
if (pdfCleanFileInput) {
    pdfCleanFileInput.addEventListener('change', (e) => {
        if (e.target.files && e.target.files[0]) {
            handlePdfCleanFile(e.target.files[0]);
        }
    });
}
if (btnRemovePdfClean) {
    btnRemovePdfClean.addEventListener('click', resetPdfCleanTool);
}

// Cambio de motor Vectorial <-> Escaneado
if (selPdfCleanEngine) {
    selPdfCleanEngine.addEventListener('change', () => {
        updatePdfCleanEngineUI();
        renderPdfCleanPage(pdfCleanCurrentPage);
    });
}

// Eventos de controles en tiempo real (Modo Escaneado)
if (selPdfCleanMode) {
    selPdfCleanMode.addEventListener('change', applyPdfCleanPreviewFilter);
}
if (rangePdfCleanSens) {
    rangePdfCleanSens.addEventListener('input', () => {
        if (valPdfCleanSens) valPdfCleanSens.textContent = rangePdfCleanSens.value + '%';
        applyPdfCleanPreviewFilter();
    });
}
if (chkProtectLogos) {
    chkProtectLogos.addEventListener('change', applyPdfCleanPreviewFilter);
}
if (btnResetPdfCleanSettings) {
    btnResetPdfCleanSettings.addEventListener('click', () => {
        if (selPdfCleanMode) selPdfCleanMode.value = 'red-chasqui';
        if (rangePdfCleanSens) rangePdfCleanSens.value = '65';
        if (valPdfCleanSens) valPdfCleanSens.textContent = '65%';
        if (chkProtectLogos) chkProtectLogos.checked = true;
        applyPdfCleanPreviewFilter();
        showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#0068AD"><polyline points="20 6 9 17 4 12"/></svg>', 'Valores óptimos restaurados');
    });
}

// Navegación de páginas y comparador Antes / Después
if (btnPdfPrevPage) {
    btnPdfPrevPage.addEventListener('click', () => {
        if (pdfCleanCurrentPage > 1) renderPdfCleanPage(pdfCleanCurrentPage - 1);
    });
}
if (btnPdfNextPage) {
    btnPdfNextPage.addEventListener('click', () => {
        if (pdfCleanCurrentPage < pdfCleanTotalPages) renderPdfCleanPage(pdfCleanCurrentPage + 1);
    });
}
if (btnViewCleaned && btnViewOriginal) {
    btnViewCleaned.addEventListener('click', () => {
        pdfCleanCompareMode = 'cleaned';
        btnViewCleaned.classList.add('is-active');
        btnViewOriginal.classList.remove('is-active');
        renderPdfCleanPage(pdfCleanCurrentPage);
    });
    btnViewOriginal.addEventListener('click', () => {
        pdfCleanCompareMode = 'original';
        btnViewOriginal.classList.add('is-active');
        btnViewCleaned.classList.remove('is-active');
        renderPdfCleanPage(pdfCleanCurrentPage);
    });
}

// Descarga PDF y PNG
if (btnExportCleanPdf) {
    btnExportCleanPdf.addEventListener('click', exportCleanedPdfDocument);
}
if (btnExportCleanPagePng) {
    btnExportCleanPagePng.addEventListener('click', () => {
        if (!pdfCleanCanvas || pdfCleanCanvas.width === 0) return;
        const baseName = ((pdfCleanFile && pdfCleanFile.name) || 'documento').replace(/\.[^/.]+$/, '');
        const a = document.createElement('a');
        a.href = pdfCleanCanvas.toDataURL('image/png');
        a.download = baseName + '_pag' + pdfCleanCurrentPage + '_sin_marca.png';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        showToast('<svg class="toast-ico" viewBox="0 0 24 24" fill="none" stroke="#42783C"><polyline points="20 6 9 17 4 12"/></svg>', 'Página ' + pdfCleanCurrentPage + ' descargada como PNG');
    });
}

// ==============================================================
// MOTOR DE CREACIÓN E INCRUSTACIÓN DE MARCA DE AGUA VECTORIAL
// ==============================================================

function sanitizeWinAnsiText(str) {
    return (str || '').replace(/[^\x20-\x7E\xA0-\xFF]/g, '');
}

function hexToPdfRgb(hex) {
    const clean = (hex || '#CF0A2C').replace('#', '');
    const num = parseInt(clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean, 16);
    if (isNaN(num)) return window.PDFLib.rgb(0.81, 0.04, 0.17);
    const r = ((num >> 16) & 255) / 255;
    const g = ((num >> 8) & 255) / 255;
    const b = (num & 255) / 255;
    return window.PDFLib.rgb(r, g, b);
}

async function generateCustomWatermarkedPdf(rerenderPreview = true) {
    if (!window.PDFLib) return;
    if (!pdfCleanOriginalBytes && !pdfCleanImageObj) return;

    const { PDFDocument, StandardFonts, degrees } = window.PDFLib;
    const line1 = sanitizeWinAnsiText((inputWmLine1 ? inputWmLine1.value : '').trim());
    const line2 = sanitizeWinAnsiText((inputWmLine2 ? inputWmLine2.value : '').trim());
    const layout = selWmLayout ? selWmLayout.value : 'tiled';
    const color = hexToPdfRgb(inputWmColor ? inputWmColor.value : '#CF0A2C');
    const opacity = (rangeWmOpacity ? parseInt(rangeWmOpacity.value, 10) : 14) / 100;
    const fontSize = rangeWmSize ? parseInt(rangeWmSize.value, 10) : 10;
    const angle = rangeWmAngle ? parseInt(rangeWmAngle.value, 10) : 38;
    const spacingMult = (rangeWmSpacing ? parseInt(rangeWmSpacing.value, 10) : 100) / 100;
    const cleanBefore = chkWmCleanBefore ? chkWmCleanBefore.checked : false;

    try {
        let pdfDoc;
        if (pdfCleanImageObj) {
            pdfDoc = await PDFDocument.create();
            const c = document.createElement('canvas');
            c.width = pdfCleanImageObj.naturalWidth || pdfCleanImageObj.width;
            c.height = pdfCleanImageObj.naturalHeight || pdfCleanImageObj.height;
            const ctx = c.getContext('2d');
            ctx.drawImage(pdfCleanImageObj, 0, 0);
            const pngBytes = await fetch(c.toDataURL('image/png')).then(r => r.arrayBuffer());
            const embedded = await pdfDoc.embedPng(pngBytes);
            const wPt = c.width * 0.75;
            const hPt = c.height * 0.75;
            const page = pdfDoc.addPage([wPt, hPt]);
            page.drawImage(embedded, { x: 0, y: 0, width: wPt, height: hPt });
        } else {
            const baseBytes = (cleanBefore && pdfCleanVectorBytes) ? pdfCleanVectorBytes : pdfCleanOriginalBytes;
            pdfDoc = await PDFDocument.load(baseBytes.slice(), { ignoreEncryption: true, updateMetadata: false });
        }

        if (line1 || line2) {
            const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
            const fontReg = await pdfDoc.embedFont(StandardFonts.Helvetica);
            const pages = pdfDoc.getPages();
            const rad = (angle * Math.PI) / 180;

            for (const page of pages) {
                const { width, height } = page.getSize();

                if (layout === 'center') {
                    const bigSize = Math.max(fontSize * 3.0, 32);
                    const subSize = Math.round(bigSize * 0.55);
                    const mainText = line1 || line2;
                    const w1 = fontBold.widthOfTextAtSize(mainText, bigSize);
                    const cx = width / 2;
                    const cy = height / 2;
                    const startX = cx - (w1 / 2) * Math.cos(rad);
                    const startY = cy - (w1 / 2) * Math.sin(rad);

                    page.drawText(mainText, {
                        x: startX,
                        y: startY,
                        size: bigSize,
                        font: fontBold,
                        color: color,
                        opacity: opacity,
                        rotate: degrees(angle)
                    });

                    if (line1 && line2) {
                        const w2 = fontReg.widthOfTextAtSize(line2, subSize);
                        const gap = bigSize * 1.15;
                        const cx2 = cx + Math.sin(rad) * gap;
                        const cy2 = cy - Math.cos(rad) * gap;
                        page.drawText(line2, {
                            x: cx2 - (w2 / 2) * Math.cos(rad),
                            y: cy2 - (w2 / 2) * Math.sin(rad),
                            size: subSize,
                            font: fontReg,
                            color: color,
                            opacity: opacity,
                            rotate: degrees(angle)
                        });
                    }
                } else {
                    // Mosaico diagonal alineado en cuadrícula limpia (Estilo Chasqui oficial: 4 cols x 5 filas, sin superposición)
                    const fontTile = fontReg;
                    const subSize = Math.max(8, fontSize - 0.5);
                    const w1 = line1 ? fontTile.widthOfTextAtSize(line1, fontSize) : 0;
                    const w2 = line2 ? fontTile.widthOfTextAtSize(line2, subSize) : 0;
                    const maxW = Math.max(w1, w2, 70);

                    const cosA = Math.max(0.25, Math.abs(Math.cos(rad)));
                    const sinA = Math.abs(Math.sin(rad));
                    const projX = maxW * cosA;
                    const projY = maxW * sinA;
                    const lineGap = fontSize * 1.32;

                    // Separación generosa calculada sobre la proyección real del texto rotado (evita que las palabras se rocen)
                    const baseStepX = Math.max(width / 4.0, projX + 34);
                    const baseStepY = Math.max(height / 5.5, projY + (line1 && line2 ? lineGap : 0) + 54);
                    const stepX = Math.round(baseStepX * spacingMult);
                    const stepY = Math.round(baseStepY * spacingMult);

                    // Márgenes simétricos limpios desde la esquina inferior izquierda (sin desfase escalonado)
                    const marginX = 36;
                    const marginY = 48;

                    for (let y = marginY; y < height - 40; y += stepY) {
                        for (let x = marginX; x < width - 35; x += stepX) {
                            if (line1) {
                                page.drawText(line1, {
                                    x: x,
                                    y: y,
                                    size: fontSize,
                                    font: fontTile,
                                    color: color,
                                    opacity: opacity,
                                    rotate: degrees(angle)
                                });
                            }
                            if (line2) {
                                const x2 = line1 ? (x + Math.sin(rad) * lineGap) : x;
                                const y2 = line1 ? (y - Math.cos(rad) * lineGap) : y;
                                page.drawText(line2, {
                                    x: x2,
                                    y: y2,
                                    size: subSize,
                                    font: fontTile,
                                    color: color,
                                    opacity: opacity,
                                    rotate: degrees(angle)
                                });
                            }
                        }
                    }
                }
            }
        }

        pdfWatermarkBytes = await pdfDoc.save({ useObjectStreams: false });
        if (window.pdfjsLib) {
            pdfWatermarkDoc = await window.pdfjsLib.getDocument({ data: pdfWatermarkBytes.slice() }).promise;
        }
        if (rerenderPreview && pdfCleanActionMode === 'add') {
            await renderPdfCleanPage(pdfCleanCurrentPage);
        }
    } catch (err) {
        console.error('Error al crear marca de agua:', err);
    }
}

function scheduleWatermarkRefresh() {
    if (wmPreviewDebounce) clearTimeout(wmPreviewDebounce);
    wmPreviewDebounce = setTimeout(() => {
        if (pdfCleanActionMode === 'add' && (pdfCleanOriginalBytes || pdfCleanImageObj)) {
            generateCustomWatermarkedPdf(true);
        }
    }, 180);
}

// Eventos de cambio entre Quitar Marca y Crear Marca
if (btnModeRemoveWm) {
    btnModeRemoveWm.addEventListener('click', () => {
        pdfCleanActionMode = 'remove';
        updatePdfCleanEngineUI();
        if (pdfCleanOriginalDoc || pdfCleanImageObj) renderPdfCleanPage(pdfCleanCurrentPage);
    });
}
if (btnModeAddWm) {
    btnModeAddWm.addEventListener('click', async () => {
        pdfCleanActionMode = 'add';
        updatePdfCleanEngineUI();
        if (pdfCleanOriginalBytes || pdfCleanImageObj) {
            await generateCustomWatermarkedPdf(true);
        }
    });
}

// Eventos de configuración de la nueva marca de agua
if (inputWmLine1) inputWmLine1.addEventListener('input', scheduleWatermarkRefresh);
if (inputWmLine2) inputWmLine2.addEventListener('input', scheduleWatermarkRefresh);
if (selWmLayout) selWmLayout.addEventListener('change', scheduleWatermarkRefresh);
if (chkWmCleanBefore) chkWmCleanBefore.addEventListener('change', scheduleWatermarkRefresh);

if (btnWmTodayDate && inputWmLine2) {
    btnWmTodayDate.addEventListener('click', () => {
        const now = new Date();
        const yyyy = now.getFullYear();
        const mm = String(now.getMonth() + 1).padStart(2, '0');
        const dd = String(now.getDate()).padStart(2, '0');
        inputWmLine2.value = yyyy + '-' + mm + '-' + dd;
        scheduleWatermarkRefresh();
    });
}

if (inputWmColor) {
    inputWmColor.addEventListener('input', () => {
        wmColorSwatches.forEach(s => s.classList.remove('is-active'));
        scheduleWatermarkRefresh();
    });
}
if (wmColorSwatches) {
    wmColorSwatches.forEach(swatch => {
        swatch.addEventListener('click', () => {
            const c = swatch.getAttribute('data-wm-color');
            if (c && inputWmColor) {
                inputWmColor.value = c;
                wmColorSwatches.forEach(s => s.classList.remove('is-active'));
                swatch.classList.add('is-active');
                scheduleWatermarkRefresh();
            }
        });
    });
}

if (rangeWmOpacity) {
    rangeWmOpacity.addEventListener('input', () => {
        if (valWmOpacity) valWmOpacity.textContent = rangeWmOpacity.value + '%';
        scheduleWatermarkRefresh();
    });
}
if (rangeWmSize) {
    rangeWmSize.addEventListener('input', () => {
        if (valWmSize) valWmSize.textContent = rangeWmSize.value + ' pt';
        scheduleWatermarkRefresh();
    });
}
if (rangeWmAngle) {
    rangeWmAngle.addEventListener('input', () => {
        if (valWmAngle) valWmAngle.textContent = rangeWmAngle.value + '°';
        scheduleWatermarkRefresh();
    });
}
if (rangeWmSpacing) {
    rangeWmSpacing.addEventListener('input', () => {
        if (valWmSpacing) valWmSpacing.textContent = rangeWmSpacing.value + '%';
        scheduleWatermarkRefresh();
    });
}

updatePdfCleanEngineUI();

            // Exponer API interna limpia para módulos de mejoras (js/features/enhancements.js)
            window.OPSIC = window.OPSIC || {};
            window.OPSIC.api = {
                switchTool,
                showToast,
                setTheme,
                openDrawer,
                closeDrawer,
                openShortcutsModal,
                closeShortcutsModal,
                renderJoomlaTool,
                renderSimpleHtml,
                renderBoldItalic,
                renderCropCanvas,
                getFormalDate,
                getMilitaryFolder,
                setProvinceInField,
                toNormalText,
                getRawJoomlaCode: () => rawJoomlaCode,
                getBatchCropFiles: () => batchCropFiles,
                getCurrentImg: () => currentImg,
                handleImageSelection,
                handleVideoSelection,
                drawMilitaryWatermarkBanner,
                getStrictOptimizedBlob,
                getExportFormat: () => exportFormat,
                getFormatShortName,
                getVideoDuration: () => (videoOriginalElement ? videoOriginalElement.duration || 0 : 0),
                setTrimRange,
                updateTrimUI,
                getPdfState: () => ({
                    originalDoc: pdfCleanOriginalDoc,
                    vectorDoc: pdfCleanVectorDoc,
                    watermarkDoc: pdfWatermarkDoc,
                    imageObj: pdfCleanImageObj,
                    currentPage: pdfCleanCurrentPage,
                    totalPages: pdfCleanTotalPages,
                    actionMode: pdfCleanActionMode,
                    sourceCanvas: pdfCleanSourceCanvas,
                    outputCanvas: pdfCleanCanvas
                }),
                renderPdfCleanPage,
                scheduleWatermarkRefresh
            };

            // Inicialización de arranque
            if (typeof renderJoomlaTool === 'function') renderJoomlaTool();
            if (typeof renderCropCanvas === 'function') renderCropCanvas();

        })();
