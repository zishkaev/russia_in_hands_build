"use strict";

const progress = document.querySelector("#progress");
const instruction = document.querySelector("#instruction");
const objects = document.querySelector("#objects");
const shadows = document.querySelector("#shadows");
const puzzle = document.querySelector("#puzzle");
const battle = document.querySelector("#battle");

const items = [
  { id: "quiver", name: "Колчан", x: 13.4, y: 51.7, size: 8 },
  { id: "belt", name: "Пояс", x: 8.1, y: 66.2, size: 9 },
  { id: "rope", name: "Верёвка", x: 39.9, y: 70.3, size: 9 },
  { id: "sword", name: "Меч", x: 83.6, y: 66.8, size: 9 },
  { id: "bow", name: "Лук", x: 92.5, y: 62.5, size: 13 },
];

function showGame(instructions, ...sections) {
  instruction.textContent = instructions;
  for (const section of [objects, shadows, puzzle, battle]) {
    section.hidden = !sections.includes(section);
  }
}

function showProgress(value, total) {
  progress.value = `${value} / ${total}`;
}

function sprite(name) {
  const image = new Image();
  image.src = `media/${name}.png`;
  image.alt = "";
  image.draggable = false;
  return image;
}

function spriteButton(name, className, label) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = className;
  button.setAttribute("aria-label", label);
  button.append(sprite(name));
  return button;
}

function searchGame(onComplete) {
  showGame("Найди предметы по силуэтам", objects, shadows);
  objects.replaceChildren();
  shadows.replaceChildren();
  let count = 0;
  showProgress(count, items.length);
  for (const item of items) {
    const object = spriteButton(item.id, "object", item.name);
    const shadow = spriteButton(item.id, "shadow", `Силуэт: ${item.name}`);
    object.style.setProperty("--x", `${item.x}%`);
    object.style.setProperty("--y", `${item.y}%`);
    object.style.setProperty("--size", `${item.size}%`);
    function collect() {
      if (object.disabled) return;
      object.disabled = shadow.disabled = true;
      showProgress(++count, items.length);
      if (count === items.length) onComplete();
    }
    object.addEventListener("click", collect);
    shadow.addEventListener("click", collect);
    objects.append(object);
    shadows.append(shadow);
  }
  return () => {};
}

const boardWidth = 1600;
const boardHeight = 900;

function boardPoint(clientX, clientY) {
  const board = document.querySelector("#stage");
  const bounds = board.getBoundingClientRect();
  const x = (clientX - bounds.left) / bounds.width;
  const y = (clientY - bounds.top) / bounds.height;
  return getComputedStyle(board).transform === "none"
    ? { x: x * boardWidth, y: y * boardHeight }
    : { x: y * boardWidth, y: (1 - x) * boardHeight };
}

function place(element, point) {
  element.style.left = `${point.x / boardWidth * 100}%`;
  element.style.top = `${point.y / boardHeight * 100}%`;
}

function puzzleGame(onComplete) {
  showGame("Собери Акбузата", puzzle);
  puzzle.replaceChildren();
  const starts = [
    [175, 235], [190, 455], [180, 675],
    [1425, 235], [1410, 455], [1420, 675],
  ];
  let count = 0;
  let selected = null;
  let activePointer = null;
  showProgress(count, starts.length);

  for (const [index, [x, y]] of starts.entries()) {
    const start = { x, y };
    const target = {
      x: 800 + (index % 2 === 0 ? -133.33 : 133.33),
      y: 455 + (Math.floor(index / 2) - 1) * 189,
    };
    const name = `pegasus-${index}`;
    const slot = spriteButton(name, "slot", `Место ${index + 1}`);
    const piece = spriteButton(name, "piece", `Деталь ${index + 1}`);
    place(slot, target);
    place(piece, start);
    puzzle.append(slot, piece);
    let grab = null;

    function fit() {
      if (piece.hidden) return;
      piece.hidden = true;
      slot.disabled = true;
      slot.classList.add("filled");
      selected = null;
      showProgress(++count, starts.length);
      if (count === starts.length) onComplete();
    }

    function move(event) {
      const point = boardPoint(event.clientX, event.clientY);
      return { x: point.x - grab.x, y: point.y - grab.y };
    }

    piece.addEventListener("click", () => {
      if (piece.hidden) return;
      selected?.setAttribute("aria-pressed", "false");
      selected = piece;
      piece.setAttribute("aria-pressed", "true");
    });
    slot.addEventListener("click", () => { if (selected === piece) fit(); });

    piece.addEventListener("pointerdown", event => {
      if (activePointer !== null || event.button !== 0) return;
      activePointer = event.pointerId;
      const point = boardPoint(event.clientX, event.clientY);
      grab = { x: point.x - start.x, y: point.y - start.y };
      piece.classList.add("dragging");
      piece.setPointerCapture(event.pointerId);
    });
    piece.addEventListener("pointermove", event => {
      if (grab && activePointer === event.pointerId) place(piece, move(event));
    });
    piece.addEventListener("pointerup", event => {
      if (!grab || activePointer !== event.pointerId) return;
      const point = move(event);
      if (Math.hypot(point.x - target.x, point.y - target.y) < 110) fit();
      resetDrag();
    });
    function resetDrag() {
      if (!grab) return;
      grab = null;
      activePointer = null;
      piece.classList.remove("dragging");
      place(piece, start);
    }
    piece.addEventListener("pointercancel", resetDrag);
    piece.addEventListener("lostpointercapture", resetDrag);
  }
  return () => puzzle.replaceChildren();
}

function battleGame(onComplete) {
  showGame("Прицелься и отпусти. Попади в голову дракона три раза", battle);
  const archer = battle.querySelector("#archer");
  const archerAim = battle.querySelector("#archer-aim");
  const upper = battle.querySelector("#archer-upper");
  const waist = upper.querySelector("#archer-waist");
  const bowTip = upper.querySelector("#bow-tip");
  const body = battle.querySelector("#dragon-body");
  const head = battle.querySelector("#dragon-head");
  const headTarget = head.querySelector("#dragon-target");
  const aim = battle.querySelector("#aim");
  const line = aim.querySelector("line");
  const maxAngle = Math.PI / 4;
  const arrowSpeed = 2200;
  const listeners = new AbortController();
  let aimPointer = null;
  let flight = 0;
  let hits = 0;
  head.hidden = body.hidden = false;
  showProgress(hits, 3);

  function markerPoint(marker) {
    const bounds = marker.getBoundingClientRect();
    return boardPoint(bounds.left, bounds.top);
  }

  function aimAt(point) {
    const pivot = markerPoint(waist);
    const direction = Math.atan2(point.y - pivot.y, point.x - pivot.x);
    const angle = Math.max(-maxAngle, Math.min(maxAngle, direction));
    upper.style.setProperty("--archer-angle", `${angle}rad`);
    const origin = markerPoint(bowTip);
    line.setAttribute("x1", origin.x);
    line.setAttribute("y1", origin.y);
    line.setAttribute("x2", point.x);
    line.setAttribute("y2", point.y);
    return origin;
  }

  function clearAim() {
    aimPointer = null;
    aim.hidden = archerAim.hidden = true;
    archer.hidden = false;
  }

  function shoot(origin, target) {
    const angle = Math.atan2(target.y - origin.y, target.x - origin.x);
    const arrow = sprite("arrow");
    arrow.className = "arrow";
    arrow.style.transform = `translate(-50%, -50%) rotate(${angle}rad)`;
    place(arrow, origin);
    battle.append(arrow);
    let started;
    function fly(time) {
      started ??= time;
      const distance = (time - started) / 1000 * arrowSpeed;
      const point = {
        x: origin.x + Math.cos(angle) * distance,
        y: origin.y + Math.sin(angle) * distance,
      };
      place(arrow, point);
      const center = markerPoint(headTarget);
      if (Math.hypot(point.x - center.x, point.y - center.y) < 75) {
        arrow.remove();
        flight = 0;
        showProgress(++hits, 3);
        if (hits === 3) {
          head.hidden = body.hidden = true;
          listeners.abort();
          onComplete();
        }
      } else if (point.x < 0 || point.y < 0 || point.x > boardWidth || point.y > boardHeight) {
        arrow.remove();
        flight = 0;
      } else {
        flight = requestAnimationFrame(fly);
      }
    }
    flight = requestAnimationFrame(fly);
  }

  const options = { signal: listeners.signal };
  battle.addEventListener("pointerdown", event => {
    if (aimPointer !== null || flight || event.button !== 0) return;
    const point = boardPoint(event.clientX, event.clientY);
    aimPointer = event.pointerId;
    battle.setPointerCapture(event.pointerId);
    aim.hidden = archerAim.hidden = false;
    archer.hidden = true;
    aimAt(point);
  }, options);
  battle.addEventListener("pointermove", event => {
    if (aimPointer === event.pointerId) aimAt(boardPoint(event.clientX, event.clientY));
  }, options);
  battle.addEventListener("pointerup", event => {
    if (aimPointer !== event.pointerId) return;
    const point = boardPoint(event.clientX, event.clientY);
    const origin = aimAt(point);
    clearAim();
    shoot(origin, point);
  }, options);
  for (const type of ["pointercancel", "lostpointercapture"]) {
    battle.addEventListener(type, event => {
      if (aimPointer === event.pointerId) clearAim();
    }, options);
  }
  return () => {
    listeners.abort();
    cancelAnimationFrame(flight);
    battle.querySelector(".arrow")?.remove();
    clearAim();
  };
}

const games = { search: searchGame, puzzle: puzzleGame, battle: battleGame };
