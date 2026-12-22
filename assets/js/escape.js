// Original card frames. All three paintings come from the supplied still.
const cards = [
  { name: "CIRI", value: 9, crop: [10, 265, 129, 194], color: "#275862", start: 3.23, side: -1, drop: -.21 },
  { name: "GERALT", value: 12, crop: [157, 216, 165, 248], color: "#862c24", start: 3.48, side: 1, drop: .12 },
  { name: "KAER MORHEN", value: 7, crop: [165, 0, 188, 282], color: "#44316c", start: 3.79, side: -1, drop: .34 }
];

function face(photo, card) {
  const canvas = document.createElement("canvas");
  canvas.width = 180;
  canvas.height = 280;
  const ctx = canvas.getContext("2d");
  const gold = ctx.createLinearGradient(0, 0, 175, 220);
  ["#ae7029", "#fff2b4", "#ce9146", "#ffeab2", "#a9703a"].forEach((c, i) => gold.addColorStop(i / 4, c));
  ctx.fillStyle = "#18131b";
  ctx.fillRect(0, 0, 180, 280);
  ctx.strokeStyle = gold;
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 172, 272);
  ctx.lineWidth = 2;
  ctx.strokeRect(11, 11, 158, 258);
  if (card) {
    ctx.drawImage(photo, ...card.crop, 14, 14, 152, 226);
    ctx.fillStyle = card.color;
    ctx.fillRect(14, 222, 152, 44);
    ctx.fillRect(16, 13, 37, 73);
    ctx.beginPath();
    ctx.arc(34, 35, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.fillStyle = "#fff5d4";
    ctx.font = "bold 32px Georgia, serif";
    ctx.fillText(card.value, 34, 46);
    ctx.font = "bold 21px Georgia, serif";
    ctx.fillText(card.name, 90, 252, 141);
    ctx.fillStyle = gold;
    ctx.fillRect(12, 221, 156, 3);
    ctx.fillText("✦", 34, 81);
  } else {
    ctx.translate(90, 140);
    for (let i = 0; i < 12; i++) {
      ctx.rotate(Math.PI / 12);
      ctx.beginPath();
      ctx.ellipse(0, 0, 26, 68, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  return canvas;
}

export function createDeck(photo) {
  const front = cards.map(card => face(photo, card));
  const back = face(photo);
  return (ctx, time, cx, width, height, wide) => {
    cards.forEach(({ start, side, drop }, i) => {
      const t = (time - start) / 1.36;
      if (t <= 0 || t >= 1) return;
      // Project a spinning card along its outward, ballistic flight.
      const depth = 1.45 - t * .65;
      const run = side < 0 ? cx : width - cx;
      const x = side * run * 1.15 * t / depth;
      const y = height * (wide ? 1 : .5) * (drop * t - (.83 - i * .22) * t * (1 - t)) / depth;
      const yaw = side * (t - .58) * 5.65;
      const roll = side * (t * 4.45 - 2.05);
      const scale = Math.min(height, width * 1.52) * (.048 + t * .24) / (280 * depth);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(roll);
      ctx.transform(scale * Math.cos(yaw), scale * .2 * Math.sin(yaw), 0, scale, 0, 0);
      ctx.globalAlpha *= Math.min(1, t * 9);
      ctx.shadowColor = "#000b";
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 6;
      ctx.drawImage(Math.cos(yaw) > 0 ? front[i] : back, -90, -140);
      ctx.restore();
    });
  };
}

const clamp = n => Math.max(0, Math.min(1, n));
function rise(x) {
  const t = clamp(x);
  return t * t * (3 - 2 * t);
}

// A small nocturnal climber. Its hands stay pinned to the moving edge until
// takeoff, while its hips compress and its tail trails the change of direction.
export function climber(ctx, time, anchor, span, width, height) {
  if (time < 4.46 || time > 6.4) return;
  const climb = rise((time - 4.46) / .55);
  const coil = rise((time - 5.26) / .29);
  const jump = Math.max(0, (time - 5.55) / .84);
  const extend = rise(jump * 5);
  const crouch = coil * (1 - extend);
  const size = span * .00165 * (.38 + .62 * climb + .84 * jump);
  const x = anchor.x + size * (climb * 55 - 37 + crouch * 12) - jump * (width * .72 + span * .38);
  const y = anchor.y + size * (65 - 68 * climb + 20 * crouch) - height * jump * (1.04 - .79 * jump);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  ctx.globalAlpha *= climb;
  ctx.lineJoin = ctx.lineCap = "round";
  function curve(path, fill, stroke, line = 1.6) {
    const shape = new Path2D(path);
    if (fill) { ctx.fillStyle = fill; ctx.fill(shape); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = line; ctx.stroke(shape); }
  }
  const ink = "#090914";
  const fur = ctx.createLinearGradient(-43, -65, 16, 31);
  fur.addColorStop(0, "#48766a");
  fur.addColorStop(.4, "#27233a");
  fur.addColorStop(.9, ink);
  const light = "#98ffd6";
  const tip = 98 + 16 * Math.sin(time * 9);
  const tail = "M11 40 Q61 96 73 33 T" + (115 + extend * 40) + " " + (tip - 116 + extend * 49);
  curve(tail, null, "#51bba0", 8);
  curve(tail, null, ink, 6);
  // Hind feet fold beneath the body before springing back.
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.translate(s * 13, 29);
    ctx.rotate(extend * -1.32 + s * .22);
    ctx.scale(s, 1 - crouch * .54);
    curve("M-4 -9 Q24 -31 31 4 L16 29 30 37 11 35 6 43 3 34 8 7 Q-7 21 -4 -9Z", fur, "#66c9b5");
    ctx.restore();
  }
  curve("M-22 -17 Q-31 7 -22 28 L-28 39 -16 37 Q6 56 26 31 L34 34 26 18 30 -15Z", fur, light);
  for (const s of [-1, 1]) {
    const reach = rise((time - (s < 0 ? 5.48 : 5.54)) / .1);
    const handX = ((anchor.x - x) / size + s * 3) * (1 - reach) - reach * (59 - 18 * s);
    const handY = ((anchor.y - y) / size + s * 28) * (1 - reach) - reach * (33 - 20 * s);
    const arm = "M" + s * 18 + " 2 Q" + s * 64 + " " + (s * 24 + 30) + " " + handX + " " + handY;
    curve(arm, null, "#77c6ae", 14);
    curve(arm, null, ink, 11);
    ctx.save();
    ctx.translate(handX, handY);
    curve("M5 -7Q-7 -15 -14 -4L-4 -5 -14 4 -3 2 -10 10 6 6Z", ink, "#d3d9bb");
    ctx.restore();
  }
  ctx.translate(-8 - extend * 13, -23 + 3 * Math.sin(time * 11));
  ctx.rotate(.18 * Math.sin(time * 9) - extend * .37);
  curve("M-29 -16L-68 -41Q-61 -7 -36 1L-45 7 -33 10 -37 19 -28 17Q0 49 29 17L39 19 33 10 44 5 36 2Q63 -8 68 -46L28 -17 32 -31 15 -23 9 -36 -1 -24 -19 -34 -15 -24Z", fur, light, 2);
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.scale(s, 1);
    curve("M8 -22Q31 -38 20 -58Q44 -39 25 -15Z", "#15152a", "#95e9c9");
    curve("M13 -2L30 -9Q27 15 6 10Z", ink);
    if (Math.abs(time - 5.16) > .045) {
      ctx.shadowColor = "#ff7800";
      ctx.shadowBlur = 7;
      curve("M6 2L28 -6Q21 13 6 6Z", "#ffb32c");
      curve("M14 0L19 -2 16 8Z", ink);
    }
    ctx.restore();
  }
  curve("M-17 15Q-5 20 16 14L9 24 6 18 -6 19 -11 25Z", "#e4d9b6");
  ctx.restore();
}
