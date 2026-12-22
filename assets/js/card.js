import { createStarfield } from "./starfield.js";

const sky = createStarfield(document.querySelector("#starfield"));
const stage = document.querySelector(".stage");
const motionToggle = document.querySelector(".motion");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let moving;

function releaseTilt() {
  stage.classList.remove("tracking");
  stage.style.removeProperty("--pitch");
  stage.style.removeProperty("--yaw");
}

function setMotion(enabled) {
  moving = enabled;
  document.body.classList.toggle("paused", !enabled);
  document.body.classList.toggle("motion-enabled", enabled);
  motionToggle.setAttribute("aria-label", enabled ? "Pause motion" : "Play motion");
  releaseTilt();
  sky.setMotion(enabled);
}

setMotion(!reducedMotion.matches);
motionToggle.hidden = false;
motionToggle.addEventListener("click", () => setMotion(!moving));
reducedMotion.addEventListener("change", event => setMotion(!event.matches));

// Measure the untransformed stage so that tilting the card never moves
// the point used to calculate its own tilt.
function tilt(event) {
  if (!moving || !event.isPrimary) return;
  const bounds = stage.getBoundingClientRect();
  const x = Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width));
  const y = Math.max(0, Math.min(1, (event.clientY - bounds.top) / bounds.height));
  stage.classList.add("tracking");
  stage.style.setProperty("--pitch", (0.5 - y) * 13 + "deg");
  stage.style.setProperty("--yaw", (x - 0.5) * 16 + "deg");
  stage.style.setProperty("--light-x", x * 100 + "%");
  stage.style.setProperty("--light-y", y * 100 + "%");
}

stage.addEventListener("pointermove", tilt);
stage.addEventListener("pointerleave", releaseTilt);
window.addEventListener("pointermove", event => {
  if (!moving || !event.isPrimary) return;
  sky.aim(2 * event.clientX / innerWidth - 1, 2 * event.clientY / innerHeight - 1);
});
document.addEventListener("pointerleave", () => sky.aim(0, 0));
