// Horizontal bounds of the individual glyphs in the passport's 220 × 34 strip.
const glyphs = [
  [-1, 26], [30, 22], [56, 25], [84, 23], [108, 25],
  [136, 25], [164, 24], [191, 14], [205, 14]
];
const stepMs = 50;
const glyphsPerLetter = 3;
const stepsPerGlyph = 2;
const letterSteps = glyphsPerLetter * stepsPerGlyph;
const initialDelayMs = 1500;
const pauseMs = 4500;

function createRune() {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  const use = document.createElementNS(ns, "use");
  use.setAttribute("href", "#passport-runes");
  svg.append(use);
  return svg;
}

function updateLetter({ cell, rune }, age, firstGlyph) {
  if (age === letterSteps) {
    rune.remove();
    return;
  }
  if (age < 0 || age > letterSteps || age % stepsPerGlyph !== 0) return;

  const [left, width] = glyphs[(firstGlyph + age / stepsPerGlyph) % glyphs.length];
  rune.setAttribute("viewBox", `${left} 0 ${width} 34`);
  if (age === 0) cell.append(rune);
}

export function createRuneWave(title) {
  // The original text stays in the layout and accessibility tree throughout.
  const layer = document.createElement("span");
  layer.className = "rune-wave";
  layer.setAttribute("aria-hidden", "true");
  const letters = Array.from(title.textContent, character => {
    const cell = document.createElement("span");
    cell.dataset.letter = character;
    layer.append(cell);
    return character === " " ? null : { cell, rune: createRune() };
  });

  let timer;
  let startGlyph = 0;
  const lastStep = letters.length - 1 + letterSteps;

  function reset() {
    clearTimeout(timer);
    layer.remove();
    title.classList.remove("decoding");
    for (const letter of letters) letter?.rune.remove();
  }

  function step(tick) {
    if (tick === 0) {
      title.append(layer);
      title.classList.add("decoding");
      startGlyph = (startGlyph + 1) % glyphs.length;
    }

    letters.forEach((letter, index) => {
      if (letter) updateLetter(letter, tick - index, startGlyph + index * 2);
    });

    if (tick < lastStep) {
      timer = setTimeout(() => step(tick + 1), stepMs);
    } else {
      reset();
      timer = setTimeout(() => step(0), pauseMs);
    }
  }

  return {
    setActive(active) {
      reset();
      if (active) timer = setTimeout(() => step(0), initialDelayMs);
    }
  };
}
