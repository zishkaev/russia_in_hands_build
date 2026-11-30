"use strict";

const items = [
  { id: "quiver", name: "Колчан", x: 13.4, y: 51.7, size: 8 },
  { id: "belt", name: "Пояс", x: 8.1, y: 66.2, size: 9 },
  { id: "rope", name: "Верёвка", x: 39.9, y: 70.3, size: 9 },
  { id: "sword", name: "Меч", x: 83.6, y: 66.8, size: 9 },
  { id: "bow", name: "Лук", x: 92.5, y: 62.5, size: 13 },
];

const opening = document.querySelector("#opening");
const cinema = document.querySelector("#cinema");
const task = document.querySelector("#task");
const ending = document.querySelector("#ending");
const film = document.querySelector("#film");
const voice = document.querySelector("#voice");
const play = document.querySelector("#play");
const videoMessage = document.querySelector("#video-message");
const progress = document.querySelector("#progress");
const objects = document.querySelector("#objects");
const shadows = document.querySelector("#shadows");
const found = new Set();
const buttonsByItem = new Map();
let chapter = "";
let playbackAttempt = 0;

function setVoice(name) {
  voice.src = `media/${name}.mp3`;
}

function playVoice() {
  return voice.play().catch(() => false);
}

async function playChapter() {
  const attempt = ++playbackAttempt;
  play.hidden = true;
  videoMessage.textContent = "";
  const [videoResult, audioResult] = await Promise.allSettled([film.play(), voice.play()]);
  if (attempt !== playbackAttempt || cinema.hidden) return;

  if (videoResult.status === "rejected" || audioResult.status === "rejected") {
    film.pause();
    voice.pause();
    if (film.error) {
      videoMessage.textContent = "Видео не загрузилось. Можно перейти к заданию.";
    } else {
      play.hidden = false;
    }
  }
}

function showChapter(name) {
  chapter = name;
  opening.hidden = true;
  cinema.hidden = false;
  film.src = `media/${name}.mp4`;
  setVoice(name);
  void playChapter();
}

function showTask() {
  playbackAttempt++;
  film.pause();
  voice.pause();
  cinema.hidden = true;
  ending.hidden = true;
  task.hidden = false;
  found.clear();
  for (const buttons of buttonsByItem.values()) {
    for (const button of buttons) button.disabled = false;
  }
  updateProgress();
  setVoice("task");
  void playVoice();
}

function updateProgress() {
  progress.value = `${found.size} / ${items.length}`;
}

function collect(item) {
  if (found.has(item.id)) return;
  found.add(item.id);
  for (const button of buttonsByItem.get(item.id)) button.disabled = true;
  updateProgress();

  if (found.size === items.length) {
    ending.hidden = false;
    setVoice("completed");
    void playVoice();
    document.querySelector("#replay").focus({ preventScroll: true });
  }
}

function makeItemButton(item, className, label) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = className;
  button.setAttribute("aria-label", label);
  const image = new Image();
  image.src = `media/${item.id}.png`;
  image.alt = "";
  image.draggable = false;
  button.append(image);
  button.addEventListener("click", () => collect(item));
  return button;
}

for (const item of items) {
  const object = makeItemButton(item, "object", item.name);
  const shadow = makeItemButton(item, "shadow", `Силуэт: ${item.name}`);
  object.style.setProperty("--x", `${item.x}%`);
  object.style.setProperty("--y", `${item.y}%`);
  object.style.setProperty("--size", `${item.size}%`);
  objects.append(object);
  shadows.append(shadow);
  buttonsByItem.set(item.id, [object, shadow]);
}

document.querySelector("#start").addEventListener("click", () => showChapter("intro"));
document.querySelector("#skip").addEventListener("click", showTask);
document.querySelector("#replay").addEventListener("click", showTask);
play.addEventListener("click", playChapter);

film.addEventListener("ended", () => {
  if (cinema.hidden) return;
  if (chapter === "intro") {
    showChapter("scene-one");
  } else {
    showTask();
  }
});
