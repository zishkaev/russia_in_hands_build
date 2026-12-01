"use strict";

const stage = document.querySelector("#stage");
const opening = document.querySelector("#opening");
const cinema = document.querySelector("#cinema");
const task = document.querySelector("#task");
const ending = document.querySelector("#ending");
const film = document.querySelector("#film");
const voice = document.querySelector("#voice");
const music = document.querySelector("#music");
const play = document.querySelector("#play");
const next = document.querySelector("#continue");
const videoMessage = document.querySelector("#video-message");
const briefing = document.querySelector("#briefing");
const playBriefing = document.querySelector("#play-briefing");
const briefingMessage = document.querySelector("#briefing-message");

const chapters = [
  { video: "intro", label: "В путь", centerButton: true },
  { video: "scene-one", game: "search" },
  { video: "scene-two", game: "puzzle" },
  { video: "scene-three", game: "battle" },
  { video: "final-one" },
  { video: "intro", audio: "final-two" },
  { video: "final-three", label: "В начало" },
];

const tasks = {
  search: { sound: "task", complete: "completed", result: "Все предметы найдены!" },
  puzzle: {
    background: "pegasus-field.png", sound: "puzzle-task",
    complete: "puzzle-completed", result: "Акбузат собран!",
  },
  battle: {
    background: "dragon-field.png",
    complete: "bow-completed", result: "Дракон повержен!",
  },
};

let chapterIndex = 0;
let playbackAttempt = 0;
let chapterComplete = false;
let briefingActive = false;
let stopTask = () => {};

function setVoice(name) {
  voice.src = "media/" + name + ".mp3";
}

function showOpening() {
  playbackAttempt++;
  cinema.hidden = true;
  opening.hidden = false;
  stage.classList.remove("started");
  film.pause();
  voice.pause();
  music.pause();
  music.currentTime = 0;
  chapterIndex = 0;
  document.querySelector("#start").focus({ preventScroll: true });
}

function showChapter(index) {
  chapterIndex = index;
  chapterComplete = false;
  stopTask();
  opening.hidden = true;
  task.hidden = true;
  ending.hidden = true;
  cinema.hidden = false;
  next.hidden = true;
  const chapter = chapters[index];
  next.classList.toggle("next-centered", Boolean(chapter.centerButton));
  const background = tasks[chapter.game]?.background;
  if (background) new Image().src = "media/" + background;
  film.src = "media/" + chapter.video + ".mp4";
  setVoice(chapter.audio || chapter.video);
  void playChapter();
}

async function playChapter() {
  const attempt = ++playbackAttempt;
  play.hidden = true;
  videoMessage.textContent = "";
  const results = await Promise.allSettled([film, voice].map(
    media => media.ended ? Promise.resolve() : media.play()
  ));
  if (attempt !== playbackAttempt || cinema.hidden || chapterComplete) return;
  if (results.some(result => result.status === "rejected")) {
    film.pause();
    voice.pause();
    if (film.error || voice.error) {
      videoMessage.textContent = "Ролик или озвучка не загрузились.";
    }
    play.hidden = false;
  }
}

function checkChapterEnd() {
  if (cinema.hidden || chapterComplete || !film.ended || !voice.ended) return;
  chapterComplete = true;
  const chapter = chapters[chapterIndex];
  if (chapter.label || chapter.game) {
    next.textContent = chapter.label || "К заданию";
    next.hidden = false;
    next.focus({ preventScroll: true });
  } else {
    showChapter(chapterIndex + 1);
  }
}

async function playTaskVoice() {
  playBriefing.hidden = true;
  briefingMessage.textContent = "Послушай задание";
  try {
    await voice.play();
  } catch {
    if (!briefingActive) return;
    briefingMessage.textContent = voice.error ? "Озвучка не загрузилась." : "";
    playBriefing.hidden = false;
  }
}

function showTask(game) {
  playbackAttempt++;
  cinema.hidden = true;
  task.hidden = false;
  task.dataset.game = game;
  const config = tasks[game];
  stopTask = games[game](() => {
    ending.hidden = false;
    document.querySelector("#result").textContent = config.result;
    setVoice(config.complete);
    void voice.play().catch(() => {});
    document.querySelector("#next-task").focus({ preventScroll: true });
  });
  if (config.sound) {
    briefingActive = true;
    task.classList.add("listening");
    briefing.hidden = false;
    setVoice(config.sound);
    void playTaskVoice();
  }
}

document.querySelector("#start").addEventListener("click", () => {
  stage.classList.add("started");
  music.volume = 0.03;
  void music.play().catch(() => {});
  showChapter(0);
});

const nextTask = document.querySelector("#next-task");
function continueJourney() {
  if (!ending.hidden) showChapter(chapterIndex + 1);
}

// A browser may suppress the compatibility click right after a drag.
let nextTouch = null;
nextTask.addEventListener("pointerdown", event => {
  if (event.pointerType === "touch") nextTouch = event;
});
nextTask.addEventListener("pointercancel", () => { nextTouch = null; });
nextTask.addEventListener("pointerup", event => {
  const touch = nextTouch;
  nextTouch = null;
  if (touch?.pointerId === event.pointerId &&
      Math.hypot(event.clientX - touch.clientX, event.clientY - touch.clientY) < 12) {
    continueJourney();
  }
});
nextTask.addEventListener("click", continueJourney);
next.addEventListener("click", () => {
  const chapter = chapters[chapterIndex];
  if (chapter.game) showTask(chapter.game);
  else if (chapterIndex === chapters.length - 1) showOpening();
  else showChapter(chapterIndex + 1);
});

play.addEventListener("click", () => {
  if (film.error) film.load();
  if (voice.error) voice.load();
  void playChapter();
});
playBriefing.addEventListener("click", () => {
  if (voice.error) voice.load();
  void playTaskVoice();
});
film.addEventListener("ended", checkChapterEnd);
voice.addEventListener("ended", () => {
  if (briefingActive) {
    briefingActive = false;
    task.classList.remove("listening");
    briefing.hidden = true;
  } else {
    checkChapterEnd();
  }
});
