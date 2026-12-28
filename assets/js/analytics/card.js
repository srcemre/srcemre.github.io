// Only send identifiers defined by the site, never link URLs or DOM text.
function observeLinks(track) {
  function activate(event) {
    if (event.type === "auxclick" && event.button !== 1) return;

    const link = event.target.closest("a[data-social], a[data-project]");
    if (!link) return;
    const { social, project } = link.dataset;
    if (social) track("social_click", { social_platform: social });
    else if (project) track("project_click", { project_id: project });
  }

  document.addEventListener("click", activate);
  document.addEventListener("auxclick", activate);
}

function observeDiscoveries(stage, track) {
  const eggs = stage.querySelectorAll("[data-egg]");
  const remaining = new Set(Array.from(eggs, button => button.dataset.egg));
  for (const button of eggs) {
    const egg = button.dataset.egg;
    button.addEventListener("click", () => {
      track("easter_egg", { egg_name: egg });
      if (remaining.delete(egg) && remaining.size === 0) track("all_eggs_found");
    });
  }

  for (const button of stage.querySelectorAll("[data-world]")) {
    const world = button.dataset.world;
    button.addEventListener("click", () => {
      if (world === "seal") track("seal_click");
      else track("stamp_click", { world });
    });
  }
}

function observeFaces(stage, track) {
  let side = stage.classList.contains("flipped") ? "back" : "front";
  let startedAt = null;
  let viewed = false;

  function start() {
    if (document.hidden || startedAt !== null) return;
    startedAt = performance.now();
    if (!viewed) {
      viewed = true;
      track("card_view");
    }
  }

  // A tab switch may fire both visibilitychange and pagehide. Flush only once.
  function stop() {
    if (startedAt === null) return;
    const elapsed = Math.round(performance.now() - startedAt);
    startedAt = null;
    if (elapsed > 0) track("card_side_time", { card_side: side, visible_seconds: elapsed / 1000 });
  }

  stage.addEventListener("card:flip", ({ detail: { to, method } }) => {
    stop();
    track("card_flip", { from: side, to, method });
    side = to;
    start();
  });
  document.addEventListener("visibilitychange", () => document.hidden ? stop() : start());
  window.addEventListener("pagehide", stop);
  window.addEventListener("pageshow", start);
  start();

  const viewport = window.visualViewport;
  if (!viewport) return;
  let zoomed = viewport.scale > 1;
  viewport.addEventListener("resize", () => {
    const next = viewport.scale > 1;
    if (next && !zoomed && !document.hidden) track("card_zoom", { card_side: side });
    zoomed = next;
  });
}

export function observeCard(track) {
  observeLinks(track);
  const stage = document.querySelector(".stage");
  if (!stage) return;

  observeFaces(stage, track);
  observeDiscoveries(stage, track);
  document.querySelector(".motion").addEventListener("click", () => {
    track("motion_toggle", {
      motion_state: document.body.classList.contains("paused") ? "paused" : "playing"
    });
  });
}
