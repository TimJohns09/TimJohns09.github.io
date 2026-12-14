// One viewport-fixed wallpaper supplies both the visible image and every refracted sample.
// Only a theme or viewport change repaints it. Scrolling never reads a canvas back.
(() => {
  const wall = $('#wall'),
    paper = new Image(),
    tiles = document.createElement('canvas');
  const layer = wall.getContext('2d', { willReadFrequently: true });
  const clamp = (v, hi) => Math.min(Math.max(v, 0), hi);
  const lenses = $$('.lens').map((panel) => {
    const cv = document.createElement('canvas');
    cv.className = 'liquid';
    cv.setAttribute('aria-hidden', 'true');
    panel.prepend(cv);
    return { panel, cv, context: cv.getContext('2d') };
  });
  let tileDay,
    wallKey,
    background,
    frame = 0;
  function wallpaper(day, W, H, w, h, bleed) {
    wall.width = w;
    wall.height = h;
    layer.setTransform(w / W, 0, 0, h / H, 0, 0);
    layer.fillStyle = day ? '#f3f5ed' : '#0b1613';
    layer.fillRect(0, 0, W, H);
    // The fixed canvas extends beyond both viewport edges to supply the curved rim.
    layer.translate(0, bleed);
    const pad = Math.min(H - 2 * bleed, W < 780 ? 840 : 980);
    function bloom(x, y, rx, ry, color) {
      layer.save();
      layer.translate(W * x, pad * y);
      layer.scale(W * rx, pad * ry);
      const g = layer.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, color);
      g.addColorStop(1, color.slice(0, 7) + '00');
      layer.fillStyle = g;
      layer.fillRect(-1, -1, 2, 2);
      layer.restore();
    }
    bloom(0.23, 0.35, 0.41, 0.47, day ? '#85d4a9b2' : '#34775ae0');
    bloom(0.07, 0.77, 0.45, 0.33, day ? '#fff1b6a4' : '#bd933925');
    bloom(0.8, 0.46, 0.32, 0.37, day ? '#ffffffbb' : '#274d40ad');
    bloom(0.51, 0.009, 0.29, 0.27, day ? '#a4dec0eb' : '#47856490');
    bloom(0.96, 0.8, 0.29, 0.37, day ? '#e6c7838f' : '#94713968');
    bloom(0.58, 0.97, 0.23, 0.21, day ? '#9ed5b5cc' : '#337958a3');
    const tw = Math.min(1230, Math.max(782, W * 0.84)),
      th = (tw * paper.height) / paper.width;
    if (tileDay !== day) {
      const ctx = tiles.getContext('2d', { willReadFrequently: true });
      tiles.width = paper.width;
      tiles.height = paper.height;
      ctx.drawImage(paper, 0, 0);
      const px = ctx.getImageData(0, 0, tiles.width, tiles.height);
      for (let i = 0; i < px.data.length; i += 4) {
        const b = px.data[i + 1];
        px.data[i] = day ? 17 : 164;
        px.data[i + 1] = day ? 78 : 243;
        px.data[i + 2] = day ? 47 : 190;
        px.data[i + 3] = clamp((b - 3) * (day ? 0.65 : 0.62), 148);
      }
      ctx.putImageData(px, 0, 0);
      tileDay = day;
    }
    for (let v = -18 - th; v < H - bleed; v += th)
      for (let u = -8; u < W; u += tw) layer.drawImage(tiles, u, v, tw + 0.5, th + 0.5);
    wall.style.opacity = 1;

    return layer.getImageData(0, 0, w, h).data;
  }

  // Bake the original surface shape, dispersion and reflections once per geometry.
  // source holds byte offsets relative to the row under the top of this pane.
  function prepare(lens, day, w, D, l, t, r) {
    const { panel, cv, context } = lens;
    cv.width = l;
    cv.height = t;
    const count = l * t;
    const x0 = clamp(Math.round(lens.left * D), Math.max(0, w - l));
    const data = context.createImageData(l, t),
      ar = data.data;
    const source = new Int32Array(count),
      fringe = new Int32Array(count);
    const shade = new Float32Array(count * 4);
    const radius = Math.min(r * D, l * 0.5, t * 0.5),
      band = Math.min(radius * 0.83, 32 * D),
      big = panel.id === 'reports';
    const tint = day ? [223, 246, 227] : [21, 55, 43],
      shine = day ? [255, 255, 255] : [203, 255, 226];
    for (let y = 0; y < t; y++) {
      const dy = y + 0.5 - t / 2,
        py = Math.max(0, Math.abs(dy) - t / 2 + radius);
      for (let x = 0; x < l; x++) {
        const dx = x + 0.5 - l / 2,
          px = Math.max(0, Math.abs(dx) - l / 2 + radius);
        const rr = Math.sqrt(px * px + py * py),
          edge = radius - rr;
        if (edge < -1) continue;
        const nx = rr ? (Math.sign(dx) * px) / rr : 0,
          ny = rr ? (Math.sign(dy) * py) / rr : 0;
        const s = 1 - clamp(edge / band, 1),
          z = s * s,
          tilt = nx * 0.63 + ny * 0.77;
        const curve = (Math.sin(s * 3.5) * 0.38 + s * z * 1.52) * band;

        const index = y * l + x;
        const i = 4 * index;
        const ax = clamp(Math.floor(x0 + l / 2 + dx * (0.94 - 0.09 * z) - nx * curve), w - 1);
        const ay = Math.floor(t / 2 + dy * (0.93 - 0.09 * z) - ny * curve);
        source[index] = 4 * (ay * w + ax);
        fringe[index] = 4 * (Math.round(nx * 3 * z * D) + Math.round(ny * 3 * z * D) * w);
        ar[i + 3] = 255;
        const haze = (big ? 0.51 : 0.16) * (1 - z);
        const hot = (0.014 + 0.073 * Math.pow(1 - y / t, 4)) * (1 - s);
        if (!s) {
          shade[i] = 1 - haze;
          for (let k = 0; k < 3; k++) shade[i + 1 + k] = tint[k] * haze + shine[k] * hot;
          continue;
        }
        const light = Math.max(0, -tilt),
          bounce = Math.max(0, tilt);
        const strip = 0.5 + 0.5 * Math.sin((9 * x) / l + (5 * y) / t + 1.3);
        const spec =
          Math.pow(s, 13) * (0.21 + 0.58 * light + 0.51 * bounce * strip) +
          Math.pow(1 - Math.abs(s - 0.66), 14) *
            (0.14 + 0.38 * bounce + 0.1 * light) *
            (0.44 + strip * 0.56) +
          z * 0.19 * light;

        const f = Math.max(0, Math.cos((12 * x) / l + (3.6 * y) / t + 0.6)),
          line = (0.4 + 0.6 * f) * Math.pow(1 - Math.min(1, Math.abs(edge / (2.4 * D) - 1)), 6);
        const shimmer =
          Math.pow(s, 2.7) * (0.12 + f * 0.69) * (0.56 + 0.39 * Math.cos((11 * y) / t - (3 * x) / l)) +
          0.55 * line;
        const focus = 1 + 0.73 * z + Math.pow(s, 5) * 1.76;

        const transmission = (1 - z * (0.19 + 0.34 * strip)) * (1 - spec);
        shade[i] = focus * (1 - haze) * transmission;
        for (let k = 0; k < 3; k++) {
          shade[i + 1 + k] =
            ((day ? 252 * (1 - focus) : 0) * (1 - haze) + tint[k] * haze) * transmission +
            shine[k] * (spec + hot + shimmer) +
            (day ? 0 : 6 * s);
        }
      }
    }
    Object.assign(lens, { source, fringe, shade, data, row: null });
  }

  // Sample only visible rows and a small buffer, reusing the same buffers as the pane moves.
  function draw(lens, w, row, first, end) {
    const { source, fringe, shade, data, context } = lens;
    const dst = data.data,
      bg = background,
      stride = data.width;
    const base = 4 * w * row,
      stop = end * stride;
    for (let j = first * stride; j < stop; j++) {
      const i = j * 4,
        q = base + source[j],
        delta = fringe[j],
        gain = shade[i];
      dst[i] = bg[q - delta] * gain + shade[i + 1];
      dst[i + 1] = bg[q + 1] * gain + shade[i + 2];
      dst[i + 2] = bg[q + 2 + delta] * gain + shade[i + 3];
    }
    context.putImageData(data, 0, 0, 0, first, stride, end - first);
  }

  function update() {
    frame = 0;
    if (!paper.naturalWidth || !layer) return;
    const day = document.documentElement.dataset.theme === 'light';
    const rect = wall.getBoundingClientRect(),
      W = rect.width,
      H = rect.height;
    if (!W || !H) return;
    const bleed = -parseFloat(getComputedStyle(wall).top);
    const D = Math.min(devicePixelRatio || 1, 1.4, Math.sqrt(2400000 / (W * H)));
    const w = Math.round(W * D),
      h = Math.round(H * D);
    const key = [day, W, H, w, h].join(':');
    if (key !== wallKey) {
      wallKey = key;
      background = wallpaper(day, W, H, w, h, bleed);
    }
    const margin = Math.ceil(bleed * D * 0.5);
    for (const lens of lenses) {
      const { panel, cv } = lens;
      const box = panel.getBoundingClientRect();
      const left = box.left - rect.left,
        top = box.top - rect.top;
      const l = Math.round(box.width * D),
        t = Math.round(box.height * D);
      if (!l || !t) continue;
      const r = parseFloat(getComputedStyle(panel).borderRadius);
      const shape = [key, l, t, left, r].join(':');
      if (shape !== lens.shape) {
        lens.shape = shape;
        lens.left = left;
        prepare(lens, day, w, D, l, t, r);
      }
      const row = Math.round((top * h) / H);
      if (row === lens.row) continue;
      lens.row = row;
      // Keep a margin ready when the compositor moves a pane ahead of the scroll event.
      const first = clamp(margin - row, t);
      const end = clamp(h - margin - row, t);
      if (end <= first) continue;
      draw(lens, w, row, first, end);
      if (cv.dataset.painted !== document.documentElement.dataset.theme)
        cv.dataset.painted = document.documentElement.dataset.theme;
    }
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(update);
  }
  paper.onload = schedule;
  paper.src = 'assets/research-pattern-v2.webp';
  document.fonts?.ready.then(schedule);
  if (window.ResizeObserver) {
    const ro = new ResizeObserver(schedule);
    ro.observe(wall);
    ro.observe(document.body);
    lenses.forEach(({ panel }) => ro.observe(panel));
  }
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', schedule, { passive: true });
  window.visualViewport?.addEventListener('resize', schedule, { passive: true });
  new MutationObserver(schedule).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });
})();
