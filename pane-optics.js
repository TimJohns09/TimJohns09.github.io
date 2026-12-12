/* Sample the page's pixel wallpaper in screen coordinates. A single transparent
   layer draws the glass behind the real DOM, including the sticky reader. */
(() => {
  const paneSelector = '.site-header, .report-list-item, .report-preview, .terminal:not(.crt-window), .crt-screen';
  let panes = [...document.querySelectorAll(paneSelector)];
  let panesDirty = false;
  const mobileWallpaper = matchMedia('(max-width: 879px), (hover: none) and (pointer: coarse)');
  const simple = matchMedia('(prefers-reduced-transparency: reduce), (forced-colors: active)');
  if (!panes.length || simple.matches) return;

  const layer = document.createElement('canvas');
  layer.className = 'optical-layer';
  layer.setAttribute('aria-hidden', 'true');
  const gl = layer.getContext('webgl', { alpha: true, antialias: false, depth: false, stencil: false });
  if (!gl) return;

  const vertex = `
    attribute vec2 corner;
    uniform vec2 viewport, origin, size;
    varying vec2 local;
    void main() {
      local = corner * size;
      vec2 screen = (origin + local) / viewport;
      gl_Position = vec4(screen * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
    }`;
  const fragment = `
    precision highp float;
    varying vec2 local;
    uniform sampler2D pattern;
    uniform vec2 origin, size, tile, paperOffset;
    uniform float radius, lightTheme, isCard, selected, crtStrength;
    float ink(vec2 p) {
      vec3 rgb = texture2D(pattern, fract(p / tile)).rgb;
      return dot(rgb, vec3(.2126, .7152, .0722));
    }
    void main() {
      vec2 halfSize = size * .5;
      vec2 p = local - halfSize;
      vec2 q = abs(p) - halfSize + radius;
      float depth = radius - (length(max(q, 0.)) + min(max(q.x, q.y), 0.));
      if (depth < 0.) discard;
      vec2 outward = max(q, 0.);
      if (outward.x + outward.y < .001)
        outward = q.x > q.y ? vec2(1.,0.) : vec2(0.,1.);
      vec2 n = normalize(outward) * sign(p);
      float bevel = min(mix(mix(42., 21., isCard), 18., crtStrength), min(halfSize.x, halfSize.y) * .55);
      float t = clamp(depth / bevel, 0., 1.);
      float slope = 1. - smoothstep(0., 1., t);
      // Snell's law gives the lateral travel through a convex glass lip.
      float angle = slope * mix(1.19, .74, crtStrength);
      float travel = slope == 0. ? 0. : tan(angle - asin(sin(angle) / 1.50)) * bevel * 1.8;
      vec2 norm = p / halfSize;
      // A slightly domed face magnifies the grid. Magnification grows
      // toward the shoulders, bending lines that intersect the long sides.
      vec2 dome = p * (.035 + .075 * dot(norm, norm) + .09 * slope) * mix(1., .32, crtStrength);
      vec2 source = origin + paperOffset + local - n * travel - dome;
      float fringe = slope * mix(.78, .16, crtStrength);
      float centerInk = ink(source);
      vec3 sampleInk = vec3(centerInk);
      if (fringe > 0.) sampleInk = vec3(ink(source + n * fringe), centerInk, ink(source - n * fringe));
      float shoulder = 1. - smoothstep(.35, 1., t);
      // Keep the monitor dark behind its light desktop shortcuts.
      float paperLight = crtStrength > 0. ? 0. : lightTheme;
      vec3 base = mix(vec3(.079,.126,.107), vec3(.951,.969,.933), paperLight);
      vec3 tint = mix(vec3(.70,.94,.81), vec3(.14,.33,.23), paperLight);
      base += mix(.072, -.065, lightTheme) * selected * vec3(.62,1.,.67);
      vec3 transmission = clamp(sampleInk * mix(mix(.17,.14,isCard), mix(1.08, .58, crtStrength), shoulder), 0., .93);
      vec3 color = mix(base, tint, transmission);
      float key = dot(n, normalize(vec2(-.57,-.82)));
      float rim = exp(-pow((depth - 1.8) / 1.35, 2.));
      float inner = exp(-pow((t - .42) / .16, 2.));
      color += (.045 * slope + rim * mix(.21, .13, crtStrength)) * max(key, 0.);
      color += inner * .043 * max(-key, 0.);
      gl_FragColor = vec4(color, 1.);
    }`;

  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return shader;
  }
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl.VERTEX_SHADER, vertex));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragment));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0,0, 1,0, 0,1, 1,1]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, 'corner');
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  const u = Object.fromEntries(['viewport','origin','size','pattern','tile','paperOffset','radius',
    'lightTheme','isCard','selected','crtStrength'].map(name => [name, gl.getUniformLocation(program,name)]));
  const texture = gl.createTexture();
  const art = new Image();
  const monitor = document.querySelector('.crt-screen');
  const localPanes = new Set([monitor, document.querySelector('.site-header')]);
  const mobileSurfaces = new Map();
  const mobileSamples = new WeakMap();
  let frame = 0;
  let desktopSample = '';
  const overscan = 120;

  function resizeBuffer(width, height, ratio, scratch = false) {
    const w = Math.max(1, Math.round(width * ratio));
    const h = Math.max(1, Math.round(height * ratio));
    if (scratch ? layer.width < w : layer.width !== w) layer.width = w;
    if (scratch ? layer.height < h : layer.height !== h) layer.height = h;
    gl.viewport(0, 0, w, h);
  }

  function drawPane({card, rim, selected, crtStrength = 0}, x, y, width, height) {
    gl.uniform2f(u.origin, x, y);
    gl.uniform2f(u.size, width, height);
    gl.uniform1f(u.radius, Math.min(rim, width / 2, height / 2));
    gl.uniform1f(u.isCard, card ? 1 : 0);
    gl.uniform1f(u.selected, selected ? 1 : 0);
    gl.uniform1f(u.crtStrength, crtStrength);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  function clearMobileSurfaces(keepLocal = false) {
    for (const [pane, surface] of mobileSurfaces) {
      if (keepLocal && localPanes.has(pane)) continue;
      surface.canvas.remove();
      pane.classList.remove('optical-pane-ready');
      mobileSamples.delete(pane);
      mobileSurfaces.delete(pane);
    }
  }

  function drawClipped({pane, width, height, x, y, rim, selected, card, crtStrength}, ratio, tile, theme) {
    let surface = mobileSurfaces.get(pane);
    if (!surface) {
      const canvas = document.createElement('canvas');
      canvas.className = 'pane-optical-surface';
      canvas.setAttribute('aria-hidden', 'true');
      const context = canvas.getContext('2d');
      if (!context) return;
      surface = { canvas, context };
      mobileSurfaces.set(pane, surface);
    }
    // The reader replaces its children when a different document opens.
    if (surface.canvas.parentElement !== pane) pane.prepend(surface.canvas);
    const w = Math.max(1, Math.round(width * ratio));
    const h = Math.max(1, Math.round(height * ratio));
    // A transformed CRT can show a different portion of its local canvas.
    // Keep the whole screen there and clip axis-aligned report panes only.
    const top = pane === monitor ? 0 : Math.max(0, Math.floor((-overscan - y) * ratio));
    const bottom = pane === monitor ? h : Math.min(h, Math.ceil((innerHeight + overscan - y) * ratio));
    const rows = bottom - top;
    if (rows <= 0) return;
    const sample = [Math.round(x * 4), Math.round(y * 4), w, h, tile, ratio, theme, selected, rim, top, bottom, crtStrength].join('/');
    if (mobileSamples.get(pane) === sample) return;
    resizeBuffer(width, height, ratio, true);
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(0, h - bottom, w, rows);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(u.viewport, width, height);
    gl.uniform2f(u.paperOffset, x, y);
    drawPane({card, rim, selected, crtStrength}, 0, 0, width, height);
    gl.disable(gl.SCISSOR_TEST);
    if (surface.canvas.width !== w) surface.canvas.width = w;
    if (surface.canvas.height !== h) surface.canvas.height = h;
    surface.context.clearRect(0, top, w, rows);
    surface.context.drawImage(layer, 0, layer.height - h + top, w, rows, 0, top, w, rows);
    mobileSamples.set(pane, sample);
    pane.classList.add('optical-pane-ready');
    return true;
  }

  function draw() {
    frame = 0;
    if (simple.matches || document.hidden || gl.isContextLost()) return;
    const mobile = mobileWallpaper.matches;
    const theme = document.documentElement.dataset.theme;
    const ratio = Math.min(devicePixelRatio || 1, 1.5);
    const tileWidth = mobile ? Math.max(520, Math.min(innerWidth * 1.15, 840))
      : Math.max(740, Math.min(innerWidth * .82, 1160));
    const tileHeight = tileWidth * (mobile ? 473 / 840 : art.naturalHeight / art.naturalWidth);
    gl.uniform2f(u.tile, tileWidth, tileHeight);
    gl.uniform1f(u.lightTheme, theme === 'light' ? 1 : 0);

    if (panesDirty) {
      panes = [...document.querySelectorAll(paneSelector)];
      panesDirty = false;
      for (const pane of mobileSurfaces.keys()) {
        if (pane.isConnected) continue;
        mobileSurfaces.delete(pane);
        mobileSamples.delete(pane);
      }
    }
    // Read all pane geometry before changing any canvas dimensions or classes.
    const visible = [];
    for (const pane of panes) {
      const rect = pane.getBoundingClientRect();
      if (!rect.width || rect.bottom < -overscan || rect.top > innerHeight + overscan) continue;
      visible.push({
        pane, rect, width: pane.clientWidth, height: pane.clientHeight,
        x: rect.left + pane.clientLeft, y: rect.top + pane.clientTop,
        rim: parseFloat(getComputedStyle(pane).borderTopLeftRadius) || 0,
        card: pane.classList.contains('report-list-item'),
        crtStrength: pane === monitor ? (pane.closest('.desk-dialog') ? 1 : .64) : 0,
        selected: pane.hasAttribute('aria-current')
      });
    }
    if (mobile) {
      desktopSample = '';
      document.documentElement.classList.remove('optics-ready');
      for (const item of visible) {
        if (item.width && item.height) drawClipped(item, Math.min(ratio, 1), tileWidth, theme);
      }
      return;
    }

    clearMobileSurfaces(true);
    let localRedrawn = false;
    for (const item of visible) {
      if (localPanes.has(item.pane) && item.width && item.height &&
          drawClipped(item, ratio, tileWidth, theme)) localRedrawn = true;
    }

    const width = layer.clientWidth, height = layer.clientHeight;
    if (!width || !height) return;
    const reports = visible.filter(({pane, rect}) => !localPanes.has(pane) && rect.bottom > 0 && rect.top < height);
    const sample = JSON.stringify([width, height, ratio, tileWidth, theme, reports.map(({rect, rim, selected, card}) =>
      [rect.left, rect.top, rect.width, rect.height, rim, selected, card])]);
    // The default framebuffer is discarded after compositing, so only reuse
    // the displayed image when no other draw changed this canvas.
    if (!localRedrawn && desktopSample === sample) return;
    desktopSample = sample;
    resizeBuffer(width, height, ratio);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(u.viewport, width, height);
    gl.uniform2f(u.paperOffset, 0, 0);
    for (const item of reports) {
      const {rect} = item;
      drawPane(item, rect.left, rect.top, rect.width, rect.height);
    }
    document.documentElement.classList.add('optics-ready');
  }
  function schedule() {
    if (!frame && !simple.matches && !document.hidden) frame = requestAnimationFrame(draw);
  }
  layer.addEventListener('webglcontextlost', () => {
    document.documentElement.classList.remove('optics-ready');
    clearMobileSurfaces();
    cancelAnimationFrame(frame);
    frame = 0;
  });
  art.onload = () => {
    if (gl.isContextLost()) return;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    for (const axis of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D, axis, gl.CLAMP_TO_EDGE);
    for (const filter of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
      gl.texParameteri(gl.TEXTURE_2D, filter, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, art);
    if (gl.getError() !== gl.NO_ERROR) return;
    document.body.prepend(layer);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    mobileWallpaper.addEventListener('change', schedule);
    document.addEventListener('visibilitychange', schedule);
    simple.addEventListener('change', () => {
      document.documentElement.classList.remove('optics-ready');
      desktopSample = '';
      if (simple.matches) clearMobileSurfaces();
      schedule();
    });
    const changes = new MutationObserver(records => {
      if (records.some(record => record.type === 'childList')) panesDirty = true;
      schedule();
    });
    changes.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    changes.observe(document.querySelector('#reports'), { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden','aria-current'] });
    if ('ResizeObserver' in window) {
      const sizes = new ResizeObserver(schedule);
      for (const el of [document.body, document.querySelector('.hero'), document.querySelector('.report-browser'), ...panes]) sizes.observe(el);
    }
    schedule();
  };
  art.src = 'assets/research-pattern-v2.webp';
})();
