import { createRuneWave } from "./effects/rune-wave.js";
import { createStarfield } from "./starfield.js";

const sky = createStarfield(document.querySelector("#starfield"));
const stage = document.querySelector(".stage");
const front = stage.querySelector(".front");
const back = stage.querySelector(".back");
const runeWave = createRuneWave(front.querySelector(".occupation"));
const caption = back.querySelector('[role="status"]');
const returnAddress = caption.textContent;
const motionToggle = document.querySelector(".motion");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let moving;
let flipped = false;
let touchStart;
let captionTimer;
let stampAnimations = [];
let x = .5, y = .5, targetX = .5, targetY = .5;
let tiltFrame = null, lastTiltTime;

function releaseTilt() {
  stage.classList.remove("tracking");
  targetX = targetY = .5;
  stage.style.removeProperty("--foil-angle");
  if (moving) {
    if (x !== .5 || y !== .5) scheduleTilt();
    return;
  }
  cancelAnimationFrame(tiltFrame);
  tiltFrame = null;
  x = y = .5;
  stage.style.removeProperty("--pitch");
  stage.style.removeProperty("--yaw");
}

function clearStampAnimations() {
  for (const animation of stampAnimations) animation.cancel();
  stampAnimations = [];
}

function syncRuneWave() {
  runeWave.setActive(moving && !flipped && !document.hidden);
}
document.addEventListener("visibilitychange", syncRuneWave);

function setMotion(enabled) {
  moving = enabled;
  document.body.classList.toggle("paused", !enabled);
  document.body.classList.toggle("motion-enabled", enabled);
  motionToggle.setAttribute("aria-label", enabled ? "Pause motion" : "Play motion");
  clearStampAnimations();
  releaseTilt();
  sky.setMotion(enabled);
  syncRuneWave();
}

setMotion(!reducedMotion.matches);
motionToggle.hidden = false;
motionToggle.addEventListener("click", () => setMotion(!moving));
reducedMotion.addEventListener("change", event => setMotion(!event.matches));

// Measure the untransformed stage so that tilting the card never moves
// the point used to calculate its own tilt.
function tilt(event) {
  if (!moving || !event.isPrimary || stage.classList.contains("zoomed")) return;
  const bounds = stage.getBoundingClientRect();
  targetX = Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width));
  targetY = Math.max(0, Math.min(1, (event.clientY - bounds.top) / bounds.height));
  stage.classList.add("tracking");
  scheduleTilt();
}

function scheduleTilt() {
  if (tiltFrame !== null) return;
  lastTiltTime = performance.now();
  tiltFrame = requestAnimationFrame(updateTilt);
}

function updateTilt(now) {
  // Smooth once per frame, independent of pointer and display refresh rates.
  const tracking = stage.classList.contains("tracking");
  const dt = Math.max(0, now - lastTiltTime);
  lastTiltTime = now;
  const ease = 1 - Math.exp(-dt / (tracking ? 45 : 85));
  x += (targetX - x) * ease;
  y += (targetY - y) * ease;
  const settled = Math.max(Math.abs(targetX - x), Math.abs(targetY - y)) < .0005;
  if (settled) {
    x = targetX;
    y = targetY;
  }
  tiltFrame = settled ? null : requestAnimationFrame(updateTilt);
  stage.style.setProperty("--pitch", (0.5 - y) * 13 + "deg");
  stage.style.setProperty("--yaw", (x - 0.5) * 16 + "deg");
  if (!tracking) return;
  stage.style.setProperty("--light-x", x * 100 + "%");
  stage.style.setProperty("--light-y", y * 100 + "%");
  stage.style.setProperty("--foil-angle", 18 + (x - .5) * 170 + (y - .5) * 85 + "deg");
}

stage.addEventListener("pointermove", tilt);
stage.addEventListener("pointerleave", releaseTilt);
window.addEventListener("pointermove", event => {
  if (!moving || !event.isPrimary || stage.classList.contains("zoomed")) return;
  sky.aim(2 * event.clientX / innerWidth - 1, 2 * event.clientY / innerHeight - 1);
});
document.addEventListener("pointerleave", () => sky.aim(0, 0));

function flip(method) {
  flipped = !flipped;
  syncRuneWave();
  const next = flipped ? back : front;
  const previous = flipped ? front : back;
  clearTimeout(captionTimer);
  clearStampAnimations();
  caption.textContent = returnAddress;
  message.textContent = "";
  releaseTilt();
  stage.classList.toggle("flipped", flipped);
  next.inert = false;
  next.removeAttribute("aria-hidden");
  if (method === "keyboard" || method === "escape") {
    next.querySelector(".flip").focus({ preventScroll: true });
  }
  previous.inert = true;
  previous.setAttribute("aria-hidden", "true");
  sky.jump();
  stage.dispatchEvent(new CustomEvent("card:flip", {
    detail: { method, to: flipped ? "back" : "front" }
  }));
}

stage.querySelectorAll(".flip").forEach(button => {
  button.addEventListener("click", event => flip(event.detail === 0 ? "keyboard" : "button"));
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && flipped) flip("escape");
});

// Let the browser pan a zoomed card without turning it over.
function syncZoom() {
  const zoomed = window.visualViewport.scale > 1;
  stage.classList.toggle("zoomed", zoomed);
  if (zoomed) {
    touchStart = null;
    releaseTilt();
  }
}
if (window.visualViewport) {
  syncZoom();
  window.visualViewport.addEventListener("resize", syncZoom);
}

stage.addEventListener("pointerdown", event => {
  if (event.pointerType !== "touch") return;
  touchStart = event.isPrimary && !stage.classList.contains("zoomed") ? { x: event.clientX, y: event.clientY } : null;
  tilt(event);
});
stage.addEventListener("pointercancel", () => {
  touchStart = null;
  releaseTilt();
  sky.aim(0, 0);
});
stage.addEventListener("pointerup", event => {
  if (event.pointerType !== "touch") return;
  releaseTilt();
  sky.aim(0, 0);
  if (!touchStart) return;
  const dx = Math.abs(event.clientX - touchStart.x);
  const dy = Math.abs(event.clientY - touchStart.y);
  touchStart = null;
  if (dx > 50 && dx > 1.5 * dy) flip("swipe");
});

// Repeated taps restart the same effect, including its dismissal timer.
function reveal(button, target, className, duration) {
  let timer;
  button.addEventListener("click", () => {
    clearTimeout(timer);
    target.classList.add(className);
    for (const animation of target.getAnimations()) {
      if (animation.animationName === "flight") animation.currentTime = 0;
    }
    timer = setTimeout(() => target.classList.remove(className), duration);
  });
}

const portrait = stage.querySelector(".portrait");
reveal(portrait, portrait, "winking", 520);
reveal(stage.querySelector(".serial"), document.querySelector(".saucer"), "visible", 3000);
reveal(stage.querySelector(".birthplace"), document.querySelector(".androsone"), "visible", 5000);

const message = stage.querySelector(".message");
let expiryTimer;
stage.querySelector(".expiry").addEventListener("click", () => {
  clearTimeout(expiryTimer);
  message.textContent = "Still valid in this timeline.";
  expiryTimer = setTimeout(() => { message.textContent = ""; }, 3200);
});

// The engraved curves are static. Only the foil and the card move.
function engrave(group, center, rx, ry, angle) {
  const ellipse = document.createElementNS("http://www.w3.org/2000/svg", "ellipse");
  ellipse.setAttribute("cx", center.x);
  ellipse.setAttribute("cy", center.y);
  ellipse.setAttribute("rx", rx);
  ellipse.setAttribute("ry", ry);
  ellipse.setAttribute("transform", `rotate(${angle} ${center.x} ${center.y})`);
  group.append(ellipse);
}

const rosette = back.querySelector(".rosette");
const orbits = document.querySelector("#card-map .orbits");
for (let i = 0; i < 48; i++) {
  engrave(rosette, { x: 150, y: 150 }, 103, 83, i * 3.75);
  engrave(orbits, { x: 500, y: 300 }, 260 + i * 5.8, 99 + i * 2.2, -11 + 21 * Math.sin(i * .09));
}

const impressions = {
  earth: {
    text: "Visa approved. Please blend in.",
    frames: ["scale(1)", "scale(1.23)", "scale(.91)", "scale(1.06)", "scale(1)"]
  },
  mars: {
    text: "Denied. Too many bugs on board.",
    frames: ["translateX(0)", "translateX(-6%)", "translateX(6%)", "translateX(-4%)", "translateX(3%)", "translateX(0)"]
  },
  pluto: {
    text: "Still a planet in my heart.",
    frames: ["rotate(0deg)", "rotate(-12deg)", "rotate(11deg)", "rotate(-6deg)", "rotate(0deg)"]
  },
  home: {
    text: "Welcome home, invader.",
    frames: ["translateY(0)", "translateY(-17%)", "translateY(2%)", "translateY(-8%)", "translateY(0)"]
  },
  seal: { text: "Scan complete. Clearance granted." }
};

back.querySelectorAll("[data-world]").forEach(button => {
  const world = button.dataset.world;
  const impression = impressions[world];
  button.addEventListener("click", () => {
    clearTimeout(captionTimer);
    caption.textContent = impression.text;
    captionTimer = setTimeout(() => { caption.textContent = returnAddress; }, 3200);
    if (!moving) return;

    clearStampAnimations();
    if (world === "seal") {
      const foil = button.querySelector(".foil");
      stampAnimations.push(
        foil.animate({ transform: ["rotate(0deg)", "rotate(360deg)"] }, { duration: 990, easing: "ease-in-out" }),
        button.animate({ transform: ["scale(1)", "scale(1.09)", "scale(1)"] }, 660)
      );
      sky.jump();
    } else {
      const stamp = button.querySelector("svg");
      stampAnimations.push(stamp.animate({ transform: impression.frames }, {
        duration: world === "mars" ? 380 : 550,
        easing: "ease-out"
      }));
    }
  });
});
