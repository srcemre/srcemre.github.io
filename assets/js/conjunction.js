import { createRift, smooth } from "./rift.js";
import { createPortalSound } from "./portal-sound.js";

export function createConjunction(stage, sky, onArrival) {
  const portal = document.querySelector(".conjunction");
  const button = stage.querySelector(".wolf");
  const toggle = document.querySelector(".sound");
  const audio = createPortalSound(toggle);
  const fields = Array.from(stage.querySelectorAll("[data-crossing]"), node => [node, node.textContent]);
  const origin = stage.querySelector(".birthplace");
  const originalLabel = origin.getAttribute("aria-label");
  let scene, start, frame, expiry;
  let alternate = false;
  let wide, scale, aimX = 0, aimY = 0, panX = 0, panY = 0;

  function prepare(flipped) {
    toggle.hidden = !flipped || !audio.available;
    if (flipped && !document.body.classList.contains("paused")) {
      scene ??= createRift(portal.querySelector("canvas"));
    }
  }

  function changeIdentity(enabled) {
    if (enabled === alternate) return;
    alternate = enabled;
    stage.classList.toggle("other-side", enabled);
    for (const [node, original] of fields) {
      node.textContent = enabled ? node.dataset.crossing : original;
    }
    origin.disabled = enabled;
    origin.setAttribute("aria-label", enabled ? "Origin: The Continent" : originalLabel);
    if (enabled) onArrival();
  }

  function resize() {
    wide = scene.resize();
    const limit = wide ? window.innerWidth * .57 : window.innerHeight * .67;
    scale = Math.min(wide ? .93 : .96, limit / stage.offsetWidth);
  }

  function pointer(event) {
    aimX = event.clientX / window.innerWidth - .5;
    aimY = event.clientY / window.innerHeight - .5;
  }

  function finish() {
    cancelAnimationFrame(frame);
    window.removeEventListener("resize", resize);
    window.removeEventListener("pointermove", pointer);
    const restoreFocus = document.activeElement === portal;
    portal.hidden = true;
    stage.inert = false;
    document.body.classList.remove("crossing");
    stage.style.removeProperty("--camera");
    stage.style.removeProperty("--spill");
    portal.style.removeProperty("--title");
    scene?.clear();
    sky.converge(0, 0);
    changeIdentity(true);
    if (restoreFocus) button.focus({ preventScroll: true });
    expiry = setTimeout(() => changeIdentity(false), 12000);
  }

  function skip() {
    if (portal.hidden) return false;
    audio.stop();
    finish();
    return true;
  }

  function tick(now) {
    const t = (now - start) / 1000;
    if (t >= 7.4) {
      finish();
      return;
    }
    const shift = smooth(.63, 2.05, t) * (1 - smooth(6.21, 7.38, t));
    panX += (aimX - panX) * .09;
    panY += (aimY - panY) * .09;
    const dx = (wide ? 15.5 : 0) + panX * 2;
    const dy = (wide ? 7 : 15) + panY * 1.6;
    const tilt = (wide ? -10 : -3) + panX * 7;
    stage.style.setProperty("--camera", `perspective(1250px) translate(${dx * shift}vw, ${dy * shift}vh)
      rotateY(${tilt * shift}deg) rotateX(${(4 - panY * 6) * shift}deg) scale(${1 - (1 - scale) * shift})`);
    const spill = smooth(2.32, 2.65, t) * (1 - smooth(6.3, 7.18, t));
    stage.style.setProperty("--spill", spill * (.7 + .17 * Math.cos((t - 2.65) * 9)));
    portal.style.setProperty("--title", smooth(3.06, 3.85, t) * (1 - smooth(5.79, 6.44, t)));
    sky.converge(smooth(0, 1.1, t) * (1 - smooth(6.1, 7, t)),
      smooth(1.3, 3.4, t) * (1 - smooth(5.9, 7.1, t)), scene.focus.x, scene.focus.y);
    scene.paint(t, panX, panY);
    if (t > 6.45) changeIdentity(true);
    frame = requestAnimationFrame(tick);
  }

  function play() {
    if (!portal.hidden) return;
    clearTimeout(expiry);
    changeIdentity(false);
    if (document.body.classList.contains("paused")) {
      finish();
      return;
    }
    prepare(true);
    portal.hidden = false;
    portal.focus({ preventScroll: true });
    stage.inert = true;
    document.body.classList.add("crossing");
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", pointer);
    aimX = aimY = panX = panY = 0;
    resize();
    start = performance.now();
    frame = requestAnimationFrame(tick);
    // Audio is optional, including in browsers that restrict Web Audio.
    try { audio.play(); } catch { toggle.hidden = true; }
  }

  portal.addEventListener("click", skip);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) skip();
  });
  return { play, prepare, skip };
}
