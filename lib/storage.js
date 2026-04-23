(function () {
  'use strict';

  const DEFAULTS = {
    features: {
      shortcutBar: true,
      breakpointOverride: false
    },
    shortcutBar: {
      builtinToggles: {
        edit: true,
        save: true,
        pages: true,
        customCss: true,
        codeInjection: true,
        siteStyles: true
      },
      customShortcuts: [],
      position: { bottom: 24, left: 50, isCentered: true }
    },
    breakpointOverride: {
      value: 749,
      applyNonce: 0,
      active: true
    }
  };

  function deepMerge(target, source) {
    const result = Object.assign({}, target);
    for (const key of Object.keys(source)) {
      if (
        source[key] &&
        typeof source[key] === 'object' &&
        !Array.isArray(source[key]) &&
        target[key] &&
        typeof target[key] === 'object' &&
        !Array.isArray(target[key])
      ) {
        result[key] = deepMerge(target[key], source[key]);
      } else {
        result[key] = source[key];
      }
    }
    return result;
  }

  window.SqpStorage = {
    async get() {
      const stored = await chrome.storage.sync.get(null);
      return deepMerge(DEFAULTS, stored);
    },

    async set(partial) {
      const current = await this.get();
      const merged = deepMerge(current, partial);
      await chrome.storage.sync.set(merged);
    },

    onChanged(callback) {
      chrome.storage.onChanged.addListener(function (changes, area) {
        if (area === 'sync') {
          callback(changes);
        }
      });
    }
  };
})();
