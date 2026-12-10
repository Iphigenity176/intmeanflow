"use strict";

const models = [
  ["reference", "Reference audio", ""],
  ["base32", "F5 Base", "NFE = 32"],
  ["imf4", "F5 Base × IMF", "NFE = 4"],
  ["imf3", "F5 Base × IMF", "NFE = 3"],
  ["imf2", "F5 Base × IMF", "NFE = 2"],
];
const list = document.querySelector("#sample-list");
const media = new Audio();
media.preload = "none";
let active;

function element(tag, className, value) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (value !== undefined) node.textContent = value;
  return node;
}

function makeWave(parent, peaks) {
  return peaks.map((height) => {
    const bar = element("i");
    bar.style.setProperty("--height", Math.round(height * 100) + "%");
    parent.append(bar);
    return bar;
  });
}

function timestamp(seconds) {
  const whole = Math.floor(seconds);
  return Math.floor(whole / 60) + ":" + String(whole % 60).padStart(2, "0");
}

function update(track, playing = false) {
  const seconds = track.position || 0;
  track.play.dataset.playing = String(playing);
  track.play.setAttribute("aria-label", (playing ? "Pause " : "Play ") + track.name);
  track.seek.value = seconds;
  track.seek.setAttribute("aria-valuetext", timestamp(seconds) + " of " + timestamp(track.duration));
  track.stamp.textContent = timestamp(seconds) + " / " + timestamp(track.duration);
  track.bars.forEach((bar, i) => bar.classList.toggle("elapsed", (i + 1) / track.bars.length <= seconds / track.duration));
}

function select(track) {
  if (active === track) return;
  media.pause();
  if (active) {
    active.card.classList.remove("active");
    update(active);
  }
  active = track;
  track.card.classList.add("active");
  track.error.hidden = true;
  media.src = track.src;
  if (track.position) media.currentTime = track.position;
  update(track);
}

media.addEventListener("timeupdate", () => {
  if (!active) return;
  active.position = media.currentTime;
  update(active, !media.paused);
});
for (const event of ["play", "pause"]) {
  media.addEventListener(event, () => { if (active) update(active, !media.paused); });
}
media.addEventListener("ended", () => {
  if (!active) return;
  media.currentTime = 0;
  active.position = 0;
  update(active);
});
media.addEventListener("error", () => { if (active) active.error.hidden = false; });

function trackCard(clip, model, steps, sampleId) {
  const card = element("div", "track");
  const title = element("span", "track-kind", model);
  const detail = element("div", "track-steps", steps);
  if (!steps) detail.setAttribute("aria-hidden", "true");

  const controls = element("div", "track-control");
  const play = element("button", "play");
  play.type = "button";
  const icon = element("span", "play-icon");
  icon.setAttribute("aria-hidden", "true");
  play.append(icon);

  const timeline = element("div", "timeline");
  const wave = element("div", "wave");
  wave.setAttribute("aria-hidden", "true");
  const seek = element("input", "seek");
  seek.type = "range";
  seek.min = 0;
  seek.max = clip.duration;
  seek.step = 0.01;
  const stamp = element("span", "stamp");
  const error = element("p", "play-error", "Audio could not be played. Try again.");
  error.hidden = true;
  error.setAttribute("role", "status");
  const name = [model, steps, "sample " + sampleId].filter(Boolean).join(" ");
  seek.setAttribute("aria-label", "Seek in " + name);
  const track = { ...clip, name, position: 0, card, play, seek, stamp, error, bars: makeWave(wave, clip.peaks) };

  play.addEventListener("click", async () => {
    if (active === track && !media.paused) {
      media.pause();
      return;
    }
    if (active === track && media.error) media.load();
    select(track);
    track.error.hidden = true;
    try { await media.play(); }
    catch (error) { if (active === track && error.name !== "AbortError") track.error.hidden = false; }
  });
  seek.addEventListener("input", () => {
    track.position = seek.valueAsNumber;
    if (active === track) media.currentTime = track.position;
    update(track, active === track && !media.paused);
  });

  timeline.append(wave, seek);
  controls.append(play, timeline);
  card.append(title, detail, controls, stamp, error);
  update(track);
  return card;
}

function render(language) {
  media.pause();
  active = null;
  media.removeAttribute("src");
  media.load();
  list.replaceChildren();
  for (const row of window.demoSamples[language]) {
    const sample = element("article", "sample");
    const name = (language === "en" ? "EN " : "ZH ") + row.index;
    const title = element("h3", "sample-title", name);
    const texts = element("div", "transcripts");
    for (const [label, value] of [["Reference transcript", row.reference], ["Target text", row.target]]) {
      const line = element("p");
      const transcript = element("span", undefined, value);
      transcript.lang = language === "zh" ? "zh-Hans" : "en";
      line.append(element("b", undefined, label), transcript);
      texts.append(line);
    }
    const tracks = element("div", "tracks");
    for (const [id, model, steps] of models) tracks.append(trackCard(row.tracks[id], model, steps, name));
    sample.append(title, texts, tracks);
    list.append(sample);
  }
}

for (const radio of document.querySelectorAll('input[name="language"]')) {
  radio.addEventListener("change", () => render(radio.value));
}
makeWave(document.querySelector("#hero-wave"), window.demoSamples.en[0].tracks.imf4.peaks);
render(document.querySelector('input[name="language"]:checked').value);
