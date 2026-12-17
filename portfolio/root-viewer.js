/* RootWeave's published soybean sample. The binary contains point coordinates,
   nearest-trace colors and the paths themselves. Units are 1/288 mm. */
(() => {
  'use strict';
  const view = document.querySelector('#viewer');
  const canvas = view.querySelector('canvas');
  const motion = view.querySelector('.motion');
  const box = document.querySelector('#lightbox');
  const modes = [...view.querySelectorAll('[data-mode]')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const initial = { yaw: 3.36, pitch: -0.19 };
  let { yaw, pitch } = initial;
  const angle = -0.1;
  let mode = 'cloud';
  let running = !reduced.matches;
  let onScreen = false,
    raf = 0,
    previous = 0;
  let width = 0,
    height = 0,
    scale = 1;
  let press = null;
  let positions, labels, paths;
  const palette = [
    '#f4faff',
    '#59ffd3',
    '#55ccff',
    '#ffc674',
    '#bb94ff',
    '#ff7498',
    '#70f681',
    '#718bff',
    '#fd9d6b',
    '#b4f451',
    '#5bf5f2',
  ];
  function read(buffer) {
    const data = new DataView(buffer);
    const count = data.getUint32(0, true),
      branches = data.getUint32(4, true);
    let offset = 8;
    function readXYZ(n) {
      const xyz = new Float32Array(3 * n);
      for (let i = 0; i < xyz.length; i++, offset += 2) xyz[i] = data.getInt16(offset, true) / 288;
      return xyz;
    }
    positions = readXYZ(count);
    labels = new Uint8Array(buffer, offset, count);
    offset += count;
    paths = Array.from({ length: branches }, () => {
      const size = data.getUint16(offset, true);
      offset += 2;
      return readXYZ(size);
    });
  }
  // View space: horizontal orbit, pitch around the camera, then a small roll.
  const matrix = new Float32Array(9);
  function updateTransform() {
    const c = Math.cos(yaw),
      s = Math.sin(yaw);
    const a = Math.cos(pitch),
      b = Math.sin(pitch);
    const r = Math.cos(angle),
      t = Math.sin(angle);
    matrix.set([
      r * c + t * b * s,
      t * c - r * b * s,
      -a * s,
      -t * a,
      r * a,
      -b,
      r * s - t * b * c,
      t * s + r * b * c,
      a * c,
    ]);
  }
  // An atmospheric particle layer is kept separate from the measurements.
  // It fades out in both analysis views.
  function makeDust() {
    let state = 191;
    const rand = () => (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296;
    const N = 17500,
      particles = new Float32Array(3 * N);
    for (let j = 0; j < N; j++) {
      const i = Math.floor(rand() * labels.length) * 3;
      const radius = 2.4 + Math.pow(rand(), 3.6) * 48;
      for (let k = 0; k < 3; k++)
        particles[j * 3 + k] = positions[i + k] + (rand() + rand() + rand() - 1.5) * radius;
    }
    return particles;
  }
  const dustColors = ['#3bb6ff', '#5de6ff', '#8aa2ff'];
  const colorLut = Array.from({ length: 256 }, (_, i) => {
    const t = i / 255;
    const stops = [
      [194, 247, 255],
      [60, 226, 255],
      [41, 143, 255],
      [119, 126, 255],
      [190, 148, 255],
    ];
    const k = Math.min(3, Math.floor(t * 4)),
      f = t * 4 - k;
    return 'rgb(' + stops[k].map((v, n) => Math.round(v + f * (stops[k + 1][n] - v))).join(',') + ')';
  });

  // A single 2D canvas draws projected 3D samples. No dependency on WebGL,
  // model viewers, or GPU drivers. The depth coordinate controls parallax,
  // opacity and size. Treat the measurements and branch polylines separately.
  function renderer() {
    const ctx = canvas.getContext('2d', { alpha: true });
    const dust = makeDust(),
      points = positions.length / 3;
    const seeds = new Float32Array(points);
    for (let j = 0; j < points; j++) seeds[j] = (Math.imul(j + 3, 2654435761) >>> 0) / 4294967296;
    const screen = new Float32Array(3);
    const m = matrix;
    let cx, cy, sz;
    function project(arr, i) {
      const x = arr[i],
        y = arr[i + 1],
        z = arr[i + 2];
      const depth = m[2] * x + m[5] * y + m[8] * z;
      const zoom = sz / (1 - depth / 570);
      screen[0] = cx + (m[0] * x + m[3] * y + m[6] * z) * zoom;
      screen[1] = cy + (m[1] * x + m[4] * y + m[7] * z) * zoom;
      screen[2] = depth;
    }
    function traces() {
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      for (let pass = 0; pass < 2; pass++) {
        for (let k = 0; k < paths.length; k++) {
          const curve = paths[k],
            color = palette[k === 0 ? 0 : 1 + ((k - 1) % 10)];
          ctx.strokeStyle = color;
          ctx.fillStyle = color;
          ctx.globalAlpha = pass ? 0.92 : 0.11;
          ctx.lineWidth = (k === 0 ? 2.1 : 1.25) * scale * (pass ? 1 : 4);
          ctx.beginPath();
          for (let i = 0; i < curve.length; i += 3) {
            project(curve, i);
            ctx.lineTo(screen[0], screen[1]);
          }
          ctx.stroke();
          if (!pass) continue;
          ctx.beginPath();
          let dist = 0;
          for (let i = 0; i < curve.length; i += 3) {
            if (i)
              dist += Math.hypot(
                curve[i] - curve[i - 3],
                curve[i + 1] - curve[i - 2],
                curve[i + 2] - curve[i - 1],
              );
            if (dist < 4.8 && i !== 0 && i !== curve.length - 3) continue;
            dist = 0;
            project(curve, i);
            const radius = (k === 0 ? 2.65 : 1.9) * scale;
            ctx.moveTo(screen[0] + radius, screen[1]);
            ctx.arc(screen[0], screen[1], radius, 0, Math.PI * 2);
          }
          ctx.fill();
        }
      }
    }
    function haze() {
      ctx.globalCompositeOperation = 'lighter';
      for (let j = 0; j < dust.length / 3; j++) {
        project(dust, 3 * j);
        const seed = seeds[j];
        const size = scale * (0.48 + 1.4 * seed * seed);
        ctx.fillStyle = dustColors[j % 3];
        ctx.globalAlpha = 0.06 + seed * seed * 0.35;
        ctx.fillRect(screen[0], screen[1], size, size);
      }
    }
    function cloud() {
      const segmented = mode === 'branches',
        ghost = mode === 'skeleton';
      ctx.globalCompositeOperation = segmented ? 'source-over' : 'lighter';
      const n = Math.min(points, Math.round(40500 * Math.min(1.5, sz / (3.5 * scale))));
      const step = scale * Math.min(1.35, Math.max(0.68, Math.sqrt(sz / (4 * scale))));
      for (let j = 0; j < n; j++) {
        const i = j * 3;
        project(positions, i);
        const depth = screen[2],
          seed = seeds[j];
        const light = Math.min(1, Math.max(0.18, 0.67 + depth / 157));
        const width = step * (0.58 + 1.17 * seed + 0.38 * light);
        if (segmented) {
          ctx.fillStyle = palette[labels[j] === 0 ? 0 : 1 + ((labels[j] - 1) % 10)];
          ctx.globalAlpha = 0.55 * light + 0.26;
        } else {
          const tint = Math.min(
            255,
            Math.max(0, (positions[i + 1] + 57) * 1.65 - depth * 0.87 + seed * 26),
          );
          ctx.fillStyle = colorLut[tint | 0];
          ctx.globalAlpha = (0.16 + 0.36 * seed) * light * (ghost ? 0.09 : 1);
        }
        ctx.fillRect(screen[0] - width / 2, screen[1] - width / 2, width, width);
      }
    }
    return function draw() {
      if (!width || !height) return;
      updateTransform();
      cx = width * 0.5;
      cy = height * 0.495;
      sz = Math.min(width / 197, height / 156);
      ctx.clearRect(0, 0, width, height);
      if (mode === 'cloud') haze();
      cloud();
      if (mode === 'skeleton') traces();
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    };
  }
  async function start() {
    const response = await fetch('media/specimen.bin');
    if (!response.ok) throw Error('Sample unavailable');
    read(await response.arrayBuffer());
    const draw = renderer();
    function resize() {
      const b = canvas.parentElement.getBoundingClientRect();
      scale = Math.min(devicePixelRatio || 1, 2, 1900 / Math.max(b.width, b.height));
      width = canvas.width = Math.round(b.width * scale);
      height = canvas.height = Math.round(b.height * scale);
      draw();
    }
    function frame(now) {
      raf = 0;
      if (!running || !onScreen || document.hidden) return;
      if (now - previous >= 1000 / 25) {
        yaw += Math.min(66, now - previous) * 0.000108;
        previous = now;
        draw();
      }
      raf = requestAnimationFrame(frame);
    }
    function schedule() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      if (running && onScreen && !document.hidden) raf = requestAnimationFrame(frame);
    }
    function describe() {
      box.querySelector('#mode-description').textContent = {
        cloud: 'CT point cloud with a decorative particle halo',
        skeleton: 'Traced centerlines of the main root and its branches',
        branches: 'Points colored by the nearest traced branch',
      }[mode];
    }
    describe();
    function animate(value) {
      running = value;
      motion.classList.toggle('paused', !running);
      motion.title = running ? 'Pause rotation' : 'Play rotation';
      motion.setAttribute('aria-label', motion.title);
      schedule();
    }
    function orbit(deltaYaw, deltaPitch) {
      yaw += deltaYaw;
      pitch = Math.max(-1.45, Math.min(1.45, pitch + deltaPitch));
      draw();
    }
    function stopSpin() {
      animate(false);
      view.classList.add('explored');
    }
    motion.addEventListener('click', () => animate(!running));
    reduced.addEventListener('change', (e) => {
      if (e.matches) animate(false);
    });
    modes.forEach((btn) =>
      btn.addEventListener('click', () => {
        mode = btn.dataset.mode;
        describe();
        modes.forEach((b) => b.setAttribute('aria-pressed', b === btn));
        draw();
      }),
    );
    canvas.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || !e.isPrimary) return;
      press = { id: e.pointerId, x: e.clientX, y: e.clientY };
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!press || press.id !== e.pointerId) return;
      const dx = e.clientX - press.x,
        dy = e.clientY - press.y;
      if (!canvas.classList.contains('dragging')) {
        if (Math.hypot(dx, dy) < 3) return;
        if (e.pointerType === 'touch' && !box.open && Math.abs(dy) > Math.abs(dx)) return;
        stopSpin();
        canvas.classList.add('dragging');
      }
      orbit(dx * 0.009, dy * 0.008);
      press.x = e.clientX;
      press.y = e.clientY;
    });
    canvas.addEventListener('lostpointercapture', () => {
      press = null;
      canvas.classList.remove('dragging');
    });
    canvas.addEventListener('keydown', (e) => {
      const d = {
        ArrowLeft: [-0.14, 0],
        ArrowRight: [0.14, 0],
        ArrowUp: [0, -0.13],
        ArrowDown: [0, 0.13],
      };
      if (!Object.hasOwn(d, e.key) && e.key !== 'Home') return;
      e.preventDefault();
      stopSpin();
      if (e.key === 'Home') {
        yaw = initial.yaw;
        pitch = initial.pitch;
        draw();
      } else orbit(...d[e.key]);
    });

    const origin = view.parentElement;
    const expand = view.querySelector('.expand');
    const label = (value) => {
      expand.title = value;
      expand.setAttribute('aria-label', value);
    };
    expand.addEventListener('click', () => {
      if (box.open) {
        box.close();
        return;
      }
      box.querySelector('.mount').append(view);
      label('Exit expanded view');
      box.showModal();
      resize();
    });
    box.querySelector('.close').addEventListener('click', () => box.close());
    box.addEventListener('close', () => {
      origin.append(view);
      label('Expand 3D view');
      resize();
      expand.focus({ preventScroll: true });
    });
    document.addEventListener('visibilitychange', schedule);
    view.querySelector('.controls').hidden = false;
    canvas.hidden = false;
    resize();
    view.classList.add('ready');
    animate(running);
    new ResizeObserver(resize).observe(view.querySelector('.stage'));
    new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      schedule();
    }).observe(canvas);
  }
  start().catch(() => {
    // The static render still shows the same specimen offline.
    view.classList.remove('ready');
    view.querySelector('.controls').hidden = true;
    canvas.hidden = true;
  });
})();
