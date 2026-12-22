export function setupWallet(stage, onChange) {
  const sheet = stage.querySelector(".project-sheet");
  const card = stage.querySelector(".tilt");
  const projects = sheet.querySelector(".pull-tab");
  const home = sheet.querySelector(".return-tab");
  const heading = sheet.querySelector("h1");
  const isOpen = () => stage.classList.contains("projects-open");
  let drag;
  let moved = false;
  let slide;

  function stopMotion() {
    slide?.cancel();
    slide = null;
  }

  // Both URLs also render directly in Jekyll. Keep the current sky and
  // card face alive when moving between them within the wallet.
  function show(open, distance = 0) {
    if (open === isOpen()) return;
    stopMotion();
    stage.classList.toggle("projects-open", open);
    card.inert = open;
    document.title = `Emre Saraç | ${open ? "Projects" : "Galactic Business Card"} 🪐`;
    (open ? heading : projects).focus({ preventScroll: true });
    onChange();
    if (document.body.classList.contains("paused")) return;

    // Swap the stacking order while the sheet is furthest out.
    const direction = open ? 1 : -1;
    const start = open ? 1 : 3;
    const end = open ? 3 : 1;
    const out = { translate: `${direction * 34}% -3%`, rotate: `${direction * 6}deg` };
    slide = sheet.animate([
      { translate: `${distance}% 0`, rotate: `${distance * .13}deg`, zIndex: start, easing: "ease-out" },
      { ...out, offset: .38, zIndex: start },
      { ...out, offset: .39, zIndex: end, easing: "cubic-bezier(.18,.85,.27,1.08)" },
      { translate: "0% 0", rotate: "0deg", zIndex: end }
    ], 560 - Math.abs(distance) * 4);
  }

  function navigate(open, distance) {
    if (open === isOpen()) return;
    history.pushState(null, "", open ? projects.href : home.href);
    show(open, distance);
  }

  window.addEventListener("popstate", () => {
    show(location.pathname.replace(/\/?$/, "/") === projects.pathname);
  });
  sheet.addEventListener("click", event => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    if (moved && event.detail > 0) {
      event.preventDefault();
      return;
    }
    const tab = event.target.closest(".pull-tab, .return-tab");
    if (!tab) return;
    event.preventDefault();
    navigate(tab === projects);
  });

  sheet.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0) return;
    moved = false;
    if (event.target.closest(".source-link") || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    drag = { id: event.pointerId, x: event.clientX, distance: 0 };
    // Capture on the link itself so a stationary tap is still a native click.
    (event.target.closest("a") || sheet).setPointerCapture(event.pointerId);
  });
  sheet.addEventListener("pointermove", event => {
    if (event.pointerId !== drag?.id) return;
    const dx = event.clientX - drag.x;
    if (!moved && Math.abs(dx) < 5) return;
    moved = true;
    const direction = isOpen() ? -1 : 1;
    drag.distance = direction * Math.max(0, Math.min(34, direction * dx * 100 / sheet.offsetWidth));
    if (document.body.classList.contains("paused")) return;
    sheet.classList.add("pulling");
    sheet.style.translate = `${drag.distance}% 0`;
    sheet.style.rotate = `${drag.distance * .13}deg`;
  });

  function release(event) {
    if (event.pointerId !== drag?.id) return;
    const { distance } = drag;
    drag = null;
    sheet.classList.remove("pulling");
    sheet.style.translate = "";
    sheet.style.rotate = "";
    if (event.type === "pointerup" && Math.abs(distance) >= 6) navigate(!isOpen(), distance);
  }
  sheet.addEventListener("pointerup", release);
  sheet.addEventListener("pointercancel", release);
  sheet.addEventListener("lostpointercapture", release);

  return {
    get open() { return isOpen(); },
    close: () => navigate(false),
    stopMotion
  };
}
