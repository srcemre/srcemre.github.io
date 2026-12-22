// Project each star toward the viewer. The same change in depth moves
// nearby stars farther across the screen than distant stars.
export function createStarfield(canvas) {
  const ctx = canvas.getContext("2d");
  const colors = ["#fcfaff", "#ffffff", "#c8d5ff", "#f5cfff", "#aff6ff"];
  const stars = [];
  const pointer = { x: 0, y: 0 };
  let width = 0, height = 0, scale = 1, frame, lastTime;
  let offsetX = 0;
  let offsetY = 0;
  let elapsed = 0;
  let boostTime = -1;
  let cometTime = 6;
  let comet;
  let moving = false;

  function reset(star, initial = false) {
    star.z = initial ? .16 + Math.random() * .84 : 1;
    star.x = (Math.random() - .5) * width * star.z;
    star.y = (Math.random() - .5) * height * star.z;
    star.speed = .03 + Math.random() * .066;
    star.size = .38 + Math.random() ** 3 * 1.15;
    star.phase = Math.random() * 6.28;
    star.color = colors[Math.floor(Math.random() * colors.length)];
    star.sparkle = Math.random() < .026;
  }

  function resize(redraw = true) {
    const nextWidth = canvas.clientWidth;
    const nextHeight = canvas.clientHeight;
    const nextScale = Math.min(devicePixelRatio || 1, 2);
    if (!nextWidth || !nextHeight) return;
    if (nextWidth === width && nextHeight === height && nextScale === scale && stars.length) return;

    width = nextWidth;
    height = nextHeight;
    scale = nextScale;
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    stars.length = 0;
    const count = Math.min(1200, Math.max(270, width * height / 1500));
    for (let i = 0; i < count; i++) {
      const star = {};
      reset(star, true);
      stars.push(star);
    }
    if (redraw) draw(0);
  }

  function drawComet() {
    if (elapsed > cometTime) {
      comet = {
        start: elapsed,
        x: width * (.58 + Math.random() * .5),
        y: height * Math.random() * .2
      };
      cometTime = elapsed + 12 + Math.random() * 16;
    }
    if (!comet) return;
    const progress = (elapsed - comet.start) / 1.45;
    if (progress >= 1) {
      comet = null;
      return;
    }
    const distance = Math.min(850, width * .8);
    const x = comet.x - distance * progress;
    const y = comet.y + distance * .48 * progress;
    const tail = ctx.createLinearGradient(x, y, x + distance * .2, y - distance * .096);
    tail.addColorStop(0, "#fff");
    tail.addColorStop(.15, "#c8faffbc");
    tail.addColorStop(1, "#b492ff00");
    ctx.globalAlpha = Math.sin(progress * Math.PI);
    ctx.strokeStyle = tail;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + distance * .2, y - distance * .096);
    ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(x, y, 1.7, 0, Math.PI * 2);
    ctx.fill();
  }

  function draw(dt) {
    if (canvas.clientWidth !== width || canvas.clientHeight !== height) {
      resize(false);
    }
    if (!width || !height) return;
    elapsed += dt;
    const boost = Math.min(1, (elapsed - boostTime) / .82);
    const warp = boost < 1 ? Math.sin(boost * Math.PI) ** 2 : 0;
    const ease = 1 - Math.exp(-6 * dt);
    offsetX += (pointer.x - offsetX) * ease;
    offsetY += (pointer.y - offsetY) * ease;
    ctx.clearRect(0, 0, width, height);

    for (const star of stars) {
      star.z -= dt * star.speed * (1 + 18 * warp);
      const depth = 1 - star.z;
      const x = width / 2 + star.x / star.z - offsetX * 24 * depth;
      const y = height / 2 + star.y / star.z - offsetY * 18 * depth;
      if (star.z < .08 || x < -10 || x > width + 10 || y < -10 || y > height + 10) {
        reset(star);
        continue;
      }

      const radius = star.size * (.76 + depth);
      const light = .65 + .25 * Math.sin(star.phase + elapsed * 1.6);
      ctx.globalAlpha = Math.min(1, depth * 12) * light;
      ctx.fillStyle = star.color;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();

      if (warp > .01) {
        const trail = warp * star.speed * 1.5;
        ctx.strokeStyle = star.color;
        ctx.lineWidth = radius;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - (x - width / 2) * trail, y - (y - height / 2) * trail);
        ctx.stroke();
      } else if (star.sparkle) {
        const arm = 4 + light * 4;
        ctx.beginPath();
        ctx.moveTo(x, y - arm);
        ctx.quadraticCurveTo(x + .6, y - .6, x + arm * .8, y);
        ctx.quadraticCurveTo(x + .6, y + .6, x, y + arm);
        ctx.quadraticCurveTo(x - .6, y + .6, x - arm * .8, y);
        ctx.quadraticCurveTo(x - .6, y - .6, x, y - arm);
        ctx.fill();
      }
    }
    drawComet();
    ctx.globalAlpha = 1;
  }

  function tick(now) {
    draw(Math.min((now - lastTime) / 1000, .05));
    lastTime = now;
    frame = requestAnimationFrame(tick);
  }

  function schedule() {
    cancelAnimationFrame(frame);
    if (moving && !document.hidden) {
      lastTime = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }

  window.addEventListener("resize", () => resize());
  window.addEventListener("pageshow", () => resize());
  window.visualViewport?.addEventListener("resize", () => resize());
  if (typeof ResizeObserver !== "undefined") {
    new ResizeObserver(() => resize()).observe(canvas);
  }
  document.addEventListener("visibilitychange", schedule);
  resize();

  return {
    setMotion(enabled) {
      moving = enabled;
      if (!moving) {
        offsetX = offsetY = pointer.x = pointer.y = 0;
        boostTime = -1;
        comet = null;
        draw(0);
      }
      schedule();
    },
    aim(x, y) {
      pointer.x = x;
      pointer.y = y;
    },
    jump() {
      if (moving) boostTime = elapsed;
    }
  };
}
