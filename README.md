# Squarespace Pro ++ by Rumman

Power tools for Squarespace — shortcuts, navigation, and more.

A Chrome extension designed to supercharge your Squarespace design workflow with floating shortcuts and responsive design testing tools.

## Features

### 🚀 Shortcut Bar
A floating navigation bar in the Squarespace config panel providing one-click access to:
- **Edit** — Jump to the page editor
- **Save** — Save changes from anywhere
- **Pages** — Navigate to Pages section
- **Custom CSS** — Access Custom CSS panel
- **Code Injection** — Quick access to Code Injection
- **Site Styles** — Go to Site Styles
- **Custom Shortcuts** — Create your own navigation shortcuts (e.g., Website > SEO)

**Features:**
- Draggable positioning (saves position preference)
- Toggle shortcuts on/off in settings
- Create custom shortcuts with dot notation (e.g., "Website > SEO")
- Intelligent unsaved state handling — automatically saves before navigating

### 📱 Breakpoint Override
Test your site at different responsive breakpoints without leaving the editor:
- **Preset Breakpoints:**
  - iPad (1024px)
  - Tablet (700px)
  - iPhone (428px)
  - Mobile (375px)
  - Small Mobile (320px)
- **Custom Breakpoints** — Enter any pixel value
- **Auto-Switch** — Automatically switches to mobile preview mode when applying
- **Reset** — Return to desktop default (749px)
- **Draggable Panel** — Move anywhere on screen (position saved)
- **Collapsible** — Minimize when not in use

## Installation

1. Clone or download this repository
2. Open Chrome and navigate to `chrome://extensions/`
3. Enable **Developer mode** (top right)
4. Click **Load unpacked** and select this directory
5. The extension will appear in your Chrome toolbar

## Usage

### Shortcut Bar
1. Go to any Squarespace config page (e.g., `/config/pages`)
2. The floating shortcut bar appears at the bottom
3. Click the gear icon (⚙️) to open Settings
4. Toggle shortcuts on/off or add custom ones
5. Drag the bar by the handle (⋮⋮) to reposition

### Creating Custom Shortcuts
1. Open Shortcut Bar Settings (gear icon)
2. In "Custom Shortcuts" section, enter:
   - **Label** — What the button will show (e.g., "SEO")
   - **Nav steps** — Link text chain separated by " > " (e.g., "Website > SEO")
3. Click **Add** and your custom shortcut appears
4. Remove shortcuts with the trash icon

### Breakpoint Override
1. Enable "Breakpoint Override" in the popup menu (extension icon)
2. The breakpoint panel appears in the top-right of the editor
3. Click a preset or enter a custom value
4. Click **Apply & Switch to Mobile View** to test
5. Use **Reset to Desktop Default** to return to normal

## Project Structure

```
├── manifest.json              # Chrome extension manifest
├── icons/                     # Extension icons (16x, 32x, 48x, 128x)
├── popup/
│   ├── popup.html            # Extension popup UI
│   ├── popup.css             # Popup styling
│   └── popup.js              # Popup feature toggles
├── content/
│   ├── content.js            # Main extension logic (shortcuts, breakpoint override)
│   ├── content.css           # Content script styling
│   └── breakpoint.js         # Responsive breakpoint testing
└── lib/
    ├── features.js           # Feature registration system
    └── storage.js            # Chrome storage API wrapper
```

## Technical Details

### How It Works
- **Content Scripts** — Inject into Squarespace config pages to add shortcuts and breakpoint controls
- **Chrome Storage API** — Persists user settings (positions, toggle states, custom shortcuts)
- **Event Delegation** — Efficient button handling with delegated click listeners
- **Intelligent Navigation** — Detects page state and handles unsaved changes automatically

### Permissions
- `storage` — Saves user preferences and settings

### Content Scripts
- Runs on `*://*.squarespace.com/config/*` for the shortcut bar and settings
- Runs on all `*://*.squarespace.com/*` pages for breakpoint detection

## Requirements
- Chrome 90+
- Squarespace website access

## Development

### Building
No build process required — modify files directly and reload the extension in `chrome://extensions/`.

### Debugging
- Open Chrome DevTools on any Squarespace page with the extension active
- View console logs with `[SQP++]` prefix for extension messages

## Version
v1.0.0

## License
Created by Rumman

---

**Tips & Tricks:**
- Save your frequently used nav paths as custom shortcuts
- Use the Breakpoint Override while editing to catch mobile design issues early
- Drag the shortcut bar to keep it out of the way while editing
- Custom shortcuts are synced across all your Squarespace sites
