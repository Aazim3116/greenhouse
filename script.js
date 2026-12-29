const cropProfiles = {
  lettuce: { name: "Lettuce", growth: "45 sec", water: "1 unit", soil: "Loamy", light: 70 },
  tomato: { name: "Tomato", growth: "90 sec", water: "2 units", soil: "Rich", light: 85 },
  carrot: { name: "Carrot", growth: "70 sec", water: "1 unit", soil: "Sandy", light: 65 },
  herb: { name: "Herbs", growth: "55 sec", water: "1 unit", soil: "Light", light: 60 }
};

const cropZones = ["lettuce", "tomato", "carrot", "herb"];
const crops = cropZones.flatMap((crop) => Array(5).fill(crop));

const grid = document.querySelector("#cropGrid");
let selectedCrop = "lettuce";
let sunlight = 75;
let growLightsActive = true;

function createPlant(crop) {
  const plant = document.createElement("div");
  plant.className = "plant";

  if (crop === "tomato") {
    plant.innerHTML = `
      <span class="tomato-fruit fruit-a"></span>
      <span class="tomato-fruit fruit-b"></span>
    `;
  } else {
    plant.innerHTML = `<span class="leaf"></span>`;
  }

  return plant;
}

function updatePlotCrop(plot, crop) {
  ["lettuce", "tomato", "carrot", "herb"].forEach((type) => plot.classList.remove(type));
  plot.classList.add(crop);
  plot.dataset.crop = crop;

  const oldPlant = plot.querySelector(".plant");
  if (oldPlant) oldPlant.remove();

  const profile = cropProfiles[crop];
  const plant = createPlant(crop);
  const requirements = plot.querySelector(".growth-requirements");
  requirements.innerHTML = `${profile.growth}<br>Water ${profile.water}<br>Light ${profile.light}%`;

  const number = plot.querySelector(".plot-number");
  plot.prepend(plant);
  plot.setAttribute("role", "img");
  plot.setAttribute("aria-label", `Plot ${number.textContent}: ${profile.name}. Growth ${profile.growth}, water ${profile.water}, soil ${profile.soil}, light ${profile.light}%`);
  updateLightStatus();
}

cropZones.forEach((zoneCrop) => {
  const area = document.createElement("section");
  area.className = `planting-area area-${zoneCrop}`;
  area.setAttribute("aria-label", `${cropProfiles[zoneCrop].name} planting area`);

  const heading = document.createElement("div");
  heading.className = "area-heading";
  heading.innerHTML = `<span>Bed ${cropZones.indexOf(zoneCrop) + 1}</span><strong>${cropProfiles[zoneCrop].name}</strong>`;
  area.appendChild(heading);

  const zoneIndexes = crops
    .map((crop, index) => crop === zoneCrop ? index : -1)
    .filter((index) => index >= 0);

  zoneIndexes.forEach((index) => {
    const crop = crops[index];
  const plot = document.createElement("div");
  plot.className = `plot ${crop}`;
  plot.dataset.crop = crop;
  plot.setAttribute("role", "img");
  const profile = cropProfiles[crop];
  const plant = createPlant(crop);

  const number = document.createElement("span");
  number.className = "plot-number";
  number.textContent = String(index + 1).padStart(2, "0");

  const requirements = document.createElement("span");
  requirements.className = "growth-requirements";
  requirements.innerHTML = `${profile.growth}<br>Water ${profile.water}<br>Light ${profile.light}%`;

  plot.append(plant, requirements, number);
  plot.tabIndex = 0;
  plot.setAttribute("aria-label", `Plot ${index + 1}: ${profile.name}. Growth ${profile.growth}, water ${profile.water}, soil ${profile.soil}, light ${profile.light}%`);
  plot.addEventListener("click", () => interactWithPlot(plot));
  plot.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      interactWithPlot(plot);
    }
  });
    area.appendChild(plot);
  });

  grid.appendChild(area);
});

function updateLightStatus() {
  let sufficient = 0;
  let low = 0;
  let excess = 0;

  document.querySelectorAll(".plot").forEach((plot) => {
    const profile = cropProfiles[plot.dataset.crop];
    plot.classList.remove("light-low", "light-optimal", "light-excess");

    if (!growLightsActive) {
      low += 1;
      plot.classList.add("light-low");
      return;
    }

    const tolerance = 10;
    if (sunlight < profile.light - tolerance) {
      low += 1;
      plot.classList.add("light-low");
    } else if (sunlight > profile.light + tolerance) {
      excess += 1;
      plot.classList.add("light-excess");
    } else {
      sufficient += 1;
      plot.classList.add("light-optimal");
    }
  });

  const lightStatus = document.querySelector(".status-item");
  const lightValue = lightStatus.querySelector("strong");
  if (!growLightsActive) {
    lightValue.textContent = "Off";
  } else if (low > 0 && excess === 0) {
    lightValue.textContent = "Low";
  } else if (excess > 0 && low === 0) {
    lightValue.textContent = "High";
  } else if (low > 0) {
    lightValue.textContent = "Mixed";
  } else {
    lightValue.textContent = "Optimal";
  }
}

const greenhouse = document.querySelector(".greenhouse");
const player = document.querySelector("#player");
const interactionHint = document.querySelector("#interactionHint");
const controlButtons = document.querySelectorAll(".console-control");
const movementButtons = document.querySelectorAll("[data-direction]");
const cropOptions = document.querySelectorAll(".crop-option");

cropOptions.forEach((option) => {
  option.addEventListener("click", () => {
    cropOptions.forEach((item) => item.classList.remove("active"));
    option.classList.add("active");
    selectedCrop = option.dataset.crop;
    const profile = cropProfiles[selectedCrop];
    interactionHint.textContent = `${profile.name} selected - ${profile.growth}, ${profile.water} water, ${profile.light}% light`;
  });
});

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
    const crop = nearestPlot.dataset.crop;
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
  updatePlotCrop(plot, selectedCrop);
  const crop = plot.dataset.crop;
  const plotNumber = plot.querySelector(".plot-number").textContent;
  const profile = cropProfiles[crop];
  interactionHint.textContent = `Plot ${plotNumber}: ${profile.name} planted - ${profile.growth}, ${profile.water} water`;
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
    if (statusName === "Light") {
      growLightsActive = isActive;
      updateLightStatus();
    }
    const statusItem = [...document.querySelectorAll(".status-item")].find((item) =>
      item.textContent.includes(statusName)
    );

    if (statusItem) {
      const statusValue = statusItem.querySelector("strong");
      if (isActive) {
        if (statusName === "Light") updateLightStatus();
        if (statusName === "Temperature") statusValue.textContent = "24°C";
        if (statusName === "Humidity") statusValue.textContent = "68%";
      } else {
        statusValue.textContent = statusName === "Light" ? "Off" : "Manual";
      }
    }

    interactionHint.textContent = `${statusName} control turned ${isActive ? "on" : "off"}`;
  });
});

const lightRange = document.querySelector("#lightRange");
const lightValue = document.querySelector("#lightValue");
const lightDecrease = document.querySelector("#lightDecrease");
const lightIncrease = document.querySelector("#lightIncrease");

function setSunlight(value) {
  sunlight = Math.max(0, Math.min(100, value));
  lightRange.value = String(sunlight);
  lightValue.textContent = `${sunlight}%`;
  updateLightStatus();
  interactionHint.textContent = `Sunlight adjusted to ${sunlight}%`;
}

lightRange.addEventListener("input", (event) => setSunlight(Number(event.target.value)));
lightDecrease.addEventListener("click", () => setSunlight(sunlight - 5));
lightIncrease.addEventListener("click", () => setSunlight(sunlight + 5));

window.addEventListener("resize", setPlayerPosition);
setPlayerPosition();
updateLightStatus();
window.requestAnimationFrame(movePlayer);
