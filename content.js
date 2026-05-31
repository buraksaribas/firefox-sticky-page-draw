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
    "#e74c3c",
    "#f39c12",
    "#2ecc71",
    "#3498db",
    "#9b59b6",
    "#f1c40f",
    "#ffffff",
    "#222222",
  ];

  const TOOL_ICONS = {
    pen: '<path d="M12 20h9M16.5 3.5a2.121 2.121 0 013 3L7 19l-4 1 1-4L16.5 3.5z"/>',
    eraser: '<path d="M20 20H7L3 16l11-11 7 7-1 8z"/>',
    arrow:
      '<line x1="5" y1="19" x2="19" y2="5"/><polyline points="9 5 19 5 19 15"/>',
    rect: '<rect x="3" y="3" width="18" height="18" rx="2"/>',
    ellipse: '<ellipse cx="12" cy="12" rx="10" ry="6"/>',
    undo: '<polyline points="9 14 4 9 9 4"/><path d="M20 20v-7a4 4 0 00-4-4H4"/>',
    clear: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/>',
    close:
      '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    collapse: '<polyline points="15 18 9 12 15 6"/>',
    expand: '<polyline points="9 6 15 12 9 18"/>',
  };

  // State

  const state = {
    isActive: false,
    isDrawing: false,
    collapsed: false,
    tool: "pen",
    color: COLOR_SWATCHES[0],
    size: 4,
    opacity: 1,
    paths: [],
    currentPath: null,
  };

  // DOM refs

  let canvas, ctx, toolbar, toolbarBody, collapseBtn;
  let activeColorBtn = null;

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
      zIndex: "2147483645",
      display: "none",
    });
    document.documentElement.appendChild(canvas);

    ctx = canvas.getContext("2d");
    resizeCanvas();

    window.addEventListener("resize", () => {
      resizeCanvas();
      redraw();
    });
    window.addEventListener("scroll", redraw, { passive: true });
  }

  function resizeCanvas() {
    if (!canvas) return;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  /** Convert document-space coords to viewport-space coords. */
  function toViewport(dx, dy) {
    return { x: dx - window.scrollX, y: dy - window.scrollY };
  }

  /** Extract document-space point from a mouse event. */
  function eventPoint(e) {
    return { dx: e.clientX + window.scrollX, dy: e.clientY + window.scrollY };
  }

  // Drawing

  function redraw() {
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const allPaths = state.currentPath
      ? [...state.paths, state.currentPath]
      : state.paths;
    allPaths.forEach(renderPath);
  }

  function renderPath(p) {
    ctx.save();
    ctx.globalAlpha = p.opacity;
    ctx.lineWidth = p.size;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = p.color;
    ctx.fillStyle = p.color;

    if (p.tool === "eraser") ctx.globalCompositeOperation = "destination-out";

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
    ctx.beginPath();
    ctx.moveTo(first.x, first.y);
    for (const q of pts) {
      const v = toViewport(q.dx, q.dy);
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

  // Mouse event handlers

  function onMouseDown(e) {
    if (!state.isActive || e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();

    state.isDrawing = true;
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
  }

  function onMouseMove(e) {
    if (!state.isActive || !state.isDrawing) return;
    e.preventDefault();

    const p = eventPoint(e);
    const { tool, currentPath } = state;

    if (tool === "pen" || tool === "eraser") {
      currentPath.pts.push(p);
    } else {
      currentPath.ex = p.dx;
      currentPath.ey = p.dy;
    }
    redraw();
  }

  function onMouseUp() {
    if (!state.isDrawing) return;
    state.isDrawing = false;
    if (state.currentPath) {
      state.paths.push(state.currentPath);
      state.currentPath = null;
    }
    redraw();
  }

  // Toolbar helpers

  function svgIcon(pathData) {
    return `<svg style="width:15px;height:15px;pointer-events:none;display:block"
      viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
    >${pathData}</svg>`;
  }

  function createButton(id, title, iconKey) {
    const btn = document.createElement("button");
    if (id) btn.id = id;
    btn.title = title;
    btn.innerHTML = svgIcon(TOOL_ICONS[iconKey]);
    btn.style.cssText = `
      all:initial!important; display:flex!important; align-items:center!important;
      justify-content:center!important; width:32px!important; height:32px!important;
      border-radius:8px!important; cursor:pointer!important;
      color:rgba(255,255,255,.55)!important; background:transparent!important;
      border:1px solid transparent!important; box-sizing:border-box!important; flex-shrink:0!important;
    `;
    btn.addEventListener("mouseenter", () => {
      if (!btn.classList.contains("pd-on"))
        btn.style.background = "rgba(255,255,255,.07)";
    });
    btn.addEventListener("mouseleave", () => {
      if (!btn.classList.contains("pd-on"))
        btn.style.background = "transparent";
    });
    return btn;
  }

  function createSeparator() {
    const div = document.createElement("div");
    div.style.cssText =
      "width:1px!important; height:20px!important; background:rgba(255,255,255,.1)!important;" +
      "margin:0 4px!important; flex-shrink:0!important;";
    return div;
  }

  function createSlider({ label, min, max, value, onChange }) {
    const wrap = document.createElement("div");
    wrap.style.cssText =
      "display:flex!important; flex-direction:column!important;" +
      "align-items:center!important; gap:2px!important; flex-shrink:0!important;";

    const lbl = document.createElement("span");
    lbl.textContent = label;
    lbl.style.cssText =
      "font-size:9px!important; color:rgba(255,255,255,.35)!important;" +
      "font-family:system-ui!important; letter-spacing:.05em!important;" +
      "text-transform:uppercase!important;";

    const slider = document.createElement("input");
    slider.type = "range";
    slider.min = min;
    slider.max = max;
    slider.value = value;
    slider.style.cssText =
      "all:initial!important; width:64px!important; cursor:pointer!important;" +
      "-webkit-appearance:auto!important; accent-color:#38bdf8!important;";
    slider.addEventListener("input", () => onChange(+slider.value));

    wrap.appendChild(lbl);
    wrap.appendChild(slider);
    return wrap;
  }

  // Toolbar state

  function setActiveTool(toolName) {
    state.tool = toolName;
    if (!toolbar) return;

    TOOL_IDS.forEach((id) => {
      const btn = toolbar.querySelector(`#pd-${id}`);
      if (!btn) return;
      btn.classList.remove("pd-on");
      btn.style.background = "transparent";
      btn.style.color = "rgba(255,255,255,.55)";
      btn.style.borderColor = "transparent";
    });

    const active = toolbar.querySelector(`#pd-${toolName}`);
    if (active) {
      active.classList.add("pd-on");
      active.style.background = "rgba(56,189,248,.15)";
      active.style.color = "#7dd3fc";
      active.style.borderColor = "rgba(56,189,248,.35)";
    }

    if (canvas)
      canvas.style.cursor = toolName === "eraser" ? "cell" : "crosshair";
  }

  function setActiveColor(btn, newColor) {
    if (activeColorBtn) {
      activeColorBtn.style.border = "2px solid rgba(255,255,255,.15)";
      activeColorBtn.style.boxShadow = "none";
      activeColorBtn.style.transform = "scale(1)";
    }
    activeColorBtn = btn;
    btn.style.border = "2px solid rgba(255,255,255,.95)";
    btn.style.boxShadow = "0 0 0 2px rgba(0,0,0,.5)";
    btn.style.transform = "scale(1.25)";
    state.color = newColor;
  }

  function setCollapsed(value) {
    state.collapsed = value;
    collapseBtn.innerHTML = svgIcon(TOOL_ICONS[value ? "expand" : "collapse"]);
    collapseBtn.title = value ? "Expand toolbar" : "Collapse toolbar";
    toolbarBody.style.display = value ? "none" : "flex";
  }

  // Toolbar builder

  function buildToolbar() {
    if (toolbar) return;

    toolbar = document.createElement("div");
    toolbar.id = "__pd_bar";
    toolbar.style.cssText = `
      all:initial!important;
      position:fixed!important; bottom:24px!important; left:50%!important;
      transform:translateX(-50%)!important; z-index:2147483647!important;
      display:none!important; flex-direction:row!important; align-items:center!important;
      gap:2px!important; padding:6px 8px!important;
      background:rgba(15,17,26,.94)!important;
      border:1px solid rgba(255,255,255,.10)!important; border-radius:14px!important;
      box-shadow:0 8px 32px rgba(0,0,0,.55), 0 1px 0 rgba(255,255,255,.06) inset!important;
      backdrop-filter:blur(20px)!important; font-family:system-ui,sans-serif!important;
      white-space:nowrap!important;
    `;
    document.documentElement.appendChild(toolbar);

    // Collapse button (outside collapsible body)
    collapseBtn = createButton("pd-collapse", "Collapse toolbar", "collapse");
    collapseBtn.addEventListener("click", () => setCollapsed(!state.collapsed));
    toolbar.appendChild(collapseBtn);

    // Collapsible section
    toolbarBody = document.createElement("div");
    toolbarBody.style.cssText =
      "display:flex!important; flex-direction:row!important;" +
      "align-items:center!important; gap:2px!important;";
    toolbar.appendChild(toolbarBody);

    buildToolButtons();
    toolbarBody.appendChild(createSeparator());
    buildColorSwatches();
    toolbarBody.appendChild(createSeparator());
    buildSliders();
    toolbarBody.appendChild(createSeparator());
    buildActionButtons();

    setActiveTool("pen");
  }

  function buildToolButtons() {
    const defs = [
      ["pen", "Pen [P]"],
      ["eraser", "Eraser [E]"],
      ["arrow", "Arrow [A]"],
      ["rect", "Rectangle [R]"],
      ["ellipse", "Ellipse [O]"],
    ];

    toolbarBody.appendChild(createSeparator());

    for (const [toolName, title] of defs) {
      const btn = createButton(`pd-${toolName}`, title, toolName);
      btn.addEventListener("click", () => setActiveTool(toolName));
      toolbarBody.appendChild(btn);
    }
  }

  function buildColorSwatches() {
    COLOR_SWATCHES.forEach((c, i) => {
      const btn = document.createElement("button");
      btn.dataset.color = c;
      btn.title = c;
      btn.style.cssText = `
        all:initial!important; width:18px!important; height:18px!important;
        flex-shrink:0!important; border-radius:50%!important;
        background:${c}!important; cursor:pointer!important;
        box-sizing:border-box!important; outline:none!important;
        border:2px solid rgba(255,255,255,${i === 0 ? ".95" : ".15"})!important;
        box-shadow:${i === 0 ? "0 0 0 2px rgba(0,0,0,.5)" : "none"}!important;
        transform:${i === 0 ? "scale(1.25)" : "scale(1)"}!important;
      `;
      btn.addEventListener("mouseenter", () => {
        if (btn !== activeColorBtn) btn.style.transform = "scale(1.15)";
      });
      btn.addEventListener("mouseleave", () => {
        if (btn !== activeColorBtn) btn.style.transform = "scale(1)";
      });
      btn.addEventListener("click", () => setActiveColor(btn, c));

      if (i === 0) activeColorBtn = btn;
      toolbarBody.appendChild(btn);
    });

    // Custom color picker
    const picker = document.createElement("input");
    picker.type = "color";
    picker.value = COLOR_SWATCHES[0];
    picker.title = "Custom color";
    picker.style.cssText = `
      all:initial!important; width:18px!important; height:18px!important;
      flex-shrink:0!important; border-radius:50%!important; cursor:pointer!important;
      padding:0!important; border:2px solid rgba(255,255,255,.3)!important;
      box-sizing:border-box!important; overflow:hidden!important; background:none!important;
    `;
    picker.addEventListener("input", () => {
      if (activeColorBtn) {
        activeColorBtn.style.border = "2px solid rgba(255,255,255,.15)";
        activeColorBtn.style.boxShadow = "none";
        activeColorBtn.style.transform = "scale(1)";
        activeColorBtn = null;
      }
      state.color = picker.value;
      picker.style.borderColor = "rgba(255,255,255,.95)";
    });
    toolbarBody.appendChild(picker);
  }

  function buildSliders() {
    toolbarBody.appendChild(
      createSlider({
        label: "Size",
        min: 1,
        max: 40,
        value: state.size,
        onChange: (v) => {
          state.size = v;
        },
      }),
    );
    toolbarBody.appendChild(
      createSlider({
        label: "Opacity",
        min: 10,
        max: 100,
        value: Math.round(state.opacity * 100),
        onChange: (v) => {
          state.opacity = v / 100;
        },
      }),
    );
  }

  function buildActionButtons() {
    const undoBtn = createButton("pd-undo", "Undo [Ctrl+Z]", "undo");
    const clearBtn = createButton("pd-clear", "Clear all", "clear");
    const closeBtn = createButton(
      "pd-close",
      "Exit drawing mode [Esc]",
      "close",
    );

    undoBtn.addEventListener("click", () => {
      state.paths.pop();
      redraw();
    });
    clearBtn.addEventListener("click", () => {
      state.paths = [];
      state.currentPath = null;
      redraw();
    });
    closeBtn.addEventListener("click", deactivate);

    toolbarBody.appendChild(undoBtn);
    toolbarBody.appendChild(clearBtn);
    toolbarBody.appendChild(closeBtn);
  }

  // Activate / Deactivate

  function activate() {
    if (state.isActive) return;
    state.isActive = true;

    initCanvas();
    buildToolbar();

    canvas.style.display = "block";
    canvas.style.pointerEvents = "auto";
    toolbar.style.display = "flex";
    redraw();

    canvas.addEventListener("mousedown", onMouseDown, true);
    canvas.addEventListener("mousemove", onMouseMove, true);
    window.addEventListener("mouseup", onMouseUp, true);
    document.documentElement.style.userSelect = "none";
  }

  function deactivate() {
    if (!state.isActive) return;
    state.isActive = false;

    canvas.style.pointerEvents = "none";
    canvas.style.display = "none";
    toolbar.style.display = "none";

    canvas.removeEventListener("mousedown", onMouseDown, true);
    canvas.removeEventListener("mousemove", onMouseMove, true);
    window.removeEventListener("mouseup", onMouseUp, true);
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
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      if (e.key === "Escape") {
        deactivate();
        return;
      }

      if (e.ctrlKey && e.key === "z") {
        e.preventDefault();
        state.paths.pop();
        redraw();
        return;
      }

      const toolName = TOOL_KEYS[e.key];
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
