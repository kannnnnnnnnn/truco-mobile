const samples = {
  slideTouch: [
    [0, 2900, 0],
    [12625, 2900, 0],
    [25250, 2900, 0],
  ],
  play: [
    [0, 11025, 3351],
    [12625, 11025, 3351],
    [25250, 11025, 3351],
    [37875, 11025, 3351],
  ],
  shuffle: [[50500, 22491, 8820]],
  deal: [
    [74591, 26019, 3174],
    [102210, 26019, 3174],
  ],
  flip: [[129829, 12348, 5997]],
  collect: [
    [143777, 12348, 2734],
    [157725, 12348, 2734],
  ],
  lost: [[171673, 23417, 4311]],
  won: [[196690, 23417, 8722]],
};
const audioFile = fetch("table.wav")
  .then((response) => {
    if (!response.ok) throw Error("Missing card audio");
    return response.arrayBuffer();
  })
  .catch(() => null);
const levels = {
  shuffle: 0.38,
  deal: 0.68,
  slideTouch: 0.17,
  play: 0.76,
  flip: 0.52,
  collect: 0.32,
  won: 0.39,
  lost: 0.27,
};
function createCardSounds(context, output = context.destination) {
  const active = new Set();
  const last = {};
  let generation = 0;
  const ready = audioFile
    .then((data) => data && context.decodeAudioData(data.slice(0)))
    .catch(() => null);
  function cue(name, delay = 0) {
    const touch = name === "touch";
    if (touch) name = "slideTouch";

    const choices = samples[name];
    const variants = choices.filter((t) => t !== last[name]);
    const take = variants.length
      ? variants[Math.floor(Math.random() * variants.length)]
      : choices[0];
    last[name] = take;
    const [offset, length, peak] = take;
    const when = context.currentTime + delay;
    const token = generation;
    ready.then((buffer) => {
      if (!buffer || generation !== token) return;
      const node = context.createBufferSource();
      const volume = context.createGain();
      volume.gain.value = levels[name] * (0.92 + 0.08 * Math.random());
      node.buffer = buffer;
      node.connect(volume).connect(output);
      active.add(node);
      node.onended = () => active.delete(node);
      node.start(
        Math.max(context.currentTime, when),
        offset / 44100,
        length / 44100,
      );
    });
  }
  return {
    ready,
    cue,
    stop() {
      generation++;
      for (const node of active) node.stop();
      active.clear();
    },
  };
}

function createMixer(context, settings) {
  const guard = context.createDynamicsCompressor();
  guard.threshold.value = -5;
  guard.knee.value = 5;
  guard.ratio.value = 12;
  guard.attack.value = 0.003;
  guard.release.value = 0.14;
  guard.connect(context.destination);
  const channels = {};
  for (const key of Object.keys(settings)) {
    const bus = context.createGain();
    bus.gain.value = settings[key] / 100;
    bus.connect(guard);
    channels[key] = bus;
  }
  return channels;
}

function createMusic(context, output) {
  const duckBus = context.createGain();
  duckBus.connect(output);
  const tracks = new Map();
  let stakes = 1,
    critical = false,
    finished = false;
  const load = (name) => {
    if (!tracks.has(name))
      tracks.set(
        name,
        fetch(name + ".mp3")
          .then((r) => r.arrayBuffer())
          .then((bytes) => context.decodeAudioData(bytes))
          .catch((e) => {
            tracks.delete(name);
            throw e;
          }),
      );
    return tracks.get(name);
  };
  function intensity(value, point = false, over = false) {
    stakes = value;
    critical = point;
    finished = over;
    if (current?.name !== "table") return;
    const levels = finished
      ? [0.026, 0, 0]
      : critical
        ? [0.085, 0.078, 0.24]
        : [
            stakes >= 9 ? 0.13 : 0.21,
            stakes >= 3 ? 0.16 : 0,
            stakes >= 6 ? 0.19 : 0,
          ];
    if (stakes === 12 && !finished) levels.splice(0, 3, 0.09, 0.245, 0.27);
    current.parts.forEach(({ bus }, i) =>
      bus.gain.setTargetAtTime(levels[i], context.currentTime, 0.15),
    );
  }
  function hush(){
    if(current?.name!=="table"||document.hidden)return
    const now=context.currentTime,g=current.lift.gain
    g.cancelScheduledValues(now)
    g.setTargetAtTime(.05,now,.055)
    g.setTargetAtTime(1,now+.72,.28)
  }
  function accent(amount) {
    if (!current || document.hidden) return;
    const now = context.currentTime;
    const g = current.lift.gain;
    g.cancelScheduledValues(now);
    g.setTargetAtTime(
      { 3: 0.055, 6: 0.038, 9: 0.022, 12: 0.008 }[amount],
      now,
      0.025,
    );
    g.setTargetAtTime(1, now + 0.48 + amount * 0.038, 0.19);
  }

  let current,
    desired = "",
    speaking = false,
    revision = 0;
  function mix() {
    duckBus.gain.setTargetAtTime(
      document.hidden ? 0 : speaking ? 0.32 : 1,
      context.currentTime,
      speaking ? 0.026 : 0.23,
    );
  }
  function fadeOut(seconds) {
    if (!current) return;
    const { parts, gain } = current;
    const now = context.currentTime;
    const level = gain.value;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(level, now);
    gain.linearRampToValueAtTime(0, now + seconds);
    parts.forEach(({ node }) => node.stop(now + seconds));
    current = null;
  }
  async function select(name) {
    const track =
      name === "table" && profile.city ? "city" + profile.city : name;
    if (desired === track) return;
    desired = track;
    const token = ++revision;
    if (!name) {
      fadeOut(0.025);
      return;
    }
    try {
      const buffers = await Promise.all(
        (name === "table" ? [track, "groove", "drive"] : [name]).map(load),
      );
      if (token !== revision) return;
      const gain = context.createGain(),
        lift = context.createGain();
      gain.connect(lift).connect(duckBus);
      const parts = buffers.map((buffer, i) => {
        const node = context.createBufferSource(),
          bus = context.createGain();
        node.buffer = buffer;
        node.loop = true;
        if (name === "table") node.loopEnd = 40;
        bus.gain.value = i ? 0 : name === "menu" ? 0.3 : 0.21;
        node.connect(bus).connect(gain);
        return { node, bus };
      });
      const fade = current ? 0.5 : 0.16;
      fadeOut(fade);
      const now = context.currentTime + 0.02;
      gain.gain.setValueAtTime(0, context.currentTime);
      gain.gain.linearRampToValueAtTime(1, now + fade);
      for (const part of parts) part.node.start(now);
      current = { name, parts, gain: gain.gain, lift };
      intensity(stakes, critical, finished);
    } catch {
      tracks.delete(name);
      if (token === revision) desired = "";
    }
  }
  document.addEventListener("visibilitychange", mix);
  mix();
  return {
    select,
    intensity,
    accent,hush,
    duck(value) {
      speaking = value;
      mix();
    },
  };
}
