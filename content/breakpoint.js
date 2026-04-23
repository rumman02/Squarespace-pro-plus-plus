(function () {
  'use strict';

  const STYLE_ID = 'sqp-breakpoint-override-style';
  const PHONE_TAB_SELECTOR = '[aria-controls="phone-tab"]';
  const DESKTOP_TAB_SELECTOR = '[aria-controls="desktop-tab"]';
  const ACTIVE_PHONE_TAB_SELECTOR = '[aria-controls="phone-tab"][aria-selected="true"]';
  const PREVIEW_VIEWPORT_SELECTOR = '.preview-viewport';

  let lastApplyNonce = 0;
  let iframeSyncCleanup = null;

  function isBreakpointEnabled(settings) {
    return !!(settings && settings.features && settings.features.breakpointOverride);
  }

  function isBreakpointActive(settings) {
    return settings?.breakpointOverride?.active !== false;
  }

  function getBreakpointValue(settings) {
    const value = Number(settings?.breakpointOverride?.value);
    return Number.isFinite(value) && value > 0 ? value : 749;
  }

  function getApplyNonce(settings) {
    const value = Number(settings?.breakpointOverride?.applyNonce);
    return Number.isFinite(value) ? value : 0;
  }

  function ensureStyleNode() {
    let style = document.getElementById(STYLE_ID);
    if (!style) {
      style = document.createElement('style');
      style.id = STYLE_ID;
      (document.head || document.documentElement).appendChild(style);
    }
    return style;
  }

  function applyBreakpoint(value) {
    const style = ensureStyleNode();
    style.textContent = `html { --sqs-edit-mode-breakpoint: ${value}px !important; }`;
  }

  function clearBreakpoint() {
    const style = document.getElementById(STYLE_ID);
    if (style) style.remove();
  }

  function switchToMobileMode() {
    if (window.self !== window.top) return;
    const phoneTab = document.querySelector(PHONE_TAB_SELECTOR);
    if (phoneTab) phoneTab.click();
  }

  function setupIframeSync() {
    if (window.self === window.top) return null;

    let topDoc;
    try {
      topDoc = window.top.document;
    } catch (_err) {
      return null;
    }

    const html = document.documentElement;
    const previewViewport = topDoc.querySelector(PREVIEW_VIEWPORT_SELECTOR);
    const previewContainer = previewViewport && previewViewport.parentElement;
    const phoneTab = topDoc.querySelector(PHONE_TAB_SELECTOR);
    const desktopTab = topDoc.querySelector(DESKTOP_TAB_SELECTOR);

    if (!html || !previewContainer || !phoneTab || !desktopTab) return null;

    function syncMobileWidth() {
      const styles = window.getComputedStyle(html);
      const breakpoint = styles.getPropertyValue('--sqs-edit-mode-breakpoint');
      if (!breakpoint) return;

      previewContainer.style.width = breakpoint;
      window.setTimeout(function () {
        const topHtml = topDoc.querySelector('html');
        if (!topHtml) return;
        topHtml.style.setProperty('--frame-width', breakpoint);
        topHtml.style.setProperty('--wm-frame-width', breakpoint);
      }, 501);
    }

    function syncDesktopWidth() {
      previewContainer.style.width = '100%';
      window.setTimeout(function () {
        const topHtml = topDoc.querySelector('html');
        if (!topHtml) return;
        const width = window.self.innerWidth + 'px';
        topHtml.style.setProperty('--frame-width', width);
        topHtml.style.setProperty('--wm-frame-width', width);
      }, 501);
    }

    let observer = null;
    if (document.body) {
      observer = new MutationObserver(function (mutations) {
        for (const mutation of mutations) {
          if (mutation.type !== 'attributes') continue;

          const target = mutation.target;
          const isEditModeTarget =
            target.classList?.contains('sqs-edit-mode-active') ||
            (target.id === 'footer-sections' && target.dataset?.isEditing === 'true');

          if (!isEditModeTarget) continue;
          if (topDoc.querySelector(ACTIVE_PHONE_TAB_SELECTOR)) {
            syncMobileWidth();
          }
        }
      });

      observer.observe(document.body, { attributes: true });

      const footerSections = document.getElementById('footer-sections');
      if (footerSections) {
        observer.observe(footerSections, { attributes: true });
      }
    }

    phoneTab.addEventListener('click', syncMobileWidth);
    desktopTab.addEventListener('click', syncDesktopWidth);

    return function cleanup() {
      phoneTab.removeEventListener('click', syncMobileWidth);
      desktopTab.removeEventListener('click', syncDesktopWidth);
      if (observer) observer.disconnect();
    };
  }

  function startIframeSync() {
    if (iframeSyncCleanup || window.self === window.top) return;
    iframeSyncCleanup = setupIframeSync();
  }

  function stopIframeSync() {
    if (!iframeSyncCleanup) return;
    iframeSyncCleanup();
    iframeSyncCleanup = null;
  }

  function applyFromSettings(settings) {
    if (!isBreakpointEnabled(settings) || !isBreakpointActive(settings)) {
      clearBreakpoint();
      stopIframeSync();
      return;
    }

    applyBreakpoint(getBreakpointValue(settings));
    startIframeSync();
  }

  async function bootstrap() {
    try {
      const initial = await SqpStorage.get();
      lastApplyNonce = getApplyNonce(initial);
      applyFromSettings(initial);
    } catch (err) {
      console.warn('[SQP++] Breakpoint bootstrap failed:', err);
    }

    SqpStorage.onChanged(async function () {
      try {
        const settings = await SqpStorage.get();
        const prevNonce = lastApplyNonce;
        const nextNonce = getApplyNonce(settings);

        lastApplyNonce = nextNonce;
        applyFromSettings(settings);

        if (
          window.self === window.top &&
          isBreakpointEnabled(settings) &&
          isBreakpointActive(settings) &&
          nextNonce &&
          nextNonce !== prevNonce
        ) {
          setTimeout(switchToMobileMode, 100);
        }
      } catch (err) {
        console.warn('[SQP++] Breakpoint update failed:', err);
      }
    });
  }

  bootstrap();
})();
