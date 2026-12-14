// A single document-space wallpaper. The lenses sample the same pixels,
// including the illumination behind the pattern, with a curved meniscus.
(() => {
  const wall = $('#wall'),
    panes = $$('.lens'),
    paper = new Image();
  const layer = wall.getContext('2d', { willReadFrequently: true });
  const tiles = document.createElement('canvas');
  for (const p of panes) {
    const c = document.createElement('canvas');
    c.className = 'liquid';
    c.setAttribute('aria-hidden', 'true');
    p.prepend(c);
  }
  let tileDay,
    job,
    last = '';
  const clamp = (v, hi) => Math.min(Math.max(v, 0), hi);
  function paint() {
    if (!paper.naturalWidth || !layer) return;
    const day = document.documentElement.dataset.theme === 'light';
    const W = wall.clientWidth,
      H = wall.clientHeight;
    if (!W || !H) return;
    const D = Math.min(window.devicePixelRatio || 1, 1.4, Math.sqrt(2400000 / (W * H)));
    const w = Math.round(W * D),
      h = Math.round(H * D);
    const boxes = panes.map((p) => {
      const r = p.getBoundingClientRect(),
        o = wall.getBoundingClientRect();
      return [r.left - o.left, r.top - o.top, r.width, r.height];
    });
    const key = JSON.stringify([day, w, h, boxes]);
    if (last === key) return;
    last = key;
    wall.width = w;
    wall.height = h;
    layer.setTransform(w / W, 0, 0, h / H, 0, 0);
    layer.fillStyle = day ? '#f3f5ed' : '#0b1613';
    layer.fillRect(0, 0, W, H);
    const pad = Math.min(H, W < 780 ? 840 : 980);
    function bloom(x, y, rx, ry, color) {
      layer.save();
      layer.translate(W * x, pad * y);
      layer.scale(W * rx, pad * ry);
      let g = layer.createRadialGradient(0, 0, 0, 0, 0, 1);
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
    let tw = Math.min(1230, Math.max(782, W * 0.84)),
      th = (tw * paper.height) / paper.width;
    if (tileDay !== day) {
      let ctx = tiles.getContext('2d', { willReadFrequently: true });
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
    for (let v = -18; v < H; v += th)
      for (let u = -8; u < W; u += tw) layer.drawImage(tiles, u, v, tw + 0.5, th + 0.5);
    wall.style.opacity = 1;
    const bg = layer.getImageData(0, 0, w, h).data;
    panes.forEach((panel, j) => {
      const [X, Y, A, B] = boxes[j],
        cv = panel.querySelector('.liquid');
      if (A < 1 || B < 1) return;
      let l = (cv.width = Math.round(A * D)),
        t = (cv.height = Math.round(B * D));
      const context = cv.getContext('2d'),
        data = context.createImageData(l, t),
        ar = data.data;
      const radius = Math.min(parseFloat(getComputedStyle(panel).borderRadius) * D, l * 0.5, t * 0.5),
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
          const curve = (Math.sin(s * 3.5) * 0.38 + Math.pow(s, 3) * 1.52) * band;
          const ax = clamp(Math.round(X * D + l / 2 + dx * (0.94 - 0.09 * z) - nx * curve), w - 1),
            ay = clamp(Math.round(Y * D + t / 2 + dy * (0.93 - 0.09 * z) - ny * curve), h - 1);
          const i = 4 * (y * l + x);
          const haze = (big ? 0.51 : 0.16) * (1 - z);
          const hot = (0.014 + 0.073 * Math.pow(1 - y / t, 4)) * (1 - s);
          if (!s) {
            const q = 4 * (ay * w + ax);
            for (let k = 0; k < 3; k++) {
              const b = big ? 0.56 * bg[q + k] + 0.22 * (bg[q + k - 4] + bg[q + k + 8]) : bg[q + k];
              ar[i + k] = b * (1 - haze) + tint[k] * haze + shine[k] * hot;
            }
            ar[i + 3] = 255;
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
          for (let k = 0; k < 3; k++) {
            const uu = clamp(ax + Math.round((k - 1) * nx * 3 * z * D), w - 1),
              vv = clamp(ay + Math.round((k - 1) * ny * 3 * z * D), h - 1);
            let b = bg[4 * (vv * w + uu) + k];
            b = day ? 252 - (252 - b) * focus : b * focus;
            const mix = (b * (1 - haze) + tint[k] * haze) * (1 - z * (0.19 + 0.34 * strip));
            ar[i + k] = mix * (1 - spec) + shine[k] * (spec + hot + shimmer) + (day ? 0 : 6 * s);
          }
          ar[i + 3] = 255;
        }
      }
      context.putImageData(data, 0, 0);
      cv.dataset.painted = day ? 'light' : 'dark';
    });
  }
  const schedule = () => {
    clearTimeout(job);
    job = setTimeout(paint, 72);
  };
  paper.onload = () => {
    paint();
    document.fonts?.ready.then(schedule);
  };
  paper.src = 'assets/research-pattern-v2.webp';
  if (window.ResizeObserver) {
    const ro = new ResizeObserver(schedule);
    [wall, ...panes].forEach((p) => ro.observe(p));
  }
  addEventListener('resize', schedule, { passive: true });
  new MutationObserver(schedule).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });
})();
