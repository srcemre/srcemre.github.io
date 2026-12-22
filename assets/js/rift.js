import { createDeck, climber } from "./escape.js";

const tau = 2 * Math.PI;
export function smooth(a, b, value) {
  const x = Math.max(0, Math.min(1, (value - a) / (b - a)));
  return x * x * (3 - 2 * x);
}

function texture(name) {
  const image = new Image();
  image.src = new URL("../images/" + name + ".webp", import.meta.url).href;
  return image;
}

function glow(ctx, x, y, rx, ry, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(rx, ry);
  const light = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  light.addColorStop(0, color);
  light.addColorStop(1, "transparent");
  ctx.fillStyle = light;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

function drawWorld(ctx, image, x, y, radius, tilt, tint) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  const size = radius * 1.15;
  if (image.naturalWidth) {
    ctx.drawImage(image, -size, -size, size * 2, size * 2);
  } else {
    const shade = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
    shade.addColorStop(0, "#09091c");
    shade.addColorStop(.9, "#14203c");
    shade.addColorStop(1, tint);
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, tau);
    ctx.fill();
  }
  ctx.restore();
}

// Tileable value noise, baked into a transparent cloud once per visit.
// The two rotating layers give the incoming light a dusty, uneven volume.
function nebula() {
  const canvas = document.createElement("canvas");
  const n = 320;
  canvas.width = canvas.height = n;
  const ctx = canvas.getContext("2d");
  const pixels = ctx.createImageData(n, n);
  const grid = Float32Array.from({ length: 4096 }, Math.random);
  function noise(x, y) {
    const a = Math.floor(x), b = Math.floor(y);
    const u = smooth(0, 1, x - a), v = smooth(0, 1, y - b);
    const row = i => grid[i & 4095] * (1 - u) + grid[(i + 1) & 4095] * u;
    return row(a + b * 64) * (1 - v) + row(a + b * 64 + 64) * v;
  }
  for (let i = 0; i < n * n; i++) {
    const x = (i % n) / n - .5, y = Math.floor(i / n) / n - .5;
    const r = Math.hypot(x, y);
    if (r > .5) continue;
    const warp = noise(x * 7, y * 7);
    let cloud = 0;
    for (let f = 1; f < 64; f *= 2) {
      cloud += noise((x * 7 + warp) * f, (y * 6 + warp) * f) / f;
    }
    const a = Math.max(0, cloud - .61) * (1 - smooth(.1, .5, r));
    pixels.data.set([15, 210, 143, 178 * a], i * 4);
  }
  ctx.putImageData(pixels, 0, 0);
  return canvas;
}

// The same edge drives the aperture, the branching cracks and the handhold.
function edge(u, side, h, gap, t) {
  // The fracture settles into an oval as the vortex stabilizes.
  const taper = Math.sqrt(1 - u * u);
  const fault = (.025 * Math.sin(8 * u) + .012 * Math.cos(27 * u) + .006 * Math.sin(67 * u)) * (1 - .68 * gap);
  const jitter = .012 * Math.sin(39 * u + side) + .009 * Math.cos(72 * u + t * 2)
    + .004 * Math.sin(141 * u + t * 5) + .003 * Math.sin(292 * u);
  return {
    x: h * (-.066 * u + fault + taper * gap * side * (.237 + jitter * (1 - .62 * gap))),
    y: h * u * .5
  };
}

function tear(h, gap, t) {
  const path = new Path2D();
  const cracks = new Path2D();
  const sparks = [];
  for (const side of [1, -1]) {
    for (let j = 0; j <= 160; j++) {
      const u = side * (j / 80 - 1);
      const { x, y } = edge(u, side, h, gap, t);
      if (j === 0 && side === 1) path.moveTo(x, y);
      else path.lineTo(x, y);
      if (j % 6 === 3) sparks.push([x, y, .05 + .025 * Math.cos(t * 5 + j)]);
      if (j % 23 !== 8) continue;
      // Branch tips light up in sequence, then retreat toward the main seam.
      const seed = j * 13 + side;
      const spread = smooth(2.53 + .23 * Math.abs(u), 3.18, t) * (1 - smooth(5.87, 6.7, t));
      const reach = h * (.22 + .1 * Math.sin(seed)) * spread;
      const slope = .48 * Math.cos(seed) + u * 1.2;
      cracks.moveTo(x, y);
      let endX = x, endY = y;
      for (let k = 1; k <= 16; k++) {
        const f = k / 16;
        endX = x + side * reach * (f + .064 * Math.sin(k * 5 + seed));
        endY = y + reach * (slope * f + .096 * Math.sin(k * .91 + seed) + .05 * Math.cos(17 * k));
        cracks.lineTo(endX, endY);
        if (k === 6 || k === 11) {
          const dir = k === 6 ? -1 : 1;
          for (let m = 1; m <= 5; m++) {
            cracks.lineTo(endX + side * m * reach * .044, endY + dir * reach * (.07 * m + .05 * Math.cos(m * 2)));
          }
          cracks.moveTo(endX, endY);
        }
      }
      sparks.push([endX, endY, .035]);
    }
  }
  path.closePath();
  return { path, cracks, sparks };
}

function corona(ctx, cloud, size, t, strength) {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha *= strength;
  glow(ctx, 0, 0, size * .67, size, "#00c87c66");
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.rotate(side * (.16 * t - .2));
    ctx.scale(side * size * 1.54, size * 1.96);
    ctx.drawImage(cloud, -.5, -.5, 1, 1);
    ctx.restore();
  }
  // Oblique beams, visible through the gas behind the tear.
  for (let i = 0; i < 26; i++) {
    ctx.save();
    ctx.rotate(i * 2.4 + .14 * t);
    const reach = size * (.55 + .2 * Math.sin(i * 47 + t));
    const light = ctx.createLinearGradient(0, 0, reach, 0);
    light.addColorStop(0, "#7dffbc42");
    light.addColorStop(1, "#00d98400");
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(reach, -size * .02);
    ctx.lineTo(reach, size * (.025 + .04 * Math.sin(i)));
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function rim(ctx, seam, size, strength, time, opening) {
  ctx.save();
  ctx.globalAlpha *= strength;
  ctx.globalCompositeOperation = "lighter";
  ctx.lineJoin = "round";
  const { path, cracks, sparks } = seam;
  for (const [x, y, r] of sparks) glow(ctx, x, y, r * size * 1.35, r * size, "#56ffac5c");
  for (const [width, color] of [[.037, "#16ee9526"], [.014, "#3bff9e66"], [.004, "#deffb9"]]) {
    ctx.lineWidth = Math.max(.8, size * width);
    ctx.strokeStyle = color;
    ctx.stroke(path);
    ctx.lineWidth *= .37 - .16 * opening;
    ctx.stroke(cracks);
  }
  ctx.lineWidth = 1.25;
  ctx.setLineDash([size * .07, size * .41]);
  ctx.lineDashOffset = -time * size * .48;
  ctx.strokeStyle = "#fffae9ce";
  ctx.stroke(cracks);
  // Streaks spiral toward the lip, with the same tilt as the opening.
  ctx.setLineDash([]);
  ctx.transform(.48, 0, -.132, 1, 0, 0);
  ctx.globalAlpha *= smooth(.56, 1, opening);
  for (let i = 0; i < 12; i++) {
    const phase = (time * .53 + i * .618) % 1;
    const radius = size * (.65 - phase * .17);
    const angle = i * 2.4 + time * (2.3 + i * .06);
    const tail = angle - 1.68;
    const x = Math.cos(angle) * radius, y = Math.sin(angle) * radius;
    const light = ctx.createLinearGradient(radius * Math.cos(tail), radius * Math.sin(tail), x, y);
    light.addColorStop(0, "#00fa8c00");
    light.addColorStop(1, "#caff86b0");
    ctx.save();
    ctx.globalAlpha *= Math.sin(phase * Math.PI);
    ctx.lineWidth = size * (.002 + .004 * phase);
    ctx.strokeStyle = light;
    ctx.beginPath();
    ctx.arc(0, 0, radius, tail, angle);
    ctx.stroke();
    glow(ctx, x, y, size * .042, size * .029, "#a5ff8aa8");
    ctx.restore();
  }
  ctx.restore();
}

export function createRift(canvas) {
  const ctx = canvas.getContext("2d");
  const violet = texture("violet-sphere");
  const green = texture("verdant-sphere");
  const photo = texture("witcher-trail");
  const cloud = nebula();
  let deck;
  function prepare() {
    if (photo.naturalWidth && !deck) deck = createDeck(photo);
  }
  photo.addEventListener("load", prepare, { once: true });
  prepare();
  const particles = Array.from({ length: 235 }, () => ({
    x: Math.random(), y: Math.random(), z: Math.random()
  }));
  const focus = {};
  let width, height, wide;

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    wide = width >= height * 1.1;
    focus.x = wide ? .233 : .5;
    focus.y = wide ? .424 : .25;
    const ratio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(2200000 / (width * height)));
    canvas.width = Math.max(1, Math.round(width * ratio));
    canvas.height = Math.max(1, Math.round(height * ratio));
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    return wide;
  }

  function landscape(h, t, panX) {
    ctx.fillStyle = "#052520";
    ctx.fillRect(-h, -h, h * 2, h * 2);
    if (!photo.naturalWidth) return;
    ctx.save();
    // Keep the castle on the horizon as the camera pulls back from the pair.
    const zoom = 1.17 - .15 * smooth(3.03, 6.1, t);
    const span = h * zoom;
    const left = h * (.07 - panX * .009) - span * .31;
    const top = -h * .375 - span * .13;
    ctx.globalAlpha *= smooth(2.93, 3.65, t) * (1 - smooth(5.59, 6.37, t));
    ctx.save();
    ctx.globalAlpha *= .68;
    ctx.drawImage(photo, left, top, span * photo.naturalWidth / photo.naturalHeight, span);
    ctx.restore();
    const veil = ctx.createLinearGradient(0, -h * .5, 0, h * .5);
    veil.addColorStop(0, "#0b603fb0");
    veil.addColorStop(.18, "#28bc7540");
    veil.addColorStop(.58, "#03946036");
    veil.addColorStop(1, "#043727d9");
    ctx.fillStyle = veil;
    ctx.fillRect(-h, -h, h * 2, h * 2);
    glow(ctx, h * .08 * Math.sin(t * 1.7), -h * .17, h * .42, h * .12, "#79ffb945");
    glow(ctx, h * .16 * Math.cos(t * 1.2), h * .31, h * .32, h * .15, "#46df9a3d");
    ctx.restore();
  }

  function paint(time, panX = 0, panY = 0) {
    if (!width || !height) return;
    ctx.clearRect(0, 0, width, height);
    const fade = smooth(.63, 1.85, time) * (1 - smooth(6.35, 7.25, time));
    if (!fade) return;
    const approach = smooth(.72, 2.65, time);
    const overlap = smooth(2.58, 4.65, time);
    const dive = smooth(3.1, 6.35, time);
    const opening = smooth(2.74, 3.62, time) * (1 - smooth(5.86, 6.56, time));
    const length = smooth(2.45, 3.06, time) * (1 - smooth(6.4, 6.81, time));
    const impact = Math.exp(-(((time - 2.65) / .19) ** 2)) + .7 * Math.exp(-(((time - 6.54) / .14) ** 2));
    const size = wide ? Math.min(height * .51, width * .35) : Math.min(height * .36, width * .82);
    const cx = width * focus.x - panX * size * .04;
    const cy = height * focus.y - panY * size * .03;
    const radius = Math.min(height * .39, width * .46) * (.75 + .25 * approach + .33 * dive);
    const distance = radius * (.99 - overlap * .54) + (1 - approach) * width * .34;
    const angle = (wide ? .23 : -.25) * (1.5 - approach * .5);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.globalAlpha = fade * (.86 - opening * .46);
    const x = distance * Math.cos(angle) - panX * 7;
    const y = distance * Math.sin(angle) - panY * 5;
    drawWorld(ctx, violet, -x, -y, radius, angle + .21 - time * .03, "#bb88ff");
    drawWorld(ctx, green, x, y, radius, angle - .28 + time * .027, "#3eecce");
    ctx.globalAlpha = fade;
    if (length > 0) {
      const h = size * length;
      const seam = tear(h, opening, time);
      corona(ctx, cloud, size, time, length);
      ctx.save();
      ctx.clip(seam.path);
      landscape(h, time, panX);
      ctx.restore();
      rim(ctx, seam, size, length, time, opening);
    }
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const wave = (time - 2.56) / 1.07;
    if (wave > 0 && wave < 1) {
      ctx.globalAlpha = (1 - wave) ** 2;
      ctx.strokeStyle = "#86ffd4";
      ctx.lineWidth = .9 + 4 * (1 - wave);
      ctx.beginPath();
      ctx.ellipse(0, 0, size * 1.27 * wave, size * .52 * wave, -.36, 0, tau);
      ctx.stroke();
    }
    if (impact > .003) {
      ctx.globalAlpha = impact * .82;
      glow(ctx, 0, 0, size * .68, size * .51, "#82ffe3");
      glow(ctx, 0, 0, width * .79, size * .024, "#d5fff7");
    }
    // The fracture throws ice and splinters toward the camera.
    for (const p of particles) {
      const age = time - (time < 6.36 ? 2.56 : 6.36) - p.z * .34;
      if (age <= 0 || age > 2.1) continue;
      const speed = size * (.11 + p.y * .55);
      const dx = Math.cos(p.x * tau) * speed;
      const dy = Math.sin(p.x * tau) * speed;
      const px = dx * age;
      const py = dy * age + .09 * size * age * age;
      ctx.globalAlpha = fade * (1 - age / 2.1);
      if (p.z > .85) {
        const s = size * (.003 + age * .019) * p.y;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(p.x * tau + age * 4);
        ctx.scale(Math.cos(12 * age), 1);
        ctx.fillStyle = "#6dffcf99";
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.lineTo(-s * .42, s * .71);
        ctx.lineTo(s * .31, s);
        ctx.fill();
        ctx.restore();
        continue;
      }
      ctx.strokeStyle = p.z > .6 ? "#ffda99" : "#b9ffee";
      ctx.lineWidth = .5 + p.z * 1.45;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px - dx * .018, py - (dy + .18 * size * age) * .018);
      ctx.stroke();
    }
    ctx.restore();
    if (deck) deck(ctx, time, cx, width, height, wide);
    climber(ctx, time, edge(-.08, 1, size, opening, time), size, cx * 2, height);
    ctx.restore();
  }

  return {
    resize, paint, focus,
    clear() { canvas.width = canvas.height = 1; }
  };
}
