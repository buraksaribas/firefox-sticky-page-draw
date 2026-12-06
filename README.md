# Sticky Page Draw

Draw directly on any web page with annotations that stay attached to the page while scrolling.

Sticky Page Draw transforms any website into a lightweight drawing canvas, making it easy to highlight information, leave visual notes, create tutorials, review designs, or provide feedback without taking screenshots.

## Features

- Freehand drawing (mouse, touch, and stylus support) with live brush size cursor
- Eraser tool
- Arrow tool (hold **Shift** to snap angles in 15° increments)
- Rectangle & Ellipse tools (hold **Shift** for squares & circles)
- Modern frosted-glass floating dock (draggable anywhere on screen; double-click grip to recenter)
- Brush popover with live stroke preview, quick size presets (`2px`, `4px`, `8px`, `16px`), and fine-tuned size & opacity sliders
- Multiple colors + custom color picker
- Undo, Redo, show/hide drawings toggle, and clear all
- Crisp HiDPI / Retina rendering
- Keyboard shortcuts & instant custom tooltips
- Drawings stay visible and aligned with page content even after exiting drawing mode
- Shadow DOM isolated toolbar (unaffected by page styles)
- Lightweight, fast, and injected on-demand only when clicked
- No tracking, analytics, or data collection

## Installation

### Firefox Add-on

Install from Mozilla Add-ons:

[Sticky Page Draw on Firefox Add-ons](https://addons.mozilla.org/tr/firefox/addon/sticky-page-draw)

### Development

Open Firefox and navigate to:

```text
about:debugging#/runtime/this-firefox
```

Then:

1. Click **This Firefox**
2. Click **Load Temporary Add-on**
3. Select `manifest.json`

## Usage

1. Click the extension icon to activate drawing mode.
2. Choose a drawing tool from the floating toolbar.
3. Draw directly on the page (hold **Shift** for squares, circles, or snapped arrows).
4. Use colors, opacity, and size controls to customize annotations.
5. Press **Esc** (or click the extension icon again) to exit drawing mode — your annotations remain visible on the page while you scroll and interact normally.

## Keyboard Shortcuts

| Shortcut                              | Action                       |
| ------------------------------------- | ---------------------------- |
| P                                     | Pen                          |
| E                                     | Eraser                       |
| A                                     | Arrow                        |
| R                                     | Rectangle                    |
| O                                     | Ellipse                      |
| `[` / `]`                             | Decrease / Increase size     |
| H                                     | Show / Hide drawings         |
| Shift (while drawing shapes)          | Square / Circle / Snap angle |
| Ctrl / Cmd + Z                        | Undo                         |
| Ctrl + Y / Ctrl+Shift+Z / Cmd+Shift+Z | Redo                         |
| Esc                                   | Close popover / Exit mode    |

## Permissions

Sticky Page Draw requires access to web pages in order to display the drawing canvas and toolbar on top of page content.

No browsing history, personal information, or drawing data is collected or transmitted.

## Privacy

All drawings remain local to your browser session.

Sticky Page Draw:

- Does not collect user data
- Does not send information to external servers
- Does not use analytics or tracking
- Does not require an account

## Contributing

Issues, feature requests, and pull requests are welcome.

## License

MIT License
