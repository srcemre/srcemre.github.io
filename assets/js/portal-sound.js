// The cue is scheduled against the audio clock, entirely on a stamp press.
export function createPortalSound(button) {
  const Context = window.AudioContext || window.webkitAudioContext;
  let context, noise, master;
  let muted = false;

  function stop() {
    if (!master) return;
    const output = master;
    master = null;
    output.gain.setTargetAtTime(0, context.currentTime, .012);
    setTimeout(() => output.disconnect(), 100);
  }

  button.addEventListener("click", () => {
    muted = !muted;
    button.classList.toggle("muted", muted);
    button.setAttribute("aria-label", muted ? "Enable portal sound" : "Mute portal sound");
    if (master) master.gain.setTargetAtTime(muted ? 0 : .4, context.currentTime, .012);
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
  });

  function play() {
    if (!Context || muted) return;
    stop();
    context ??= new Context();
    if (context.state === "suspended") context.resume().catch(stop);
    const ctx = context;
    const start = ctx.currentTime + .02;
    master = ctx.createGain();
    master.gain.value = .4;
    master.connect(ctx.destination);

    if (!noise) {
      noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const samples = noise.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    }

    function voice(at, attack, length, from, to, level, pan, wind = false) {
      const source = wind ? ctx.createBufferSource() : ctx.createOscillator();
      const envelope = ctx.createGain();
      const position = ctx.createStereoPanner();
      const begin = start + at;
      const end = begin + length;
      let pitch;
      if (wind) {
        source.buffer = noise;
        source.loop = true;
        const filter = ctx.createBiquadFilter();
        filter.type = "bandpass";
        filter.Q.value = 1.5;
        pitch = filter.frequency;
        source.connect(filter).connect(envelope);
      } else {
        pitch = source.frequency;
        source.connect(envelope);
      }
      pitch.setValueAtTime(from, begin);
      pitch.exponentialRampToValueAtTime(to, end);
      position.pan.value = pan;
      envelope.gain.setValueAtTime(0, begin);
      envelope.gain.linearRampToValueAtTime(level, begin + attack);
      envelope.gain.exponentialRampToValueAtTime(.0001, end);
      envelope.connect(position).connect(master);
      source.start(begin);
      source.stop(end);
    }

    // Beating metal partials, two approaching low tones, then the fracture.
    [293.7, 296, 764, 1214].forEach((hz, i) =>
      voice(i * .012, .016, 2.8, hz, hz * .994, .105 / (1 + i), i % 2 ? .28 : -.28));
    voice(.15, 2.35, 3.9, 57, 113, .23, -.38);
    voice(.32, 2.2, 4.3, 87, 122, .17, .38);
    voice(.45, 2.12, 3.5, 155, 1250, .32, 0, true);
    voice(2.58, .04, 2.6, 105, 31, .46, 0);
    voice(2.58, .018, 1.3, 2600, 90, .47, 0, true);
    for (let i = 0; i < 14; i++) {
      const side = Math.random() * 1.6 - .8;
      voice(2.6 + Math.random() * .85, .003, .18, 4900, 800, .095, side, true);
    }
    // Three cards, claws striking the edge, then a chirp and a leap.
    [3.23, 3.48, 3.79].forEach((at, i) =>
      voice(at + .18, .14, .49, 3850, 480, .18, i === 1 ? .68 : -.68, true));
    voice(4.8, .005, .18, 2300, 330, .23, .12, true);
    voice(5.02, .03, .27, 610, 890, .047, .17);
    voice(5.16, .02, .25, 850, 380, .04, .17);
    voice(5.54, .06, .46, 1700, 190, .26, -.43, true);
    // Air blowing through the pass, followed by a soft resolving fifth.
    voice(2.85, 1.25, 4.3, 910, 240, .42, -.62, true);
    voice(3.36, 1.65, 4.2, 340, 730, .27, .65, true);
    voice(3.05, 1.2, 4.7, 146, 147, .11, -.18);
    voice(3.4, 1.55, 4.3, 221, 220, .08, .18);
    voice(5.63, .88, 1.65, 220, 1520, .28, 0, true);
    voice(6.53, .035, 1.9, 440, 440, .065, 0);
  }
  return { play, stop, available: Boolean(Context) };
}
