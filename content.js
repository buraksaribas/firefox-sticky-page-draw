(function () {
  if (window.__pageDrawInit) return;
  window.__pageDrawInit = true;

  // Constants

  const TOOL_IDS = ["pen", "eraser", "arrow", "rect", "ellipse"];

  const TOOL_KEYS = {
    p: "pen",
    e: "eraser",
    a: "arrow",
    r: "rect",
    o: "ellipse",
  };

  const COLOR_SWATCHES = [
    { hex: "#ef4444", name: "Red" },
    { hex: "#f97316", name: "Orange" },
    { hex: "#facc15", name: "Yellow" },
    { hex: "#22c55e", name: "Green" },
    { hex: "#38bdf8", name: "Sky" },
    { hex: "#a855f7", name: "Purple" },
    { hex: "#ffffff", name: "White" },
    { hex: "#18181b", name: "Ink" },
  ];

  const SIZE_PRESETS = [2, 4, 8, 16];

  const SVG_NS = "http://www.w3.org/2000/svg";

  const TOOL_ICONS = {
    grip: [
      ["circle", { cx: "9", cy: "6", r: "1.3", fill: "currentColor", stroke: "none" }],
      ["circle", { cx: "15", cy: "6", r: "1.3", fill: "currentColor", stroke: "none" }],
      ["circle", { cx: "9", cy: "12", r: "1.3", fill: "currentColor", stroke: "none" }],
      ["circle", { cx: "15", cy: "12", r: "1.3", fill: "currentColor", stroke: "none" }],
      ["circle", { cx: "9", cy: "18", r: "1.3", fill: "currentColor", stroke: "none" }],
      ["circle", { cx: "15", cy: "18", r: "1.3", fill: "currentColor", stroke: "none" }],
    ],
    pen: [
      ["path", { d: "M12 20h9" }],
      ["path", { d: "M16.5 3.5a2.12 2.12 0 013 3L7 19l-4 1 1-4Z" }],
    ],
    eraser: [
      ["path", { d: "M20 20H7L3 16l11-11 7 7-1 8z" }],
      ["path", { d: "M6.5 12.5l5 5" }],
    ],
    arrow: [
      ["line", { x1: "5", y1: "19", x2: "19", y2: "5" }],
      ["polyline", { points: "9 5 19 5 19 15" }],
    ],
    rect: [["rect", { x: "3", y: "4", width: "18", height: "16", rx: "2.5" }]],
    ellipse: [["ellipse", { cx: "12", cy: "12", rx: "9.5", ry: "6.5" }]],
    undo: [
      ["polyline", { points: "9 14 4 9 9 4" }],
      ["path", { d: "M20 20v-7a4 4 0 00-4-4H4" }],
    ],
    redo: [
      ["polyline", { points: "15 14 20 9 15 4" }],
      ["path", { d: "M4 20v-7a4 4 0 014-4h12" }],
    ],
    eye: [
      ["path", { d: "M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z" }],
      ["circle", { cx: "12", cy: "12", r: "3" }],
    ],
    eyeOff: [
      ["path", { d: "M17.94 17.94A10.94 10.94 0 0112 19c-6.4 0-10-7-10-7a21.8 21.8 0 015.06-5.94" }],
      ["path", { d: "M9.9 4.24A10.94 10.94 0 0112 5c6.4 0 10 7 10 7a21.8 21.8 0 01-2.16 3.19" }],
      ["line", { x1: "2", y1: "2", x2: "22", y2: "22" }],
    ],
    clear: [
      ["polyline", { points: "3 6 5 6 21 6" }],
      ["path", { d: "M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" }],
      ["path", { d: "M10 11v6" }],
      ["path", { d: "M14 11v6" }],
    ],
    close: [
      ["line", { x1: "18", y1: "6", x2: "6", y2: "18" }],
      ["line", { x1: "6", y1: "6", x2: "18", y2: "18" }],
    ],
    collapse: [["polyline", { points: "15 18 9 12 15 6" }]],
    expand: [["polyline", { points: "9 6 15 12 9 18" }]],
  };

  const TOOLBAR_STYLES = `
    :host {
      all: initial;
      --pd-bg: rgba(17, 19, 27, 0.88);
      --pd-bg-elevated: rgba(24, 27, 38, 0.96);
      --pd-surface: rgba(255, 255, 255, 0.05);
      --pd-border: rgba(255, 255, 255, 0.1);
      --pd-border-strong: rgba(255, 255, 255, 0.18);
      --pd-text: rgba(248, 250, 252, 0.92);
      --pd-muted: rgba(203, 213, 225, 0.56);
      --pd-accent: #38bdf8;
      --pd-accent-soft: rgba(56, 189, 248, 0.18);
      --pd-accent-border: rgba(56, 189, 248, 0.45);
      --pd-danger: #f87171;
      --pd-danger-soft: rgba(248, 113, 113, 0.16);
      font-family: Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    }

    * {
      box-sizing: border-box;
    }

    /* Live brush cursor */
    .pd-cursor {
      position: fixed;
      top: 0;
      left: 0;
      pointer-events: none;
      border-radius: 50%;
      transform: translate(-50%, -50%);
      display: none;
      z-index: 1;
      will-change: transform, width, height;
    }
    .pd-cursor.pd-cursor-pen {
      border: 1.5px solid rgba(255, 255, 255, 0.9);
      box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.55);
    }
    .pd-cursor.pd-cursor-eraser {
      border: 1.5px dashed rgba(255, 255, 255, 0.95);
      box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.6);
      background: rgba(255, 255, 255, 0.08);
    }

    /* Dock wrapper */
    .pd-dock {
      position: fixed;
      bottom: max(20px, calc(env(safe-area-inset-bottom, 0px) + 12px));
      left: 50%;
      transform: translateX(-50%);
      max-width: calc(100vw - 16px);
      pointer-events: auto;
      z-index: 2;
      user-select: none;
      animation: pd-pop-in 180ms cubic-bezier(0.16, 1, 0.3, 1);
    }
    .pd-dock.pd-dragging {
      transition: none !important;
      cursor: grabbing;
    }

    @keyframes pd-pop-in {
      from {
        opacity: 0;
        transform: translateX(-50%) translateY(10px) scale(0.96);
      }
      to {
        opacity: 1;
        transform: translateX(-50%) translateY(0) scale(1);
      }
    }

    .pd-bar {
      position: relative;
      display: flex;
      flex-direction: row;
      align-items: center;
      gap: 4px;
      padding: 6px 8px;
      background: var(--pd-bg);
      border: 1px solid var(--pd-border);
      border-radius: 16px;
      box-shadow:
        0 16px 40px rgba(0, 0, 0, 0.48),
        0 2px 8px rgba(0, 0, 0, 0.32),
        0 1px 0 rgba(255, 255, 255, 0.08) inset;
      backdrop-filter: blur(24px) saturate(160%);
      -webkit-backdrop-filter: blur(24px) saturate(160%);
      white-space: nowrap;
    }

    .pd-body {
      display: flex;
      flex-direction: row;
      align-items: center;
      gap: 6px;
    }
    .pd-body.pd-collapsed {
      display: none;
    }

    /* Drag grip */
    .pd-grip {
      all: unset;
      display: flex;
      align-items: center;
      justify-content: center;
      width: 20px;
      height: 32px;
      border-radius: 8px;
      color: rgba(255, 255, 255, 0.32);
      cursor: grab;
      touch-action: none;
      flex-shrink: 0;
      transition: color 0.14s ease, background 0.14s ease;
    }
    .pd-grip:hover {
      color: rgba(255, 255, 255, 0.72);
      background: rgba(255, 255, 255, 0.05);
    }
    .pd-grip:active {
      cursor: grabbing;
    }

    /* Segmented group */
    .pd-group {
      display: flex;
      align-items: center;
      gap: 2px;
      padding: 2px;
      border-radius: 11px;
      background: var(--pd-surface);
      border: 1px solid rgba(255, 255, 255, 0.05);
    }

    .pd-sep {
      width: 1px;
      height: 22px;
      background: var(--pd-border);
      margin: 0 2px;
      flex-shrink: 0;
    }

    /* Icon buttons */
    .pd-btn {
      all: unset;
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
      width: 32px;
      height: 32px;
      border-radius: 9px;
      cursor: pointer;
      color: var(--pd-muted);
      background: transparent;
      border: 1px solid transparent;
      flex-shrink: 0;
      transition:
        background 0.14s ease,
        color 0.14s ease,
        border-color 0.14s ease,
        transform 0.1s ease;
    }
    .pd-btn:hover:not(:disabled):not(.pd-on) {
      background: rgba(255, 255, 255, 0.08);
      color: var(--pd-text);
    }
    .pd-btn:active:not(:disabled) {
      transform: scale(0.93);
    }
    .pd-btn.pd-on {
      background: var(--pd-accent-soft);
      color: #7dd3fc;
      border-color: var(--pd-accent-border);
      box-shadow: 0 0 12px rgba(56, 189, 248, 0.18);
    }
    .pd-btn.pd-danger:hover:not(:disabled) {
      background: var(--pd-danger-soft);
      color: var(--pd-danger);
      border-color: rgba(248, 113, 113, 0.35);
    }
    .pd-btn.pd-close {
      background: rgba(255, 255, 255, 0.06);
      color: var(--pd-text);
    }
    .pd-btn.pd-close:hover {
      background: rgba(255, 255, 255, 0.14);
    }
    .pd-btn:disabled {
      opacity: 0.28;
      cursor: default;
    }

    /* Custom tooltips */
    .pd-btn[data-tip]::after,
    .pd-brush-trigger[data-tip]::after,
    .pd-grip[data-tip]::after {
      content: attr(data-tip);
      position: absolute;
      bottom: calc(100% + 10px);
      left: 50%;
      transform: translateX(-50%) translateY(4px);
      padding: 5px 8px;
      border-radius: 7px;
      background: rgba(10, 12, 18, 0.96);
      border: 1px solid var(--pd-border-strong);
      color: var(--pd-text);
      font-size: 11px;
      font-weight: 500;
      letter-spacing: 0.01em;
      line-height: 1;
      white-space: nowrap;
      pointer-events: none;
      opacity: 0;
      transition: opacity 0.12s ease, transform 0.12s ease;
      box-shadow: 0 6px 18px rgba(0, 0, 0, 0.45);
      z-index: 10;
    }
    .pd-dock.pd-top-edge .pd-btn[data-tip]::after,
    .pd-dock.pd-top-edge .pd-brush-trigger[data-tip]::after,
    .pd-dock.pd-top-edge .pd-grip[data-tip]::after {
      bottom: auto;
      top: calc(100% + 10px);
      transform: translateX(-50%) translateY(-4px);
    }
    .pd-btn:hover:not(:disabled)[data-tip]::after,
    .pd-brush-trigger:hover[data-tip]::after,
    .pd-grip:hover[data-tip]::after {
      opacity: 1;
      transform: translateX(-50%) translateY(0);
    }

    /* Color swatches */
    .pd-colors {
      display: flex;
      align-items: center;
      gap: 5px;
      padding: 0 4px;
    }
    .pd-swatch {
      all: unset;
      width: 18px;
      height: 18px;
      flex-shrink: 0;
      border-radius: 50%;
      cursor: pointer;
      border: 2px solid rgba(255, 255, 255, 0.18);
      transition: transform 0.14s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.14s ease, box-shadow 0.14s ease;
    }
    .pd-swatch:hover:not(.pd-on) {
      transform: scale(1.18);
      border-color: rgba(255, 255, 255, 0.6);
    }
    .pd-swatch.pd-on {
      border-color: #ffffff;
      box-shadow: 0 0 0 2px rgba(17, 19, 27, 0.9), 0 0 0 3.5px var(--pd-accent);
      transform: scale(1.15);
    }

    .pd-picker-wrap {
      position: relative;
      width: 20px;
      height: 20px;
      border-radius: 50%;
      padding: 2px;
      background: conic-gradient(
        from 0deg,
        #ef4444,
        #f59e0b,
        #22c55e,
        #38bdf8,
        #a855f7,
        #ec4899,
        #ef4444
      );
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      cursor: pointer;
      transition: transform 0.14s ease, box-shadow 0.14s ease;
    }
    .pd-picker-wrap:hover {
      transform: scale(1.15);
    }
    .pd-picker-wrap.pd-on {
      box-shadow: 0 0 0 2px rgba(17, 19, 27, 0.9), 0 0 0 3.5px #ffffff;
      transform: scale(1.15);
    }
    .pd-picker {
      width: 14px;
      height: 14px;
      border: none;
      border-radius: 50%;
      padding: 0;
      background: transparent;
      cursor: pointer;
      overflow: hidden;
    }
    .pd-picker::-moz-color-swatch {
      border: none;
      border-radius: 50%;
    }
    .pd-picker::-webkit-color-swatch-wrapper {
      padding: 0;
    }
    .pd-picker::-webkit-color-swatch {
      border: none;
      border-radius: 50%;
    }

    /* Brush settings trigger pill */
    .pd-brush-trigger {
      all: unset;
      position: relative;
      display: flex;
      align-items: center;
      gap: 7px;
      height: 32px;
      padding: 0 10px 0 8px;
      border-radius: 10px;
      background: var(--pd-surface);
      border: 1px solid rgba(255, 255, 255, 0.08);
      color: var(--pd-text);
      font-size: 11px;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
      cursor: pointer;
      flex-shrink: 0;
      transition: background 0.14s ease, border-color 0.14s ease;
    }
    .pd-brush-trigger:hover {
      background: rgba(255, 255, 255, 0.09);
      border-color: var(--pd-border-strong);
    }
    .pd-brush-trigger.pd-on {
      background: var(--pd-accent-soft);
      border-color: var(--pd-accent-border);
      color: #e0f2fe;
    }
    .pd-dot-box {
      width: 18px;
      height: 18px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .pd-dot {
      border-radius: 50%;
      transition: width 0.1s ease, height 0.1s ease, background 0.1s ease, opacity 0.1s ease;
      box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.25);
    }

    /* Brush popover */
    .pd-popover {
      position: absolute;
      bottom: calc(100% + 12px);
      left: 50%;
      transform: translateX(-50%);
      width: 232px;
      padding: 12px 14px;
      border-radius: 14px;
      background: var(--pd-bg-elevated);
      border: 1px solid var(--pd-border-strong);
      box-shadow:
        0 18px 42px rgba(0, 0, 0, 0.55),
        0 1px 0 rgba(255, 255, 255, 0.07) inset;
      backdrop-filter: blur(24px);
      -webkit-backdrop-filter: blur(24px);
      display: none;
      flex-direction: column;
      gap: 12px;
      z-index: 5;
      animation: pd-fade-up 140ms cubic-bezier(0.16, 1, 0.3, 1);
    }
    .pd-dock.pd-top-edge .pd-popover {
      bottom: auto;
      top: calc(100% + 12px);
    }
    .pd-popover.pd-open {
      display: flex;
    }

    @keyframes pd-fade-up {
      from {
        opacity: 0;
        transform: translateX(-50%) translateY(6px);
      }
      to {
        opacity: 1;
        transform: translateX(-50%) translateY(0);
      }
    }

    .pd-pop-preview {
      height: 36px;
      border-radius: 9px;
      background:
        radial-gradient(circle at 1px 1px, rgba(255, 255, 255, 0.08) 1px, transparent 0);
      background-size: 10px 10px;
      background-color: rgba(0, 0, 0, 0.28);
      border: 1px solid rgba(255, 255, 255, 0.06);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 0 18px;
    }
    .pd-pop-stroke {
      width: 100%;
      border-radius: 999px;
      transition: height 0.08s ease, background 0.1s ease, opacity 0.1s ease;
    }

    .pd-presets {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 5px;
    }
    .pd-preset-btn {
      all: unset;
      height: 26px;
      border-radius: 7px;
      background: var(--pd-surface);
      border: 1px solid transparent;
      color: var(--pd-muted);
      font-size: 11px;
      font-weight: 600;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: background 0.12s ease, color 0.12s ease, border-color 0.12s ease;
    }
    .pd-preset-btn:hover {
      background: rgba(255, 255, 255, 0.09);
      color: var(--pd-text);
    }
    .pd-preset-btn.pd-on {
      background: var(--pd-accent-soft);
      border-color: var(--pd-accent-border);
      color: #7dd3fc;
    }

    .pd-field {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .pd-field-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 11px;
      font-weight: 500;
      color: var(--pd-muted);
    }
    .pd-field-val {
      color: var(--pd-text);
      font-variant-numeric: tabular-nums;
      font-weight: 600;
    }

    .pd-slider {
      -webkit-appearance: none;
      appearance: none;
      width: 100%;
      height: 5px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.14);
      outline: none;
      cursor: pointer;
    }
    .pd-slider::-webkit-slider-thumb {
      -webkit-appearance: none;
      appearance: none;
      width: 14px;
      height: 14px;
      border-radius: 50%;
      background: #ffffff;
      border: 2px solid var(--pd-accent);
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.4);
      cursor: pointer;
      transition: transform 0.1s ease;
    }
    .pd-slider::-webkit-slider-thumb:hover {
      transform: scale(1.15);
    }
    .pd-slider::-moz-range-thumb {
      width: 14px;
      height: 14px;
      border-radius: 50%;
      background: #ffffff;
      border: 2px solid var(--pd-accent);
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.4);
      cursor: pointer;
    }
    .pd-slider::-moz-range-progress {
      height: 5px;
      border-radius: 999px;
      background: var(--pd-accent);
    }

    @media (hover: none) {
      .pd-btn[data-tip]::after,
      .pd-brush-trigger[data-tip]::after,
      .pd-grip[data-tip]::after {
        display: none;
      }
    }

    @media (max-width: 680px) {
      .pd-bar {
        flex-wrap: wrap;
        justify-content: center;
        gap: 6px;
        padding: 8px;
        white-space: normal;
      }
      .pd-body {
        flex-wrap: wrap;
        justify-content: center;
        gap: 6px;
      }
      .pd-sep {
        display: none;
      }
      .pd-btn {
        width: 36px;
        height: 36px;
      }
      .pd-swatch {
        width: 22px;
        height: 22px;
      }
      .pd-picker-wrap {
        width: 24px;
        height: 24px;
      }
      .pd-picker {
        width: 18px;
        height: 18px;
      }
      .pd-brush-trigger {
        height: 36px;
      }
      .pd-popover {
        width: min(260px, calc(100vw - 24px));
      }
    }
  `;

  // State

  const state = {
    isActive: false,
    isDrawing: false,
    activePointerId: null,
    collapsed: false,
    brushOpen: false,
    drawingsVisible: true,
    tool: "pen",
    color: COLOR_SWATCHES[0].hex,
    size: 4,
    opacity: 1,
    paths: [],
    redoStack: [],
    currentPath: null,
    rafId: null,
    dockPos: null, // { x, y } when dragged; null = centered bottom
  };

  // DOM refs

  let canvas, ctx, toolbarHost, shadowRoot, dockEl, toolbarBody, collapseBtn;
  let undoBtn, redoBtn, visibilityBtn, clearBtn;
  let brushTriggerBtn, brushDot, brushLabel, brushPopover;
  let sizeSlider, sizeValEl, opacitySlider, opacityValEl, previewStroke;
  let cursorRing;
  let activeColorBtn = null;
  let colorPickerWrap = null;
  let colorPicker = null;
  let presetBtns = [];

  // Canvas helpers

  function initCanvas() {
    if (canvas) return;

    canvas = document.createElement("canvas");
    Object.assign(canvas.style, {
      position: "fixed",
      top: "0",
      left: "0",
      width: "100vw",
      height: "100vh",
      pointerEvents: "none",
      touchAction: "none",
      zIndex: "2147483645",
      display: "none",
    });
    document.documentElement.appendChild(canvas);

    ctx = canvas.getContext("2d");
    resizeCanvas();

    const onViewportResize = () => {
      resizeCanvas();
      clampDockToViewport();
      scheduleRedraw();
    };
    window.addEventListener("resize", onViewportResize);
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", onViewportResize);
    }
    window.addEventListener("scroll", scheduleRedraw, { passive: true });
  }

  function resizeCanvas() {
    if (!canvas || !ctx) return;
    const dpr = window.devicePixelRatio || 1;
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  /** Convert document-space coords to viewport-space coords. */
  function toViewport(dx, dy) {
    return { x: dx - window.scrollX, y: dy - window.scrollY };
  }

  /** Extract document-space point from a pointer event. */
  function eventPoint(e) {
    return { dx: e.clientX + window.scrollX, dy: e.clientY + window.scrollY };
  }

  /** Constrain shape end-point when Shift is held. */
  function constrainPoint(sx, sy, ex, ey, tool) {
    const dx = ex - sx;
    const dy = ey - sy;
    if (tool === "rect" || tool === "ellipse") {
      const side = Math.max(Math.abs(dx), Math.abs(dy));
      return {
        ex: sx + (dx < 0 ? -side : side),
        ey: sy + (dy < 0 ? -side : side),
      };
    }
    if (tool === "arrow") {
      const dist = Math.hypot(dx, dy);
      const step = Math.PI / 12; // 15-degree increments
      const angle = Math.round(Math.atan2(dy, dx) / step) * step;
      return {
        ex: sx + Math.cos(angle) * dist,
        ey: sy + Math.sin(angle) * dist,
      };
    }
    return { ex, ey };
  }

  // Drawing

  function scheduleRedraw() {
    if (state.rafId !== null) return;
    state.rafId = requestAnimationFrame(() => {
      state.rafId = null;
      redraw();
    });
  }

  function redraw() {
    if (!ctx || !canvas) return;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.restore();

    if (!state.drawingsVisible) return;

    for (const p of state.paths) renderPath(p);
    if (state.currentPath) renderPath(state.currentPath);
  }

  function renderPath(p) {
    ctx.save();
    ctx.lineWidth = p.size;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = p.color;
    ctx.fillStyle = p.color;

    if (p.tool === "eraser") {
      ctx.globalCompositeOperation = "destination-out";
      ctx.globalAlpha = 1;
    } else {
      ctx.globalAlpha = p.opacity;
    }

    switch (p.tool) {
      case "pen":
      case "eraser":
        renderFreehand(p);
        break;
      case "arrow":
        renderArrow(p);
        break;
      case "rect":
        renderRect(p);
        break;
      case "ellipse":
        renderEllipse(p);
        break;
    }

    ctx.restore();
  }

  function renderFreehand({ pts }) {
    if (!pts?.length) return;
    const first = toViewport(pts[0].dx, pts[0].dy);
    if (pts.length === 1) {
      ctx.beginPath();
      ctx.arc(first.x, first.y, Math.max(ctx.lineWidth / 2, 0.5), 0, 2 * Math.PI);
      ctx.fill();
      return;
    }
    ctx.beginPath();
    ctx.moveTo(first.x, first.y);
    for (let i = 1; i < pts.length; i++) {
      const v = toViewport(pts[i].dx, pts[i].dy);
      ctx.lineTo(v.x, v.y);
    }
    ctx.stroke();
  }

  function renderArrow({ sx, sy, ex, ey, size: s }) {
    const start = toViewport(sx, sy);
    const end = toViewport(ex, ey);
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    if (Math.hypot(dx, dy) < 2) return;

    const angle = Math.atan2(dy, dx);
    const headLength = Math.max(s * 5, 18);

    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(end.x, end.y);
    ctx.lineTo(
      end.x - headLength * Math.cos(angle - 0.45),
      end.y - headLength * Math.sin(angle - 0.45),
    );
    ctx.lineTo(
      end.x - headLength * Math.cos(angle + 0.45),
      end.y - headLength * Math.sin(angle + 0.45),
    );
    ctx.closePath();
    ctx.fill();
  }

  function renderRect({ sx, sy, ex, ey }) {
    const s = toViewport(sx, sy);
    const e = toViewport(ex, ey);
    ctx.strokeRect(
      Math.min(s.x, e.x),
      Math.min(s.y, e.y),
      Math.abs(e.x - s.x),
      Math.abs(e.y - s.y),
    );
  }

  function renderEllipse({ sx, sy, ex, ey }) {
    const s = toViewport(sx, sy);
    const e = toViewport(ex, ey);
    const rx = Math.abs(e.x - s.x) / 2;
    const ry = Math.abs(e.y - s.y) / 2;
    if (rx < 1 || ry < 1) return;
    ctx.beginPath();
    ctx.ellipse((s.x + e.x) / 2, (s.y + e.y) / 2, rx, ry, 0, 0, 2 * Math.PI);
    ctx.stroke();
  }

  // History & Visibility helpers

  function updateHistoryButtons() {
    if (undoBtn) undoBtn.disabled = state.paths.length === 0;
    if (redoBtn) redoBtn.disabled = state.redoStack.length === 0;
    if (clearBtn) clearBtn.disabled = state.paths.length === 0;
  }

  function setDrawingsVisible(visible) {
    state.drawingsVisible = visible;
    if (visibilityBtn) {
      setButtonIcon(visibilityBtn, visible ? "eye" : "eyeOff");
      visibilityBtn.dataset.tip = visible
        ? "Hide drawings [H]"
        : "Show drawings [H]";
      visibilityBtn.classList.toggle("pd-on", !visible);
    }
    scheduleRedraw();
  }

  function undo() {
    if (!state.paths.length) return;
    state.redoStack.push(state.paths.pop());
    updateHistoryButtons();
    scheduleRedraw();
  }

  function redo() {
    if (!state.redoStack.length) return;
    state.paths.push(state.redoStack.pop());
    updateHistoryButtons();
    scheduleRedraw();
  }

  function clearAll() {
    state.paths = [];
    state.redoStack = [];
    state.currentPath = null;
    updateHistoryButtons();
    scheduleRedraw();
  }

  // Live Brush Cursor

  function updateCursorStyle() {
    if (!cursorRing || !canvas) return;
    const isFreehand = state.tool === "pen" || state.tool === "eraser";

    if (!isFreehand) {
      cursorRing.style.display = "none";
      canvas.style.cursor = "crosshair";
      return;
    }

    canvas.style.cursor = "none";
    const diameter = Math.max(state.size, 6);
    cursorRing.style.width = `${diameter}px`;
    cursorRing.style.height = `${diameter}px`;
    cursorRing.classList.toggle("pd-cursor-pen", state.tool === "pen");
    cursorRing.classList.toggle("pd-cursor-eraser", state.tool === "eraser");
    cursorRing.style.background =
      state.tool === "pen" ? state.color : "rgba(255, 255, 255, 0.08)";
    cursorRing.style.opacity =
      state.tool === "pen" ? String(Math.max(state.opacity * 0.6, 0.25)) : "1";
  }

  function onCanvasPointerMoveCursor(e) {
    if (!state.isActive || !cursorRing) return;
    if (e.pointerType !== "mouse" && e.pointerType !== "pen") {
      cursorRing.style.display = "none";
      return;
    }
    if (state.tool !== "pen" && state.tool !== "eraser") {
      cursorRing.style.display = "none";
      return;
    }
    cursorRing.style.display = "block";
    cursorRing.style.left = `${e.clientX}px`;
    cursorRing.style.top = `${e.clientY}px`;
  }

  function hideCursorRing() {
    if (cursorRing) cursorRing.style.display = "none";
  }

  // Pointer event handlers

  function onPointerDown(e) {
    if (!state.isActive || !e.isPrimary) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;

    if (state.brushOpen) setBrushOpen(false);
    if (!state.drawingsVisible) setDrawingsVisible(true);

    e.preventDefault();
    e.stopPropagation();

    state.isDrawing = true;
    state.activePointerId = e.pointerId;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch (_) {
      // Ignore if pointer capture is unavailable
    }

    const p = eventPoint(e);
    const { tool, color, size, opacity } = state;

    state.currentPath =
      tool === "pen" || tool === "eraser"
        ? { tool, color, size, opacity, pts: [p] }
        : {
            tool,
            color,
            size,
            opacity,
            sx: p.dx,
            sy: p.dy,
            ex: p.dx,
            ey: p.dy,
          };

    scheduleRedraw();
  }

  function onPointerMove(e) {
    onCanvasPointerMoveCursor(e);
    if (!state.isActive || !state.isDrawing) return;
    if (e.pointerId !== state.activePointerId) return;

    e.preventDefault();

    const p = eventPoint(e);
    const { tool, currentPath } = state;

    if (tool === "pen" || tool === "eraser") {
      currentPath.pts.push(p);
    } else if (e.shiftKey) {
      const constrained = constrainPoint(
        currentPath.sx,
        currentPath.sy,
        p.dx,
        p.dy,
        tool,
      );
      currentPath.ex = constrained.ex;
      currentPath.ey = constrained.ey;
    } else {
      currentPath.ex = p.dx;
      currentPath.ey = p.dy;
    }

    scheduleRedraw();
  }

  function finishStroke(e) {
    if (!state.isDrawing) return;
    if (e && e.pointerId !== state.activePointerId) return;

    state.isDrawing = false;
    if (state.activePointerId !== null && canvas) {
      try {
        canvas.releasePointerCapture(state.activePointerId);
      } catch (_) {
        // Ignore if already released
      }
    }
    state.activePointerId = null;

    if (state.currentPath) {
      state.paths.push(state.currentPath);
      state.currentPath = null;
      state.redoStack = [];
      updateHistoryButtons();
    }
    scheduleRedraw();
  }

  // Toolbar helpers

  function createSvgIcon(iconKey, size = 15) {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.style.width = `${size}px`;
    svg.style.height = `${size}px`;
    svg.style.pointerEvents = "none";
    svg.style.display = "block";

    for (const [tag, attrs] of TOOL_ICONS[iconKey] || []) {
      const el = document.createElementNS(SVG_NS, tag);
      for (const [k, v] of Object.entries(attrs)) {
        el.setAttribute(k, v);
      }
      svg.appendChild(el);
    }
    return svg;
  }

  function setButtonIcon(btn, iconKey, size = 15) {
    btn.replaceChildren(createSvgIcon(iconKey, size));
  }

  function createButton(id, tip, iconKey, extraClass = "") {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = extraClass ? `pd-btn ${extraClass}` : "pd-btn";
    if (id) btn.id = id;
    if (tip) btn.dataset.tip = tip;
    setButtonIcon(btn, iconKey);
    return btn;
  }

  function createSeparator() {
    const div = document.createElement("div");
    div.className = "pd-sep";
    return div;
  }

  function updateBrushUI() {
    const pct = Math.round(state.opacity * 100);
    if (brushDot) {
      const dotSize = Math.min(Math.max(state.size * 0.55 + 4, 5), 16);
      brushDot.style.width = `${dotSize}px`;
      brushDot.style.height = `${dotSize}px`;
      brushDot.style.background = state.color;
      brushDot.style.opacity = String(state.opacity);
    }
    if (brushLabel) {
      brushLabel.textContent = `${state.size}px`;
    }
    if (sizeSlider) sizeSlider.value = String(state.size);
    if (sizeValEl) sizeValEl.textContent = `${state.size}px`;
    if (opacitySlider) opacitySlider.value = String(pct);
    if (opacityValEl) opacityValEl.textContent = `${pct}%`;
    if (previewStroke) {
      previewStroke.style.height = `${Math.min(state.size, 24)}px`;
      previewStroke.style.background = state.color;
      previewStroke.style.opacity = String(state.opacity);
    }
    presetBtns.forEach(({ btn, val }) => {
      btn.classList.toggle("pd-on", state.size === val);
    });
    updateCursorStyle();
  }

  // Toolbar state

  function setActiveTool(toolName) {
    state.tool = toolName;
    if (!shadowRoot) return;

    TOOL_IDS.forEach((id) => {
      const btn = shadowRoot.querySelector(`#pd-${id}`);
      if (btn) btn.classList.toggle("pd-on", id === toolName);
    });

    updateCursorStyle();
  }

  function setActiveColor(btn, newColor) {
    if (activeColorBtn) activeColorBtn.classList.remove("pd-on");
    if (colorPickerWrap) colorPickerWrap.classList.remove("pd-on");
    activeColorBtn = btn;
    btn.classList.add("pd-on");
    state.color = newColor;
    if (colorPicker) colorPicker.value = newColor;
    updateBrushUI();
  }

  function setBrushOpen(open) {
    state.brushOpen = open;
    if (brushPopover) brushPopover.classList.toggle("pd-open", open);
    if (brushTriggerBtn) brushTriggerBtn.classList.toggle("pd-on", open);
    updateDockEdgeClass();
  }

  function setCollapsed(value) {
    state.collapsed = value;
    if (value && state.brushOpen) setBrushOpen(false);
    setButtonIcon(collapseBtn, value ? "expand" : "collapse");
    collapseBtn.dataset.tip = value ? "Expand toolbar" : "Collapse toolbar";
    toolbarBody.classList.toggle("pd-collapsed", value);
    clampDockToViewport();
  }

  // Draggable dock helpers

  function updateDockEdgeClass() {
    if (!dockEl) return;
    const rect = dockEl.getBoundingClientRect();
    dockEl.classList.toggle("pd-top-edge", rect.top < 240);
  }

  function applyDockPosition(x, y) {
    if (!dockEl) return;
    const rect = dockEl.getBoundingClientRect();
    const pad = 12;
    const clampedX = Math.min(
      Math.max(x, pad),
      Math.max(pad, window.innerWidth - rect.width - pad),
    );
    const clampedY = Math.min(
      Math.max(y, pad),
      Math.max(pad, window.innerHeight - rect.height - pad),
    );
    state.dockPos = { x: clampedX, y: clampedY };
    dockEl.style.left = `${clampedX}px`;
    dockEl.style.top = `${clampedY}px`;
    dockEl.style.bottom = "auto";
    dockEl.style.transform = "none";
    updateDockEdgeClass();
  }

  function resetDockPosition() {
    state.dockPos = null;
    if (!dockEl) return;
    dockEl.style.left = "50%";
    dockEl.style.top = "auto";
    dockEl.style.bottom = "24px";
    dockEl.style.transform = "translateX(-50%)";
    updateDockEdgeClass();
  }

  function clampDockToViewport() {
    if (!state.dockPos || !dockEl) return;
    applyDockPosition(state.dockPos.x, state.dockPos.y);
  }

  function initDockDrag(handle) {
    let dragging = false;
    let offsetX = 0;
    let offsetY = 0;

    handle.addEventListener("pointerdown", (e) => {
      if (!e.isPrimary) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();

      const rect = dockEl.getBoundingClientRect();
      dragging = true;
      offsetX = e.clientX - rect.left;
      offsetY = e.clientY - rect.top;
      dockEl.classList.add("pd-dragging");
      handle.setPointerCapture(e.pointerId);
    });

    handle.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      e.preventDefault();
      applyDockPosition(e.clientX - offsetX, e.clientY - offsetY);
    });

    const stopDrag = (e) => {
      if (!dragging) return;
      dragging = false;
      dockEl.classList.remove("pd-dragging");
      try {
        handle.releasePointerCapture(e.pointerId);
      } catch (_) {
        // Ignore
      }
    };

    handle.addEventListener("pointerup", stopDrag);
    handle.addEventListener("pointercancel", stopDrag);
    handle.addEventListener("dblclick", (e) => {
      e.preventDefault();
      resetDockPosition();
    });
  }

  // Toolbar builder (Shadow DOM)

  function buildToolbar() {
    if (toolbarHost) return;

    toolbarHost = document.createElement("div");
    toolbarHost.id = "__pd_host";
    Object.assign(toolbarHost.style, {
      position: "fixed",
      inset: "0",
      pointerEvents: "none",
      zIndex: "2147483647",
      display: "none",
    });
    document.documentElement.appendChild(toolbarHost);

    shadowRoot = toolbarHost.attachShadow({ mode: "open" });

    const styleEl = document.createElement("style");
    styleEl.textContent = TOOLBAR_STYLES;
    shadowRoot.appendChild(styleEl);

    // Live brush cursor ring
    cursorRing = document.createElement("div");
    cursorRing.className = "pd-cursor";
    shadowRoot.appendChild(cursorRing);

    // Dock container
    dockEl = document.createElement("div");
    dockEl.className = "pd-dock";
    dockEl.addEventListener("pointerenter", hideCursorRing);
    shadowRoot.appendChild(dockEl);

    // Brush popover
    buildBrushPopover();
    dockEl.appendChild(brushPopover);

    // Main bar
    const bar = document.createElement("div");
    bar.className = "pd-bar";
    dockEl.appendChild(bar);

    // Drag grip
    const grip = document.createElement("button");
    grip.type = "button";
    grip.className = "pd-grip";
    grip.dataset.tip = "Drag to move · Double-click to center";
    setButtonIcon(grip, "grip", 14);
    initDockDrag(grip);
    bar.appendChild(grip);

    // Collapse button
    collapseBtn = createButton("pd-collapse", "Collapse toolbar", "collapse");
    collapseBtn.addEventListener("click", () => setCollapsed(!state.collapsed));
    bar.appendChild(collapseBtn);

    // Collapsible body
    toolbarBody = document.createElement("div");
    toolbarBody.className = "pd-body";
    bar.appendChild(toolbarBody);

    buildToolButtons();
    toolbarBody.appendChild(createSeparator());
    buildColorSwatches();
    buildBrushTrigger();
    toolbarBody.appendChild(createSeparator());
    buildActionButtons();

    setActiveTool(state.tool);
    updateBrushUI();
    updateHistoryButtons();
  }

  function buildToolButtons() {
    const group = document.createElement("div");
    group.className = "pd-group";

    const defs = [
      ["pen", "Pen [P]"],
      ["eraser", "Eraser [E]"],
      ["arrow", "Arrow [A] · Shift snaps 15°"],
      ["rect", "Rectangle [R] · Shift for square"],
      ["ellipse", "Ellipse [O] · Shift for circle"],
    ];

    for (const [toolName, tip] of defs) {
      const btn = createButton(`pd-${toolName}`, tip, toolName);
      btn.addEventListener("click", () => setActiveTool(toolName));
      group.appendChild(btn);
    }

    toolbarBody.appendChild(group);
  }

  function buildColorSwatches() {
    const wrap = document.createElement("div");
    wrap.className = "pd-colors";

    COLOR_SWATCHES.forEach(({ hex, name }, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pd-swatch";
      btn.dataset.color = hex;
      btn.title = name;
      btn.style.background = hex;
      btn.addEventListener("click", () => setActiveColor(btn, hex));

      if (i === 0) {
        btn.classList.add("pd-on");
        activeColorBtn = btn;
      }
      wrap.appendChild(btn);
    });

    // Custom color picker with rainbow ring
    colorPickerWrap = document.createElement("label");
    colorPickerWrap.className = "pd-picker-wrap";
    colorPickerWrap.title = "Custom color";

    colorPicker = document.createElement("input");
    colorPicker.type = "color";
    colorPicker.className = "pd-picker";
    colorPicker.value = COLOR_SWATCHES[0].hex;
    colorPicker.addEventListener("input", () => {
      if (activeColorBtn) {
        activeColorBtn.classList.remove("pd-on");
        activeColorBtn = null;
      }
      state.color = colorPicker.value;
      colorPickerWrap.classList.add("pd-on");
      updateBrushUI();
    });

    colorPickerWrap.appendChild(colorPicker);
    wrap.appendChild(colorPickerWrap);
    toolbarBody.appendChild(wrap);
  }

  function buildBrushTrigger() {
    brushTriggerBtn = document.createElement("button");
    brushTriggerBtn.type = "button";
    brushTriggerBtn.className = "pd-brush-trigger";
    brushTriggerBtn.dataset.tip = "Brush size & opacity";

    const dotBox = document.createElement("span");
    dotBox.className = "pd-dot-box";
    brushDot = document.createElement("span");
    brushDot.className = "pd-dot";
    dotBox.appendChild(brushDot);

    brushLabel = document.createElement("span");
    brushTriggerBtn.appendChild(dotBox);
    brushTriggerBtn.appendChild(brushLabel);

    brushTriggerBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      setBrushOpen(!state.brushOpen);
    });

    toolbarBody.appendChild(brushTriggerBtn);
  }

  function buildBrushPopover() {
    brushPopover = document.createElement("div");
    brushPopover.className = "pd-popover";

    // Live stroke preview
    const previewBox = document.createElement("div");
    previewBox.className = "pd-pop-preview";
    previewStroke = document.createElement("div");
    previewStroke.className = "pd-pop-stroke";
    previewBox.appendChild(previewStroke);
    brushPopover.appendChild(previewBox);

    // Quick size presets
    const presetsRow = document.createElement("div");
    presetsRow.className = "pd-presets";
    presetBtns = SIZE_PRESETS.map((val) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pd-preset-btn";
      btn.textContent = `${val}px`;
      btn.addEventListener("click", () => {
        state.size = val;
        updateBrushUI();
      });
      presetsRow.appendChild(btn);
      return { btn, val };
    });
    brushPopover.appendChild(presetsRow);

    // Size slider
    const sizeField = document.createElement("div");
    sizeField.className = "pd-field";
    const sizeHead = document.createElement("div");
    sizeHead.className = "pd-field-head";
    const sizeTitle = document.createElement("span");
    sizeTitle.textContent = "Stroke Size";
    sizeHead.appendChild(sizeTitle);
    sizeValEl = document.createElement("span");
    sizeValEl.className = "pd-field-val";
    sizeHead.appendChild(sizeValEl);

    sizeSlider = document.createElement("input");
    sizeSlider.type = "range";
    sizeSlider.className = "pd-slider";
    sizeSlider.min = "1";
    sizeSlider.max = "40";
    sizeSlider.value = String(state.size);
    sizeSlider.addEventListener("input", () => {
      state.size = +sizeSlider.value;
      updateBrushUI();
    });

    sizeField.appendChild(sizeHead);
    sizeField.appendChild(sizeSlider);
    brushPopover.appendChild(sizeField);

    // Opacity slider
    const opField = document.createElement("div");
    opField.className = "pd-field";
    const opHead = document.createElement("div");
    opHead.className = "pd-field-head";
    const opTitle = document.createElement("span");
    opTitle.textContent = "Opacity";
    opHead.appendChild(opTitle);
    opacityValEl = document.createElement("span");
    opacityValEl.className = "pd-field-val";
    opHead.appendChild(opacityValEl);

    opacitySlider = document.createElement("input");
    opacitySlider.type = "range";
    opacitySlider.className = "pd-slider";
    opacitySlider.min = "10";
    opacitySlider.max = "100";
    opacitySlider.value = String(Math.round(state.opacity * 100));
    opacitySlider.addEventListener("input", () => {
      state.opacity = +opacitySlider.value / 100;
      updateBrushUI();
    });

    opField.appendChild(opHead);
    opField.appendChild(opacitySlider);
    brushPopover.appendChild(opField);
  }

  function buildActionButtons() {
    const group = document.createElement("div");
    group.className = "pd-group";

    undoBtn = createButton("pd-undo", "Undo [Ctrl+Z]", "undo");
    redoBtn = createButton("pd-redo", "Redo [Ctrl+Y]", "redo");
    visibilityBtn = createButton("pd-vis", "Hide drawings [H]", "eye");
    clearBtn = createButton("pd-clear", "Clear all", "clear", "pd-danger");

    undoBtn.addEventListener("click", undo);
    redoBtn.addEventListener("click", redo);
    visibilityBtn.addEventListener("click", () =>
      setDrawingsVisible(!state.drawingsVisible),
    );
    clearBtn.addEventListener("click", clearAll);

    group.appendChild(undoBtn);
    group.appendChild(redoBtn);
    group.appendChild(visibilityBtn);
    group.appendChild(clearBtn);
    toolbarBody.appendChild(group);

    const closeBtn = createButton(
      "pd-close",
      "Done [Esc]",
      "close",
      "pd-close",
    );
    closeBtn.addEventListener("click", deactivate);
    toolbarBody.appendChild(closeBtn);
  }

  // Activate / Deactivate

  function activate() {
    if (state.isActive) return;
    state.isActive = true;

    initCanvas();
    buildToolbar();
    resizeCanvas();

    canvas.style.display = "block";
    canvas.style.pointerEvents = "auto";
    toolbarHost.style.display = "block";
    updateCursorStyle();
    updateDockEdgeClass();
    scheduleRedraw();

    canvas.addEventListener("pointerdown", onPointerDown, true);
    canvas.addEventListener("pointermove", onPointerMove, true);
    canvas.addEventListener("pointerup", finishStroke, true);
    canvas.addEventListener("pointercancel", finishStroke, true);
    canvas.addEventListener("pointerleave", hideCursorRing, true);
    document.documentElement.style.userSelect = "none";
  }

  function deactivate() {
    if (!state.isActive) return;
    finishStroke();
    if (state.brushOpen) setBrushOpen(false);
    hideCursorRing();
    state.isActive = false;

    canvas.style.pointerEvents = "none";
    canvas.style.cursor = "";
    canvas.style.display =
      state.paths.length > 0 && state.drawingsVisible ? "block" : "none";
    toolbarHost.style.display = "none";

    canvas.removeEventListener("pointerdown", onPointerDown, true);
    canvas.removeEventListener("pointermove", onPointerMove, true);
    canvas.removeEventListener("pointerup", finishStroke, true);
    canvas.removeEventListener("pointercancel", finishStroke, true);
    canvas.removeEventListener("pointerleave", hideCursorRing, true);
    document.documentElement.style.userSelect = "";

    browser.runtime.sendMessage({ action: "stateChange", active: false });
  }

  // Public API
  window.__pageDrawToggle = () => (state.isActive ? deactivate() : activate());

  // Keyboard shortcuts
  document.addEventListener(
    "keydown",
    (e) => {
      if (!state.isActive) return;

      const el = document.activeElement;
      const tag = el?.tagName;
      if (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        el?.isContentEditable
      ) {
        return;
      }

      if (e.key === "Escape") {
        if (state.brushOpen) {
          setBrushOpen(false);
        } else {
          deactivate();
        }
        return;
      }

      const key = e.key.toLowerCase();

      if (e.ctrlKey || e.metaKey) {
        if (key === "z" && !e.shiftKey) {
          e.preventDefault();
          undo();
        } else if ((key === "z" && e.shiftKey) || key === "y") {
          e.preventDefault();
          redo();
        }
        return;
      }

      if (e.altKey) return;

      if (key === "h") {
        setDrawingsVisible(!state.drawingsVisible);
        return;
      }

      if (key === "[") {
        state.size = Math.max(1, state.size - 2);
        updateBrushUI();
        return;
      }

      if (key === "]") {
        state.size = Math.min(40, state.size + 2);
        updateBrushUI();
        return;
      }

      const toolName = TOOL_KEYS[key];
      if (toolName) setActiveTool(toolName);
    },
    true,
  );

  // Extension message bridge
  browser.runtime.onMessage.addListener((msg) => {
    if (msg.action === "toggle") window.__pageDrawToggle();
    if (msg.action === "activate") activate();
    if (msg.action === "deactivate") deactivate();
    return Promise.resolve({ ok: true, active: state.isActive });
  });
})();
