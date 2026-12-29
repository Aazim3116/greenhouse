const crops = [
  "lettuce", "tomato", "lettuce", "carrot", "herb",
  "tomato", "lettuce", "tomato", "herb", "lettuce",
  "carrot", "lettuce", "tomato", "lettuce", "tomato",
  "herb", "carrot", "lettuce", "tomato", "carrot"
];

const grid = document.querySelector("#cropGrid");

crops.forEach((crop, index) => {
  const plot = document.createElement("div");
  plot.className = `plot ${crop}`;
  plot.setAttribute("role", "img");
  plot.setAttribute("aria-label", `Plot ${index + 1}: ${crop}`);

  const plant = document.createElement("div");
  plant.className = "plant";

  if (crop === "tomato") {
    plant.innerHTML = `
      <span class="tomato-fruit fruit-a"></span>
      <span class="tomato-fruit fruit-b"></span>
    `;
  }

  if (crop === "lettuce" || crop === "carrot" || crop === "herb") {
    plant.innerHTML = `<span class="leaf"></span>`;
  }

  const number = document.createElement("span");
  number.className = "plot-number";
  number.textContent = String(index + 1).padStart(2, "0");

  plot.append(plant, number);
  plot.tabIndex = 0;
  plot.setAttribute("aria-label", `Plot ${index + 1}: ${crop}. Press Enter to interact`);
  plot.addEventListener("click", () => interactWithPlot(plot));
  plot.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      interactWithPlot(plot);
    }
  });
  grid.appendChild(plot);
});

const greenhouse = document.querySelector(".greenhouse");
const player = document.querySelector("#player");
const interactionHint = document.querySelector("#interactionHint");
const controlButtons = document.querySelectorAll(".console-control");
const movementButtons = document.querySelectorAll("[data-direction]");

let playerX = greenhouse.clientWidth * 0.48;
let playerY = 520;
const moveSpeed = 9;
const keys = new Set();

function setPlayerPosition() {
  const maxX = greenhouse.clientWidth - 24;
  const maxY = greenhouse.clientHeight - 28;
  playerX = Math.max(24, Math.min(maxX, playerX));
  playerY = Math.max(74, Math.min(maxY, playerY));
  player.style.left = `${playerX}px`;
  player.style.top = `${playerY}px`;
  updateInteractionHint();
}

function updateInteractionHint() {
  let nearestPlot = null;
  let nearestDistance = Infinity;

  document.querySelectorAll(".plot").forEach((plot) => {
    const plotRect = plot.getBoundingClientRect();
    const greenhouseRect = greenhouse.getBoundingClientRect();
    const plotX = plotRect.left - greenhouseRect.left + plotRect.width / 2;
    const plotY = plotRect.top - greenhouseRect.top + plotRect.height / 2;
    const distance = Math.hypot(playerX - plotX, playerY - plotY);

    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearestPlot = plot;
    }
  });

  if (nearestPlot && nearestDistance < 110) {
    const plotNumber = nearestPlot.querySelector(".plot-number").textContent;
    const crop = nearestPlot.className.split(" ").find((name) =>
      ["lettuce", "tomato", "carrot", "herb"].includes(name)
    );
    interactionHint.textContent = `E — Interact with Plot ${plotNumber} (${crop})`;
    nearestPlot.classList.add("nearby");
  } else {
    interactionHint.textContent = "Move near a plot or control";
  }

  document.querySelectorAll(".plot.nearby").forEach((plot) => {
    if (plot !== nearestPlot) plot.classList.remove("nearby");
  });
}

function interactWithPlot(plot) {
  const greenhouseRect = greenhouse.getBoundingClientRect();
  const plotRect = plot.getBoundingClientRect();
  playerX = plotRect.left - greenhouseRect.left + plotRect.width / 2;
  playerY = plotRect.top - greenhouseRect.top + plotRect.height / 2 + 48;
  setPlayerPosition();

  plot.classList.remove("interacted");
  void plot.offsetWidth;
  plot.classList.add("interacted");
  const crop = plot.className.split(" ").find((name) =>
    ["lettuce", "tomato", "carrot", "herb"].includes(name)
  );
  const plotNumber = plot.querySelector(".plot-number").textContent;
  interactionHint.textContent = `Plot ${plotNumber}: ${crop} selected`;
}

document.addEventListener("keydown", (event) => {
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "w", "W", "a", "A", "s", "S", "d", "D", "e", "E"].includes(event.key)) {
    event.preventDefault();
  }

  if (event.key.toLowerCase() === "e") {
    const nearbyPlot = document.querySelector(".plot.nearby");
    if (nearbyPlot) interactWithPlot(nearbyPlot);
  } else {
    keys.add(event.key.toLowerCase());
  }
});

document.addEventListener("keyup", (event) => {
  keys.delete(event.key.toLowerCase());
});

function movePlayer() {
  if (keys.has("arrowup") || keys.has("w")) playerY -= moveSpeed;
  if (keys.has("arrowdown") || keys.has("s")) playerY += moveSpeed;
  if (keys.has("arrowleft") || keys.has("a")) playerX -= moveSpeed;
  if (keys.has("arrowright") || keys.has("d")) playerX += moveSpeed;

  if (keys.size > 0) setPlayerPosition();
  window.requestAnimationFrame(movePlayer);
}

movementButtons.forEach((button) => {
  const direction = button.dataset.direction;
  const directionKeys = {
    up: "arrowup",
    down: "arrowdown",
    left: "arrowleft",
    right: "arrowright"
  };

  const startMoving = (event) => {
    event.preventDefault();
    keys.add(directionKeys[direction]);
  };
  const stopMoving = () => keys.delete(directionKeys[direction]);

  button.addEventListener("pointerdown", startMoving);
  button.addEventListener("pointerup", stopMoving);
  button.addEventListener("pointerleave", stopMoving);
});

controlButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const isActive = button.classList.toggle("active");
    button.setAttribute("aria-pressed", String(isActive));
    button.querySelector("strong").textContent = isActive ? "ON" : "OFF";

    const statusName = button.dataset.control;
    const statusItem = [...document.querySelectorAll(".status-item")].find((item) =>
      item.textContent.includes(statusName)
    );

    if (statusItem) {
      const statusValue = statusItem.querySelector("strong");
      if (isActive) {
        if (statusName === "Light") statusValue.textContent = "Optimal";
        if (statusName === "Temperature") statusValue.textContent = "24°C";
        if (statusName === "Humidity") statusValue.textContent = "68%";
      } else {
        statusValue.textContent = statusName === "Light" ? "Off" : "Manual";
      }
    }

    interactionHint.textContent = `${statusName} control turned ${isActive ? "on" : "off"}`;
  });
});

window.addEventListener("resize", setPlayerPosition);
setPlayerPosition();
window.requestAnimationFrame(movePlayer);
