(function () {
  'use strict';

  // ── Helpers ──────────────────────────────────────────────
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  const isSqpElement = (el) => {
    if (!el) return false;
    return (
      el.id?.startsWith('sqp-') ||
      (el.classList && Array.from(el.classList).some((c) => c.startsWith('sqp-'))) ||
      el.closest('#sqp-shortcut-bar') ||
      el.closest('#sqp-settings-overlay')
    );
  };

  const findLink = (text) =>
    Array.from(document.querySelectorAll('a'))
      .filter((el) => !isSqpElement(el))
      .find((a) => a.textContent.trim() === text);

  const findDiv = (text) =>
    Array.from(document.querySelectorAll('div'))
      .filter((el) => !isSqpElement(el))
      .find((el) => el.textContent.trim() === text && el.className.includes('css-'));

  const findTabDiv = (text) =>
    Array.from(document.querySelectorAll('div[tabindex="0"]'))
      .filter((el) => !isSqpElement(el))
      .find((el) => el.textContent.trim() === text);

  const findBackBtn = () =>
    Array.from(document.querySelectorAll('button'))
      .filter((el) => !isSqpElement(el))
      .find((el) => el.textContent.trim().toUpperCase() === 'PAGES');

  const findEditBtn = () =>
    Array.from(document.querySelectorAll('button, [role="button"]'))
      .filter((el) => !isSqpElement(el))
      .find((el) => el.textContent.trim().toUpperCase() === 'EDIT');

  async function waitForElement(finder, maxRetries, baseDelay) {
    const retries = maxRetries || 5;
    const delay = baseDelay || 200;
    for (let i = 0; i < retries; i++) {
      const el = typeof finder === 'function' ? finder() : null;
      if (el && (el.offsetWidth > 0 || el.offsetHeight > 0)) return el;
      await wait(delay);
    }
    return null;
  }

  // ── Unsaved State Handling ──────────────────────────────

  async function handleUnsavedState() {
    const allBtns = Array.from(document.querySelectorAll('button'))
      .filter(el => !isSqpElement(el));
    const path = window.location.pathname;

    // 1. Page Editor (Full Screen) — "SAVE" and "EXIT" buttons exist
    const toolbarSaveBtn = allBtns.find(el => el.textContent.trim().toUpperCase() === 'SAVE');
    const toolbarExitBtn = allBtns.find(el => el.textContent.trim().toUpperCase() === 'EXIT');

    if (toolbarSaveBtn && toolbarExitBtn) {
      toolbarSaveBtn.click();
      await wait(400);
      toolbarExitBtn.click();
      await wait(400);
      return;
    }

    // 2. Custom CSS / Code Injection Sub-Panels
    // Detect if we are in a sub-panel that has a "PAGES" back button
    const onPagesSubPanel = path.startsWith('/config/pages/') && path !== '/config/pages';
    const pagesBackBtn = allBtns.find(el => el.textContent.trim().toUpperCase() === 'PAGES');

    if (onPagesSubPanel && pagesBackBtn) {
      const subPanelSaveBtn = allBtns.find(el => el.textContent.trim().toUpperCase() === 'SAVE');
      if (subPanelSaveBtn) {
        subPanelSaveBtn.click();
        await wait(400);
      }
      pagesBackBtn.click();
      await wait(300);
      return;
    }

    // 3. Fallback/Legacy Editor "Done" button
    const doneBtn = allBtns.find(el => {
      const text = el.textContent.trim().toUpperCase();
      return text === 'DONE' || text === 'CLOSE';
    });

    if (doneBtn) {
      // If it's a "Done" button, it usually opens a menu
      if (doneBtn.textContent.trim().toUpperCase() === 'DONE') {
        doneBtn.click();
        await wait(500);
        const saveBtn = Array.from(document.querySelectorAll('button, [role="button"], span'))
          .filter(el => !isSqpElement(el))
          .find(el => el.textContent.trim().toUpperCase() === 'SAVE');
        if (saveBtn) {
          saveBtn.click();
          await wait(1200);
        }
      } else {
        // For Close, just click it
        doneBtn.click();
        await wait(500);
      }
      return;
    }

    // 4. Other "Save" buttons (Site Styles, etc.)
    const primarySaveBtn = allBtns.find(el => {
      const text = el.textContent.trim().toUpperCase();
      return (text === 'SAVE' || text === 'SAVE CHANGES') && 
             !el.disabled && 
             !el.getAttribute('aria-disabled');
    });

    if (primarySaveBtn) {
      primarySaveBtn.click();
      await wait(1000);
    }
  }

  // ── SPA Navigation ──────────────────────────────────────

  async function navigateTo(target) {
    // If on CSS/Injection sub-panel with unsaved changes, save → reload → resume after reload
    const _path = window.location.pathname;
    const _onSubPanel = _path.startsWith('/config/pages/') && _path !== '/config/pages';
    if (_onSubPanel) {
      const _saveBtn = Array.from(document.querySelectorAll('button'))
        .filter(el => !isSqpElement(el))
        .find(el => el.textContent.trim().toUpperCase() === 'SAVE');
      if (_saveBtn) {
        _saveBtn.click();
        await wait(400);
        sessionStorage.setItem('sqp_pending_nav', JSON.stringify(target));
        location.reload();
        return;
      }
    }

    await handleUnsavedState();

    const path = window.location.pathname;
    const onWebsiteSection = !!findLink('Pages');
    const onPagesRoot = path === '/config/pages';
    const onPagesSubPanel =
      path.startsWith('/config/pages/') && !onPagesRoot;

    // Edit (Page Editor)
    if (target === 'edit') {
      const editBtn = await waitForElement(() => findEditBtn());
      editBtn?.click();
      return;
    }

    // Save — click whatever save button is currently visible
    if (target === 'save') {
      const allBtns = Array.from(document.querySelectorAll('button, [role="button"]'))
        .filter(el => !isSqpElement(el));
      const saveBtn = allBtns.find(el => {
        const text = el.textContent.trim().toUpperCase();
        return (text === 'SAVE' || text === 'SAVE CHANGES') && !el.disabled;
      });
      saveBtn?.click();
      return;
    }

    // Pages
    if (target === 'pages') {
      if (!onWebsiteSection) {
        findLink('Website')?.click();
        await wait(200);
      }
      const pagesLink = await waitForElement(() => findLink('Pages'));
      pagesLink?.click();
      return;
    }

    // Site Styles
    if (target === 'siteStyles') {
      if (!onWebsiteSection) {
        findLink('Website')?.click();
        await wait(200);
      }
      const stylesLink = await waitForElement(() => findLink('Styles'));
      stylesLink?.click();
      return;
    }

    // Custom CSS / Code Injection
    const labelMap = {
      customCss: 'Custom CSS',
      codeInjection: 'Code Injection'
    };
    const label = labelMap[target];
    if (label) {
      if (onPagesRoot) {
        // STATE 1
        const accordion = await waitForElement(() => findDiv('Custom Code'));
        accordion?.click();
        await wait(200);
        const item = await waitForElement(() => findTabDiv(label));
        item?.click();
      } else if (onPagesSubPanel) {
        // STATE 2
        const backBtn = await waitForElement(() => findBackBtn());
        backBtn?.click();
        await wait(200);
        const accordion = await waitForElement(() => findDiv('Custom Code'));
        accordion?.click();
        await wait(200);
        const item = await waitForElement(() => findTabDiv(label));
        item?.click();
      } else if (onWebsiteSection) {
        // STATE 3
        findLink('Pages')?.click();
        await wait(200);
        const accordion = await waitForElement(() => findDiv('Custom Code'));
        accordion?.click();
        await wait(200);
        const item = await waitForElement(() => findTabDiv(label));
        item?.click();
      } else {
        // STATE 4
        findLink('Website')?.click();
        await wait(200);
        const pagesLink = await waitForElement(() => findLink('Pages'));
        pagesLink?.click();
        await wait(200);
        const accordion = await waitForElement(() => findDiv('Custom Code'));
        accordion?.click();
        await wait(200);
        const item = await waitForElement(() => findTabDiv(label));
        item?.click();
      }
      return;
    }

    // Custom shortcut — navigate via link text chain
    // target is a steps array like ["Website", "SEO"]
    if (Array.isArray(target)) {
      for (const step of target) {
        const link = await waitForElement(() => findLink(step));
        if (link) {
          link.click();
          await wait(200);
        } else {
          console.warn('[SQP++] Could not find link:', step);
          break;
        }
      }
    }
  }

  // ── Shortcut Definitions ────────────────────────────────

  const BUILTIN_SHORTCUTS = [
    { id: 'edit', label: 'Edit', icon: 'edit' },
    { id: 'save', label: 'Save', icon: 'save' },
    { id: 'pages', label: 'Pages', icon: 'page' },
    { id: 'customCss', label: 'Custom CSS', icon: 'css' },
    { id: 'codeInjection', label: 'Code Injection', icon: 'code' },
    { id: 'siteStyles', label: 'Site Styles', icon: 'style' }
  ];

  const ICONS = {
    edit: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>',
    save: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>',
    page: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>',
    css: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/><line x1="14" y1="4" x2="10" y2="20"/></svg>',
    code: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>',
    style: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="13.5" cy="6.5" r="2.5"/><path d="M17.08 8.94a10 10 0 0 1-1.56 2.39c-2 2.27-5.35 4.17-8.02 4.17a4.5 4.5 0 1 0 0 9c4.97 0 9.5-5.37 9.5-12a8.16 8.16 0 0 0-.67-3.31"/></svg>',
    gear: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
    custom: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
    close: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
    trash: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
    plus: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
    drag: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="5" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="9" cy="19" r="1"/><circle cx="15" cy="5" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="15" cy="19" r="1"/></svg>'
  };

  const BREAKPOINT_PRESETS = [
    { label: 'iPad', px: 1024, warn: true },
    { label: 'Tablet', px: 700 },
    { label: 'iPhone', px: 428 },
    { label: 'Mobile', px: 375 },
    { label: 'Small Mobile', px: 320 }
  ];

  const BREAKPOINT_PANEL_ID = 'sqp-breakpoint-floating-panel';
  const DESKTOP_TAB_SELECTOR = '[aria-controls="desktop-tab"]';

  function sanitizeBreakpoint(value) {
    const number = Number(value);
    return Number.isFinite(number) && number > 0 ? Math.round(number) : 749;
  }

  function isBreakpointOverrideEnabled(settings) {
    return !!(settings && settings.features && settings.features.breakpointOverride);
  }

  function getBreakpointValue(settings) {
    return sanitizeBreakpoint(settings?.breakpointOverride?.value);
  }

  function isBreakpointPanelCollapsed(settings) {
    return !!settings?.breakpointOverride?.panelCollapsed;
  }

  function removeBreakpointPanel() {
    const existing = document.getElementById(BREAKPOINT_PANEL_ID);
    if (existing) existing.remove();
  }

  function getBreakpointPanelPosition(settings) {
    const left = Number(settings?.breakpointOverride?.panelPosition?.left);
    const top = Number(settings?.breakpointOverride?.panelPosition?.top);
    if (!Number.isFinite(left) || !Number.isFinite(top)) return null;
    return {
      left: Math.max(0, Math.round(left)),
      top: Math.max(0, Math.round(top))
    };
  }

  function applySavedBreakpointPanelPosition(panel, settings) {
    const saved = getBreakpointPanelPosition(settings);
    if (!saved) return;

    const maxLeft = Math.max(0, window.innerWidth - panel.offsetWidth);
    const maxTop = Math.max(0, window.innerHeight - panel.offsetHeight);
    const left = Math.min(saved.left, maxLeft);
    const top = Math.min(saved.top, maxTop);

    panel.style.left = `${left}px`;
    panel.style.top = `${top}px`;
    panel.style.right = 'auto';
    panel.style.bottom = 'auto';
  }

  async function persistBreakpointPanelPosition(panel) {
    if (!document.body.contains(panel)) return;

    const rect = panel.getBoundingClientRect();
    const left = Math.max(0, Math.round(rect.left));
    const top = Math.max(0, Math.round(rect.top));

    const current = await SqpStorage.get();
    const existing = getBreakpointPanelPosition(current);
    if (existing && existing.left === left && existing.top === top) return;

    await SqpStorage.set({
      breakpointOverride: {
        panelPosition: { left, top }
      }
    });
  }

  function clampBreakpointPanelToViewport(panel) {
    const rect = panel.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;

    const minLeft = 0;
    const maxLeft = Math.max(0, window.innerWidth - width);
    const minTop = 0;
    const maxTop = Math.max(0, window.innerHeight - height);

    const left = Math.min(Math.max(minLeft, rect.left), maxLeft);
    const top = Math.min(Math.max(minTop, rect.top), maxTop);

    panel.style.left = `${left}px`;
    panel.style.top = `${top}px`;
    panel.style.right = 'auto';
    panel.style.bottom = 'auto';
  }

  function switchToDesktopMode() {
    if (window.self !== window.top) return;
    const desktopTab = document.querySelector(DESKTOP_TAB_SELECTOR);
    if (desktopTab) desktopTab.click();
  }

  function setupBreakpointPanelDrag(panel) {
    const handle = panel.querySelector('.sqp-breakpoint-drag-handle');
    if (!handle) return;

    let isDragging = false;
    let startX = 0;
    let startY = 0;
    let startLeft = 0;
    let startBottom = 0;
    let dragOverlay = null;
    let previousUserSelect = '';

    const onMouseMove = function (moveEvent) {
      if (!isDragging) return;

      const deltaX = moveEvent.clientX - startX;
      const deltaY = startY - moveEvent.clientY;

      panel.style.left = `${startLeft + deltaX}px`;
      panel.style.bottom = `${startBottom + deltaY}px`;
      panel.style.top = 'auto';
      panel.style.right = 'auto';
    };

    const onMouseUp = async function () {
      if (!isDragging) return;

      isDragging = false;
      panel.classList.remove('sqp-breakpoint-panel--dragging');

      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);

      if (dragOverlay) {
        dragOverlay.remove();
        dragOverlay = null;
      }

      document.body.style.userSelect = previousUserSelect;
      previousUserSelect = '';

      await persistBreakpointPanelPosition(panel);
    };

    handle.addEventListener('mousedown', function (event) {
      if (event.target.closest('.sqp-breakpoint-fold-toggle')) return;
      if (event.button !== 0 || isDragging) return;

      isDragging = true;
      startX = event.clientX;
      startY = event.clientY;

      const rect = panel.getBoundingClientRect();
      startLeft = rect.left;
      startBottom = window.innerHeight - rect.bottom;

      panel.style.left = `${startLeft}px`;
      panel.style.bottom = `${startBottom}px`;
      panel.style.top = 'auto';
      panel.style.right = 'auto';
      panel.classList.add('sqp-breakpoint-panel--dragging');

      dragOverlay = document.createElement('div');
      dragOverlay.className = 'sqp-breakpoint-drag-overlay';
      document.body.appendChild(dragOverlay);

      previousUserSelect = document.body.style.userSelect;
      document.body.style.userSelect = 'none';

      document.addEventListener('mousemove', onMouseMove);
      document.addEventListener('mouseup', onMouseUp);

      event.preventDefault();
    });
  }

  function renderBreakpointPanel(settings) {
    removeBreakpointPanel();

    if (window.self !== window.top) return;
    if (!isBreakpointOverrideEnabled(settings)) return;

    const activeValue = getBreakpointValue(settings);

    const panel = document.createElement('div');
    panel.id = BREAKPOINT_PANEL_ID;

    const presetsHtml = BREAKPOINT_PRESETS.map(function (preset, index) {
      const classes = [
        'sqp-breakpoint-preset',
        preset.warn ? 'sqp-breakpoint-preset--warn' : '',
        preset.px === activeValue ? 'active' : ''
      ].filter(Boolean).join(' ');

      return `
        <button class="${classes}" data-breakpoint-preset-index="${index}">
          <span class="sqp-breakpoint-preset-name">${preset.label}</span>
          <span class="sqp-breakpoint-preset-px">${preset.px}px</span>
        </button>
      `;
    }).join('');

    panel.innerHTML = `
      <div class="sqp-breakpoint-panel">
        <div class="sqp-breakpoint-drag-handle" title="Drag panel">
          <span class="sqp-breakpoint-drag-dots" aria-hidden="true">⋮⋮</span>
          <span class="sqp-breakpoint-drag-label">Breakpoint Settings</span>
          <button class="sqp-breakpoint-fold-toggle" type="button" aria-expanded="true" title="Collapse settings">−</button>
        </div>

        <div class="sqp-breakpoint-content">
          <div class="sqp-breakpoint-header">
            <span class="sqp-breakpoint-title">Breakpoint Override</span>
            <span class="sqp-breakpoint-subtitle">Apply editor breakpoint and switch mobile preview</span>
          </div>

          <div class="sqp-breakpoint-presets">${presetsHtml}</div>

          <div class="sqp-breakpoint-manual-row">
            <input type="range" class="sqp-breakpoint-slider" min="1" max="5000" step="1">
            <input type="number" class="sqp-breakpoint-manual" min="1" max="5000">
            <span class="sqp-breakpoint-unit">px</span>
          </div>

          <div class="sqp-breakpoint-warning">
            Values above 749px are allowed, but Squarespace may render desktop grid behavior.
          </div>

          <div class="sqp-breakpoint-actions">
            <button class="sqp-breakpoint-reset" type="button">Reset to Desktop Default</button>
            <button class="sqp-breakpoint-apply" type="button">Apply &amp; Switch to Mobile View</button>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(panel);

    const sliderEl = panel.querySelector('.sqp-breakpoint-slider');
    const manualEl = panel.querySelector('.sqp-breakpoint-manual');
    const warningEl = panel.querySelector('.sqp-breakpoint-warning');
    const applyBtn = panel.querySelector('.sqp-breakpoint-apply');
    const resetBtn = panel.querySelector('.sqp-breakpoint-reset');
    const foldToggleBtn = panel.querySelector('.sqp-breakpoint-fold-toggle');

    function syncControls(value) {
      const sanitized = sanitizeBreakpoint(value);
      sliderEl.value = String(sanitized);
      manualEl.value = String(sanitized);
      warningEl.classList.toggle('show', sanitized > 749);

      panel.querySelectorAll('.sqp-breakpoint-preset').forEach(function (button, index) {
        const preset = BREAKPOINT_PRESETS[index];
        button.classList.toggle('active', !!preset && preset.px === sanitized);
      });

      return sanitized;
    }

    function setCollapsedState(isCollapsed) {
      panel.classList.toggle('sqp-breakpoint-panel--collapsed', isCollapsed);
      foldToggleBtn.textContent = isCollapsed ? '+' : '−';
      foldToggleBtn.setAttribute('aria-expanded', String(!isCollapsed));
      foldToggleBtn.title = isCollapsed ? 'Expand settings' : 'Collapse settings';
    }

    setCollapsedState(isBreakpointPanelCollapsed(settings));
    applySavedBreakpointPanelPosition(panel, settings);
    clampBreakpointPanelToViewport(panel);
    setupBreakpointPanelDrag(panel);
    syncControls(activeValue);

    panel.querySelectorAll('[data-breakpoint-preset-index]').forEach(function (button) {
      button.addEventListener('click', function () {
        const presetIndex = Number(this.dataset.breakpointPresetIndex);
        const preset = BREAKPOINT_PRESETS[presetIndex];
        if (!preset) return;
        syncControls(preset.px);
      });
    });

    sliderEl.addEventListener('input', function () {
      syncControls(this.value);
    });

    manualEl.addEventListener('input', function () {
      syncControls(this.value);
    });

    foldToggleBtn.addEventListener('click', async function (event) {
      event.stopPropagation();
      const isCollapsed = !panel.classList.contains('sqp-breakpoint-panel--collapsed');
      setCollapsedState(isCollapsed);
      clampBreakpointPanelToViewport(panel);

      const current = await SqpStorage.get();
      if (!isBreakpointOverrideEnabled(current)) return;

      await SqpStorage.set({
        breakpointOverride: {
          panelCollapsed: isCollapsed
        }
      });
    });

    applyBtn.addEventListener('click', async function () {
      const current = await SqpStorage.get();
      if (!isBreakpointOverrideEnabled(current)) return;

      const value = syncControls(manualEl.value);

      await SqpStorage.set({
        breakpointOverride: {
          value,
          applyNonce: Date.now(),
          active: true
        }
      });

      applyBtn.textContent = '✓ Applied!';
      applyBtn.classList.add('success');
      setTimeout(function () {
        if (!document.body.contains(applyBtn)) return;
        applyBtn.textContent = 'Apply & Switch to Mobile View';
        applyBtn.classList.remove('success');
      }, 1200);
    });

    resetBtn.addEventListener('click', async function () {
      const current = await SqpStorage.get();
      if (!isBreakpointOverrideEnabled(current)) return;

      await SqpStorage.set({
        breakpointOverride: {
          value: 749,
          applyNonce: 0,
          active: false
        }
      });

      syncControls(749);
      switchToDesktopMode();

      resetBtn.textContent = '✓ Reset!';
      resetBtn.classList.add('success');
      setTimeout(function () {
        if (!document.body.contains(resetBtn)) return;
        resetBtn.textContent = 'Reset to Desktop Default';
        resetBtn.classList.remove('success');
      }, 1200);
    });
  }

  // ── Bar Rendering ───────────────────────────────────────

  let currentSettings = null;

  function setupDraggable(bar) {
    const handle = bar.querySelector('.sqp-bar-handle');
    let isDragging = false;
    let startX, startY, startLeft, startBottom;

    // Create a transparent overlay to catch mouse moves over iframes
    const overlay = document.createElement('div');
    overlay.style.position = 'fixed';
    overlay.style.inset = '0';
    overlay.style.zIndex = '999998';
    overlay.style.display = 'none';
    overlay.style.cursor = 'grabbing';
    document.body.appendChild(overlay);

    const onMouseMove = (e) => {
      if (!isDragging) return;

      const deltaX = e.clientX - startX;
      const deltaY = startY - e.clientY;

      bar.style.left = `${startLeft + deltaX}px`;
      bar.style.bottom = `${startBottom + deltaY}px`;
    };

    const onMouseUp = async () => {
      if (!isDragging) return;
      isDragging = false;
      
      overlay.style.display = 'none';
      document.body.style.userSelect = '';
      
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);

      const rect = bar.getBoundingClientRect();
      const position = {
        bottom: Math.round(window.innerHeight - rect.bottom),
        left: Math.round(rect.left),
        isCentered: false
      };

      if (currentSettings) {
        currentSettings.shortcutBar.position = position;
        await SqpStorage.set({ shortcutBar: currentSettings.shortcutBar });
      }
    };

    handle.addEventListener('mousedown', (e) => {
      isDragging = true;
      startX = e.clientX;
      startY = e.clientY;

      const rect = bar.getBoundingClientRect();
      startLeft = rect.left;
      startBottom = window.innerHeight - rect.bottom;

      bar.classList.remove('sqp-bar--centered');
      bar.style.transform = 'none';
      bar.style.left = `${startLeft}px`;
      bar.style.bottom = `${startBottom}px`;
      bar.style.top = 'auto';

      overlay.style.display = 'block';
      document.body.style.userSelect = 'none';

      document.addEventListener('mousemove', onMouseMove);
      document.addEventListener('mouseup', onMouseUp);

      e.preventDefault();
    });
  }

  function renderBar(settings) {
    currentSettings = settings;
    const existing = document.getElementById('sqp-shortcut-bar');
    if (existing) existing.remove();

    if (!settings.features.shortcutBar) return;

    const barSettings = settings.shortcutBar;
    const bar = document.createElement('div');
    bar.id = 'sqp-shortcut-bar';

    // Apply saved position
    const pos = barSettings.position || { bottom: 24, left: 50, isCentered: true };
    if (pos.isCentered) {
      bar.classList.add('sqp-bar--centered');
    } else {
      bar.style.bottom = `${pos.bottom}px`;
      bar.style.left = `${pos.left}px`;
      bar.style.transform = 'none';
    }

    // Build buttons
    const buttonsHtml = BUILTIN_SHORTCUTS
      .filter((s) => barSettings.builtinToggles[s.id])
      .map((s) => {
        const divider = s.id === 'pages' ? '<div class="sqp-bar-divider"></div>' : '';
        return `${divider}<button class="sqp-bar-btn" data-target="${s.id}" title="${s.label}">
            <span class="sqp-bar-btn-icon">${ICONS[s.icon]}</span>
            <span class="sqp-bar-btn-label">${s.label}</span>
          </button>`;
      })
      .join('');

    // Custom shortcut buttons
    const customHtml = (barSettings.customShortcuts || [])
      .map(
        (cs) =>
          `<button class="sqp-bar-btn sqp-bar-btn--custom" data-custom-id="${cs.id}" title="${cs.label}">
            <span class="sqp-bar-btn-icon">${ICONS.custom}</span>
            <span class="sqp-bar-btn-label">${cs.label}</span>
          </button>`
      )
      .join('');

    bar.innerHTML = `
      <div class="sqp-bar-inner">
        <div class="sqp-bar-handle">
          ${ICONS.drag}
        </div>
        ${buttonsHtml}
        ${customHtml}
        <div class="sqp-bar-divider"></div>
        <button class="sqp-bar-btn sqp-bar-btn--gear" data-action="settings" title="Settings">
          <span class="sqp-bar-btn-icon">${ICONS.gear}</span>
        </button>
      </div>
    `;

    document.body.appendChild(bar);

    setupDraggable(bar);

    // Delegated click handler
    bar.addEventListener('click', async function (e) {
      const btn = e.target.closest('[data-target]');
      if (btn) {
        btn.classList.add('sqp-bar-btn--active');
        await navigateTo(btn.dataset.target);
        setTimeout(() => btn.classList.remove('sqp-bar-btn--active'), 300);
        return;
      }

      const customBtn = e.target.closest('[data-custom-id]');
      if (customBtn) {
        const cs = barSettings.customShortcuts.find(
          (c) => c.id === customBtn.dataset.customId
        );
        if (cs && cs.steps) {
          customBtn.classList.add('sqp-bar-btn--active');
          await navigateTo(cs.steps);
          setTimeout(
            () => customBtn.classList.remove('sqp-bar-btn--active'),
            300
          );
        }
        return;
      }

      const settingsBtn = e.target.closest('[data-action="settings"]');
      if (settingsBtn) {
        toggleSettingsOverlay(settings);
      }
    });
  }

  // ── Settings Overlay ────────────────────────────────────

  function toggleSettingsOverlay(settings) {
    const existing = document.getElementById('sqp-settings-overlay');
    if (existing) {
      existing.remove();
      return;
    }
    openSettingsOverlay(settings);
  }

  function openSettingsOverlay(settings) {
    const barSettings = settings.shortcutBar;
    const overlay = document.createElement('div');
    overlay.id = 'sqp-settings-overlay';

    const toggleRows = BUILTIN_SHORTCUTS.map(
      (s) => `
      <div class="sqp-settings-row">
        <span class="sqp-settings-row-label">${s.label}</span>
        <label class="sqp-toggle">
          <input type="checkbox" data-builtin="${s.id}" ${barSettings.builtinToggles[s.id] ? 'checked' : ''}>
          <span class="sqp-toggle-slider"></span>
        </label>
      </div>
    `
    ).join('');

    const customRows = (barSettings.customShortcuts || [])
      .map(
        (cs) => `
      <div class="sqp-settings-row sqp-settings-row--custom" data-delete-id="${cs.id}">
        <div class="sqp-settings-custom-info">
          <span class="sqp-settings-row-label">${cs.label}</span>
          <span class="sqp-settings-row-sub">${cs.steps.join(' > ')}</span>
        </div>
        <button class="sqp-settings-delete" title="Remove">${ICONS.trash}</button>
      </div>
    `
      )
      .join('');

    overlay.innerHTML = `
      <div class="sqp-settings-backdrop"></div>
      <div class="sqp-settings-panel">
        <div class="sqp-settings-header">
          <h2>Shortcut Bar Settings</h2>
          <button class="sqp-settings-close" title="Close">${ICONS.close}</button>
        </div>

        <div class="sqp-settings-section">
          <h3>Default Shortcuts</h3>
          ${toggleRows}
        </div>

        <div class="sqp-settings-section">
          <h3>Custom Shortcuts</h3>
          ${customRows || '<p class="sqp-settings-empty">No custom shortcuts yet.</p>'}
          <div class="sqp-settings-add">
            <input type="text" class="sqp-input" id="sqp-add-label" placeholder="Label (e.g. SEO)">
            <input type="text" class="sqp-input" id="sqp-add-steps" placeholder="Nav steps (e.g. Website > SEO)">
            <button class="sqp-btn-add" id="sqp-btn-add-shortcut">
              ${ICONS.plus} Add
            </button>
          </div>
          <p class="sqp-settings-hint">Enter the link text chain separated by " > ".</p>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);

    // Close handlers
    overlay.querySelector('.sqp-settings-backdrop').addEventListener('click', () => overlay.remove());
    overlay.querySelector('.sqp-settings-close').addEventListener('click', () => overlay.remove());

    // Builtin toggle handlers
    overlay.querySelectorAll('[data-builtin]').forEach((input) => {
      input.addEventListener('change', async function () {
        const id = this.dataset.builtin;
        const checked = this.checked;
        const current = await SqpStorage.get();
        current.shortcutBar.builtinToggles[id] = checked;
        await SqpStorage.set({ shortcutBar: current.shortcutBar });
      });
    });

    // Delete custom shortcut
    overlay.querySelectorAll('.sqp-settings-delete').forEach((btn) => {
      btn.addEventListener('click', async function () {
        const row = this.closest('[data-delete-id]');
        const deleteId = row.dataset.deleteId;
        const current = await SqpStorage.get();
        current.shortcutBar.customShortcuts = current.shortcutBar.customShortcuts.filter(
          (cs) => cs.id !== deleteId
        );
        await SqpStorage.set({ shortcutBar: current.shortcutBar });
      });
    });

    // Add custom shortcut
    overlay.querySelector('#sqp-btn-add-shortcut').addEventListener('click', async function () {
      const labelInput = overlay.querySelector('#sqp-add-label');
      const stepsInput = overlay.querySelector('#sqp-add-steps');
      const label = labelInput.value.trim();
      const stepsRaw = stepsInput.value.trim();

      if (!label || !stepsRaw) return;

      const steps = stepsRaw.split('>').map((s) => s.trim()).filter(Boolean);
      if (steps.length === 0) return;

      const current = await SqpStorage.get();
      current.shortcutBar.customShortcuts.push({
        id: 'custom_' + Date.now(),
        label: label,
        steps: steps
      });
      await SqpStorage.set({ shortcutBar: current.shortcutBar });
    });
  }

  // ── Feature Registration ────────────────────────────────

  SqpFeatures.register({
    id: 'shortcutBar',
    label: 'Shortcut Bar',
    description: 'Floating navigation shortcuts in the config panel',
    init: function (settings) {
      renderBar(settings);
    },
    destroy: function () {
      const bar = document.getElementById('sqp-shortcut-bar');
      if (bar) bar.remove();
      const overlay = document.getElementById('sqp-settings-overlay');
      if (overlay) overlay.remove();
      removeBreakpointPanel();
    }
  });

  // ── Bootstrap ───────────────────────────────────────────

  async function bootstrap() {
    const settings = await SqpStorage.get();
    await SqpFeatures.initAll(settings);
    renderBreakpointPanel(settings);

    // React to storage changes (popup toggles, settings changes)
    SqpStorage.onChanged(async function () {
      const wasOverlayOpen = !!document.getElementById('sqp-settings-overlay');
      const updated = await SqpStorage.get();

      // Re-render bar with updated settings
      const feature = SqpFeatures.getAll().find((f) => f.id === 'shortcutBar');
      if (feature) {
        feature.destroy();
        if (updated.features.shortcutBar) {
          await feature.init(updated);
        }
      }

      renderBreakpointPanel(updated);

      // Re-open settings overlay if it was open
      if (wasOverlayOpen && updated.features.shortcutBar) {
        openSettingsOverlay(updated);
      }
    });

    // Resume navigation after save-reload from CSS/Injection sub-panel
    const pendingNav = sessionStorage.getItem('sqp_pending_nav');
    if (pendingNav) {
      sessionStorage.removeItem('sqp_pending_nav');
      await wait(300);
      await navigateTo(JSON.parse(pendingNav));
    }
  }

  bootstrap();
})();
