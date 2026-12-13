(() => {
  const viewport = document.querySelector("[data-atlas-map]");
  const world = viewport?.querySelector("[data-atlas-world]");
  if (!viewport || !world) return;
  const points = [...world.querySelectorAll("[data-map-node]")];
  const byId = new Map(points.map((point) => [point.dataset.mapNode, point]));
  const zoomLabel = document.querySelector("[data-atlas-zoom]");
  let width = viewport.clientWidth, height = viewport.clientHeight;
  let camera = { x: 0, y: 0, scale: .75 };
  let frame = 0;
  let suppressClickUntil = 0;
  const pointers = new Map();
  let pinch;
  let last;
  let dragged = false;

  const fitScale = () => Math.min(width / worldWidth, height / worldHeight) * .91;
  const clamp = (scale) => Math.max(mode === "all" ? fitScale() : .67, Math.min(2.2, scale));
  const controls = [...document.querySelectorAll("[data-atlas-lens]")];
  const clusters = [...viewport.querySelectorAll("[data-cluster]")];
  const jump = document.querySelector("[data-atlas-jump]");
  const status = document.querySelector("[data-lens-status]");
  const caption = document.querySelector("[data-atlas-caption-title]");
  const note = document.querySelector("[data-atlas-caption-note]");
  const edges = [...world.querySelectorAll("[data-atlas-edge]")].map(path => ({
    path, a: byId.get(path.dataset.from), b: byId.get(path.dataset.to)
  }));
  const groups = clusters.map(label => {
    const group = points.filter(p => p.dataset.lenses.split(",")[0] === label.dataset.cluster);
    const mean = key => group.reduce((sum, p) => sum + Number(p.dataset[key]), 0) / group.length;
    return { label, x: mean("nodeX"), y: mean("nodeY") };
  });
  const requested = new URLSearchParams(location.search).get("focus");
  let origin = byId.get(requested) || byId.get(viewport.dataset.homeFocus) || points[0];
  let mode = "near";
  const positions = new Map();
  let worldWidth, worldHeight;
  const place = (p, x, y, side = "") => {
    positions.set(p, { x, y });
    p.style.left = x + "px";
    p.style.top = y + "px";
    p.dataset.side = side;
  };

  // Only real, direct links enter the close-up. Two banks leave a clear
  // channel for the lines. On phones the labels sit above or below the stars.
  function arrangeNeighbors() {
    const related = edges.filter(e => e.a === origin || e.b === origin)
      .map(e => e.a === origin ? e.b : e.a);
    const narrow = width < 720;
    const rows = Math.ceil(related.length / 2);
    viewport.style.minHeight = narrow ? "" : rows * 110 + 90 + "px";
    height = viewport.clientHeight;
    worldWidth = width;
    worldHeight = narrow ? Math.max(height, (Math.ceil(rows / 2) * 2 + 1) * 116) : height;
    const cx = worldWidth / 2, cy = worldHeight / 2 - 12;
    place(origin, cx, cy, "center");
    related.forEach((point, i) => {
      const sign = i % 2 ? 1 : -1;
      const row = Math.floor(i / 2);
      if (narrow) {
        const above = row % 2 === 0;
        const distance = 124 + Math.floor(row / 2) * 116;
        place(point, cx + sign * width * .235, cy + (above ? -distance + 20 : distance), above ? "above" : "below");
      } else {
        const count = sign === 1 ? Math.floor(related.length / 2) : rows;
        const t = count === 1 ? 0 : (row / (count - 1) - .5) * 2;
        const reach = Math.min(width * .29, cx - (width >= 960 ? 238 : 187));
        const delta = Math.min(cy - 66, 142 + 50 * (count - 2));
        place(point, cx + sign * (reach - Math.abs(t) * 42), cy + t * delta + sign * 16, sign === 1 ? "right" : "left");
      }
    });
    status.textContent = related.length + " 篇与它相连";
  }

  function arrange() {
    positions.clear();
    viewport.dataset.view = mode;
    viewport.classList.remove("is-overview");
    viewport.classList.toggle("is-narrow", width < 720);
    if (mode !== "near") {
      viewport.style.minHeight = "";
      height = viewport.clientHeight;
    }
    if (mode === "near") arrangeNeighbors();
    else if (mode === "all") {
      worldWidth = Number(viewport.dataset.worldWidth);
      worldHeight = Number(viewport.dataset.worldHeight);
      for (const p of points) place(p, Number(p.dataset.nodeX), Number(p.dataset.nodeY));
      status.textContent = points.length + " 篇故事";
    } else {
      // A story may belong to more than one lens. Pull all matches into view,
      // even those whose primary color puts them in another constellation.
      const matches = points.filter(p => p.dataset.lenses.split(",").includes(mode)).reverse();
      const columns = Math.max(2, Math.floor(width / 215));
      const rows = Math.ceil(matches.length / columns);
      worldWidth = Math.max(width, columns * 210);
      worldHeight = Math.max(height, rows * 128 + 38);
      matches.forEach((p, i) => {
        const row = Math.floor(i / columns), col = i % columns;
        const x = (col + .5) * worldWidth / columns + (row % 2 ? -1 : 1) * 7;
        place(p, x, 64 + row * 128 + Math.sin(col * 2 + row) * 14);
      });
      status.textContent = matches.length + " 篇相关故事";
    }
    world.style.width = worldWidth + "px";
    world.style.height = worldHeight + "px";
    for (const p of points) {
      p.hidden = !positions.has(p);
    }
    for (const { path, a, b } of edges) {
      const start = positions.get(a), end = positions.get(b);
      path.removeAttribute("d");
      if (!start || !end || (mode === "near" && a !== origin && b !== origin)) continue;
      path.classList.toggle("is-local", mode === "all" && Math.hypot(end.x - start.x, end.y - start.y) < 620);
      if (mode === "near") {
        // Leave the middle horizontally before curving to each satellite.
        const hub = positions.get(origin);
        const outer = a === origin ? end : start;
        const dx = outer.x - hub.x;
        const reach = width < 720 ? Math.max(1.55, 570 / width) : Math.min(1, Math.max(.78, 210 / Math.abs(dx)));
        const x = hub.x + dx * reach;
        path.setAttribute("d", `M${hub.x} ${hub.y} C${x} ${hub.y} ${x} ${outer.y} ${outer.x} ${outer.y}`);
      } else {
        path.setAttribute("d", `M${start.x} ${start.y} L${end.x} ${end.y}`);
      }
    }
    maskLabels();
    highlight(null);
  }

  // Measure in world coordinates once per layout. The cutouts then pan and
  // scale with the paths, so even a wrapped title stays clear of the lines.
  function maskLabels() {
    const mask = world.querySelector("[data-label-mask]");
    const bounds = world.getBoundingClientRect();
    const scale = bounds.width / worldWidth;
    const holes = Array.from(positions.keys(), point => {
      const r = point.querySelector(".atlas-star-text").getBoundingClientRect();
      const rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
      rect.setAttribute("x", (r.left - bounds.left) / scale);
      rect.setAttribute("y", (r.top - bounds.top) / scale);
      rect.setAttribute("width", r.width / scale);
      rect.setAttribute("height", r.height / scale);
      rect.setAttribute("rx", 6);
      return rect;
    });
    mask.replaceChildren(...holes);
  }

  function highlight(point) {
    const selected = point || (mode === "near" ? origin : null);
    const connected = new Set();
    for (const { path, a, b } of edges) {
      const active = path.hasAttribute("d") && (selected === a || selected === b);
      path.classList.toggle("is-active", active);
      if (active) { connected.add(a); connected.add(b); }
    }
    for (const p of positions.keys()) p.classList.toggle("is-connected", connected.has(p));
    const control = controls.find(c => c.dataset.atlasLens === mode);
    caption.textContent = selected?.dataset.atlasTitle || control.textContent.trim();
    note.textContent = selected?.dataset.atlasNote || (mode === "all"
      ? "选择星群查看这一类故事，或从目录定位一篇。"
      : "星点的颜色对应主要视角。同一篇故事可以出现在多个视角里。");
  }

  function render() {
    // Keep the chart within reach even after a long drag.
    camera.x = Math.min(width * .8, Math.max(width * .2 - worldWidth * camera.scale, camera.x));
    camera.y = Math.min(height * .8, Math.max(height * .2 - worldHeight * camera.scale, camera.y));
    world.style.transform = `translate3d(${camera.x}px, ${camera.y}px, 0) scale(${camera.scale})`;
    const overview = mode === "all" && camera.scale < .66;
    viewport.classList.toggle("is-overview", overview);
    for (const { label, x, y } of groups) {
      label.hidden = !overview;
      if (!label.hidden) {
        label.style.left = camera.x + x * camera.scale + "px";
        label.style.top = camera.y + y * camera.scale + "px";
      }
    }
    if (zoomLabel) zoomLabel.textContent = Math.round(camera.scale * 100) + "%";
    frame = 0;
  }
  const requestRender = () => { if (!frame) frame = requestAnimationFrame(render); };
  function centerOn(point, scale = camera.scale) {
    const pos = positions.get(point);
    if (!pos) return;
    camera.scale = clamp(scale);
    camera.x = width / 2 - pos.x * camera.scale;
    camera.y = height / 2 - pos.y * camera.scale - 18;
    requestRender();
  }
  function zoomAt(scale, x = width / 2, y = height / 2) {
    const worldX = (x - camera.x) / camera.scale;
    const worldY = (y - camera.y) / camera.scale;
    camera.scale = clamp(scale);
    camera.x = x - worldX * camera.scale;
    camera.y = y - worldY * camera.scale;
    requestRender();
  }
  function fit() {
    camera.scale = clamp(fitScale());
    camera.x = (width - worldWidth * camera.scale) / 2;
    camera.y = (height - worldHeight * camera.scale) / 2;
    requestRender();
  }
  function home() {
    if (mode === "all") { fit(); return; }
    camera.scale = Math.min(1, width / worldWidth);
    camera.x = (width - worldWidth * camera.scale) / 2;
    const offset = (height - worldHeight * camera.scale) / 2;
    camera.y = mode === "near" ? offset : Math.max(0, offset);
    requestRender();
  }
  function choose(view) {
    mode = view;
    for (const control of controls) control.setAttribute("aria-pressed", String(control.dataset.atlasLens === mode));
    jump.value = mode === "near" ? origin.dataset.mapNode : "";
    arrange();
    home();
  }
  choose(mode);

  function beginPinch() {
    const [a, b] = [...pointers.values()];
    if (!a || !b) return;
    const rect = viewport.getBoundingClientRect();
    const x = (a.x + b.x) / 2 - rect.left, y = (a.y + b.y) / 2 - rect.top;
    pinch = { distance: Math.max(1, Math.hypot(b.x - a.x, b.y - a.y)), scale: camera.scale, worldX: (x - camera.x) / camera.scale, worldY: (y - camera.y) / camera.scale };
  }
  viewport.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (event.target.closest("button")) return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    last = { x: event.clientX, y: event.clientY };
    if (pointers.size === 1) dragged = false;
    if (pointers.size === 2) beginPinch();
    event.target.setPointerCapture?.(event.pointerId);
  });
  viewport.addEventListener("pointermove", (event) => {
    if (!pointers.has(event.pointerId)) return;
    const previous = pointers.get(event.pointerId);
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.size >= 2 && pinch) {
      const [a, b] = [...pointers.values()];
      const rect = viewport.getBoundingClientRect();
      camera.scale = clamp(pinch.scale * Math.hypot(b.x - a.x, b.y - a.y) / pinch.distance);
      camera.x = (a.x + b.x) / 2 - rect.left - pinch.worldX * camera.scale;
      camera.y = (a.y + b.y) / 2 - rect.top - pinch.worldY * camera.scale;
      dragged = true;
    } else {
      const dx = event.clientX - previous.x, dy = event.clientY - previous.y;
      if (!dragged && Math.hypot(event.clientX - last.x, event.clientY - last.y) < 5) return;
      if (!dragged) {
        camera.x += event.clientX - last.x;
        camera.y += event.clientY - last.y;
      } else { camera.x += dx; camera.y += dy; }
      dragged = true;
    }
    viewport.classList.toggle("is-panning", dragged);
    if (dragged) event.preventDefault();
    requestRender();
  });
  function finish(event) {
    if (!pointers.has(event.pointerId)) return;
    pointers.delete(event.pointerId);
    if (dragged) suppressClickUntil = Date.now() + 350;
    if (pointers.size < 2) pinch = undefined;
    if (pointers.size === 1) last = [...pointers.values()][0];
    if (!pointers.size) viewport.classList.remove("is-panning");
  }
  viewport.addEventListener("pointerup", finish);
  viewport.addEventListener("pointercancel", finish);
  viewport.addEventListener("lostpointercapture", finish);
  viewport.addEventListener("click", (event) => {
    if (event.detail && Date.now() < suppressClickUntil) { event.preventDefault(); event.stopPropagation(); }
  }, true);
  viewport.addEventListener("wheel", (event) => {
    if (!event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    const rect = viewport.getBoundingClientRect();
    zoomAt(camera.scale * Math.exp(-event.deltaY * .003), event.clientX - rect.left, event.clientY - rect.top);
  }, { passive: false });
  viewport.addEventListener("keydown", (event) => {
    if (event.target.closest("button")) return;
    const step = event.shiftKey ? 190 : 90;
    if (event.key === "ArrowLeft") camera.x += step;
    else if (event.key === "ArrowRight") camera.x -= step;
    else if (event.key === "ArrowUp") camera.y += step;
    else if (event.key === "ArrowDown") camera.y -= step;
    else if (event.key === "+" || event.key === "=") zoomAt(camera.scale * 1.25);
    else if (event.key === "-") zoomAt(camera.scale / 1.25);
    else if (event.key === "0") fit();
    else if (event.key === "Home") home();
    else return;
    event.preventDefault();
    requestRender();
  });
  viewport.addEventListener("focusin", (event) => {
    const point = event.target.closest("[data-map-node]");
    if (!point || pointers.size || (mode === "near" && point === origin && frame)) return;
    const label = point.querySelector(".atlas-star-text").getBoundingClientRect();
    const rect = viewport.getBoundingClientRect();
    if (camera.scale < .66 || label.left < rect.left || label.right > rect.right || label.top < rect.top || label.bottom > rect.bottom) {
      centerOn(point, Math.min(1, Math.max(.85, camera.scale)));
    }
  });
  document.querySelector("[data-atlas-zoom-in]")?.addEventListener("click", () => zoomAt(camera.scale * 1.25));
  document.querySelector("[data-atlas-zoom-out]")?.addEventListener("click", () => zoomAt(camera.scale / 1.25));
  document.querySelector("[data-atlas-home]")?.addEventListener("click", home);
  controls.forEach(control => control.addEventListener("click", () => choose(control.dataset.atlasLens)));
  clusters.forEach(label => label.addEventListener("click", () => choose(label.dataset.cluster)));
  jump.addEventListener("change", () => {
    origin = byId.get(jump.value) || origin;
    choose("near");
    origin.focus({ preventScroll: true });
  });
  for (const point of points) {
    point.addEventListener("pointerenter", () => { if (!pointers.size) highlight(point); });
    point.addEventListener("focus", () => highlight(point));
    point.addEventListener("pointerleave", () => highlight(positions.has(document.activeElement) ? document.activeElement : null));
    point.addEventListener("blur", () => highlight(null));
    point.addEventListener("click", event => {
      if (camera.scale >= .66 || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      origin = point;
      choose("near");
    });
  }
  new ResizeObserver(() => {
    if (width === viewport.clientWidth && height === viewport.clientHeight) return;
    width = viewport.clientWidth; height = viewport.clientHeight;
    arrange();
    home();
  }).observe(viewport);
})();
