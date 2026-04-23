(function () {
  'use strict';

  const FEATURES = [
    {
      id: 'shortcutBar',
      label: 'Shortcut Bar',
      description: 'Floating navigation shortcuts in the config panel'
    },
    {
      id: 'breakpointOverride',
      label: 'Breakpoint Override',
      description: 'Set editor breakpoint and switch to mobile preview'
    }
  ];

  async function render() {
    const settings = await SqpStorage.get();
    const container = document.getElementById('sqp-features-list');

    container.innerHTML = FEATURES.map(
      (f) => `
      <div class="sqp-popup-feature">
        <div class="sqp-popup-feature-info">
          <span class="sqp-popup-feature-name">${f.label}</span>
          <span class="sqp-popup-feature-desc">${f.description}</span>
        </div>
        <label class="sqp-toggle">
          <input type="checkbox" data-feature="${f.id}" ${settings.features[f.id] ? 'checked' : ''}>
          <span class="sqp-toggle-slider"></span>
        </label>
      </div>
    `
    ).join('');

    container.querySelectorAll('[data-feature]').forEach(function (input) {
      input.addEventListener('change', async function () {
        const id = this.dataset.feature;
        const current = await SqpStorage.get();
        current.features[id] = this.checked;
        await SqpStorage.set({ features: current.features });
      });
    });
  }

  render();
})();
