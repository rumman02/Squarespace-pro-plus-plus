(function () {
  'use strict';

  const registry = {};

  window.SqpFeatures = {
    register(featureDef) {
      registry[featureDef.id] = featureDef;
    },

    async initAll(settings) {
      for (const id of Object.keys(registry)) {
        if (settings.features[id]) {
          try {
            await registry[id].init(settings);
          } catch (e) {
            console.warn('[SQP++] Failed to init feature:', id, e);
          }
        }
      }
    },

    async toggle(id, enabled, settings) {
      const feature = registry[id];
      if (!feature) return;
      try {
        feature.destroy();
      } catch (e) { /* already destroyed */ }
      if (enabled) {
        try {
          await feature.init(settings);
        } catch (e) {
          console.warn('[SQP++] Failed to init feature:', id, e);
        }
      }
    },

    getAll() {
      return Object.values(registry);
    }
  };
})();
