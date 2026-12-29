const cropProfiles = {
  lettuce: { name: "Lettuce", growth: "45 sec", growthSeconds: 45, water: "1 unit", soil: "Loamy", light: 70, moisture: [55, 75], temperature: [16, 22] },
  tomato: { name: "Tomato", growth: "90 sec", growthSeconds: 90, water: "2 units", soil: "Rich", light: 85, moisture: [60, 80], temperature: [20, 28] },
  carrot: { name: "Carrot", growth: "70 sec", growthSeconds: 70, water: "1 unit", soil: "Sandy", light: 65, moisture: [50, 70], temperature: [12, 20] },
  herb: { name: "Herbs", growth: "55 sec", growthSeconds: 55, water: "1 unit", soil: "Light", light: 60, moisture: [50, 65], temperature: [18, 24] }
};

const cropZones = ["lettuce", "tomato", "carrot", "herb"];
const crops = cropZones.flatMap((crop) => Array(5).fill(crop));

const grid = document.querySelector("#cropGrid");
let selectedCrop = "lettuce";
let sunlight = 75;
let growLightsActive = true;
let waterSupply = 100;
let waterDose = 10;
let greenhouseTemperature = 22;
let ventilationActive = true;
let careScore = 0;
let gameScore = 0;
let remainingTime = 180;
let timerRunning = false;
let challengeFinished = false;
let activeLevel = 1;
let gameState = "intro";
let pausedBeforeState = "playing";
let activeHazard = null;
let hazardSeconds = 0;
let hazardCountdown = 20;
let hazardTypeIndex = 0;
let hazardExtraMoistureDecay = 0;
let hazardResponses = 0;
let activeHazardAdjusted = false;
const HEALTHY_CROP_THRESHOLD = 80;
const LEVEL_CONFIG = {
  1: {
    name: "Level 1",
    timer: 180,
    water: 100,
    healthyTarget: 12,
    readyTarget: 8,
    moistureDecay: 1,
    cropRequirements: null
  },
  2: {
    name: "Level 2",
    timer: 240,
    water: 75,
    healthyTarget: 16,
    readyTarget: 12,
    moistureDecay: 2,
    cropRequirements: { lettuce: 5, tomato: 3, carrot: 2 }
  }
};

let HEALTHY_CROP_TARGET = LEVEL_CONFIG[1].healthyTarget;
let READY_CROP_TARGET = LEVEL_CONFIG[1].readyTarget;

function getMatureCropCounts() {
  const counts = { lettuce: 0, tomato: 0, carrot: 0, herb: 0 };
  document.querySelectorAll(".plot.growth-mature").forEach((plot) => {
    if (counts[plot.dataset.crop] !== undefined) counts[plot.dataset.crop] += 1;
  });
  return counts;
}

function cropRequirementsMet() {
  const requirements = LEVEL_CONFIG[activeLevel].cropRequirements;
  if (!requirements) return true;
  const counts = getMatureCropCounts();
  return Object.entries(requirements).every(([crop, target]) => counts[crop] >= target);
}

function hazardRequirementsMet() {
  return activeLevel !== 2 || hazardResponses >= 3;
}

function updateObjectiveProgress() {
  const healthyPlots = [...document.querySelectorAll(".plot")].filter((plot) =>
    Number(plot.dataset.health || 100) >= HEALTHY_CROP_THRESHOLD
  ).length;
  const matureCount = document.querySelectorAll(".growth-mature").length;
  const requirements = [
    healthyPlots >= HEALTHY_CROP_TARGET,
    matureCount >= READY_CROP_TARGET
  ];

  if (activeLevel === 2) {
    requirements.push(cropRequirementsMet(), hazardRequirementsMet());
  }

  const completed = requirements.filter(Boolean).length;
  const progress = Math.round((completed / requirements.length) * 100);
  const fill = document.querySelector("#objectiveProgressFill");
  if (fill) fill.style.width = `${progress}%`;
}

function updateHUD() {
  const matureCount = document.querySelectorAll(".growth-mature").length;
  const healthyPlots = [...document.querySelectorAll(".plot")].filter((plot) =>
    Number(plot.dataset.health || 100) >= 80
  ).length;
  const averageHealth = document.querySelector("#averageHealth")?.textContent || "100%";

  gameScore = careScore * 10 + matureCount * 20;
  document.querySelector("#gameScore").textContent = String(gameScore);
  document.querySelector("#hudCropHealth").textContent = averageHealth;
  document.querySelector("#hudHealthyPlots").textContent =
    `${healthyPlots} / ${document.querySelectorAll(".plot").length}`;
  document.querySelector("#hudReadyCrops").textContent = String(matureCount);
  document.querySelector("#hudWaterSupply").textContent = `${waterSupply}u`;
  document.querySelector("#waterStatus").textContent = `${waterSupply}u`;

  document.querySelector("#lightStatus").textContent =
    growLightsActive ? `${sunlight}%` : "Off";
  document.querySelector("#temperatureStatus").textContent =
    `${greenhouseTemperature}°C`;
  document.querySelector("#humidityStatus").textContent =
    document.querySelector(".status-item:nth-child(4) strong")?.textContent || "62%";

  const healthyTarget = document.querySelector("#objectiveHealth");
  const readyTarget = document.querySelector("#objectiveReady");
  const cropTarget = document.querySelector("#objectiveCrops");
  const hazardTarget = document.querySelector("#objectiveHazard");
  healthyTarget.textContent = `Healthy crops: ${Math.min(healthyPlots, HEALTHY_CROP_TARGET)} / ${HEALTHY_CROP_TARGET}`;
  readyTarget.textContent = `Ready crops: ${Math.min(matureCount, READY_CROP_TARGET)} / ${READY_CROP_TARGET}`;
  healthyTarget.classList.toggle("complete", healthyPlots >= HEALTHY_CROP_TARGET);
  readyTarget.classList.toggle("complete", matureCount >= READY_CROP_TARGET);

  if (LEVEL_CONFIG[activeLevel].cropRequirements) {
    const counts = getMatureCropCounts();
    cropTarget.textContent =
      `Crops: Lettuce ${counts.lettuce}/5, Tomato ${counts.tomato}/3, Carrot ${counts.carrot}/2`;
    cropTarget.classList.toggle("optional-objective", false);
    cropTarget.classList.toggle("complete", cropRequirementsMet());
  } else {
    cropTarget.textContent = "Mixed crop challenge";
    cropTarget.classList.toggle("optional-objective", true);
  }

  if (activeLevel === 2) {
    hazardTarget.textContent = `Hazards managed: ${hazardResponses}`;
    hazardTarget.classList.toggle("optional-objective", false);
    hazardTarget.classList.toggle("complete", hazardRequirementsMet());
  } else {
    hazardTarget.textContent = "Level 1 hazard training";
    hazardTarget.classList.toggle("optional-objective", true);
  }
  updateObjectiveProgress();

  evaluateChallenge(healthyPlots, matureCount);
}

function updateTimer() {
  if (!timerRunning) return;
  remainingTime = Math.max(0, remainingTime - 1);
  const minutes = Math.floor(remainingTime / 60);
  const seconds = remainingTime % 60;
  const timer = document.querySelector("#gameTimer");
  timer.textContent =
    `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  timer.classList.toggle("timer-warning", remainingTime <= 30);

  if (remainingTime === 0) {
    const healthyPlots = [...document.querySelectorAll(".plot")].filter((plot) =>
      Number(plot.dataset.health || 100) >= HEALTHY_CROP_THRESHOLD
    ).length;
    const matureCount = document.querySelectorAll(".growth-mature").length;

    if (healthyPlots >= HEALTHY_CROP_TARGET &&
        matureCount >= READY_CROP_TARGET &&
        cropRequirementsMet() &&
        hazardRequirementsMet()) {
      showChallengeResult(true);
    } else {
      timerRunning = false;
      interactionHint.textContent = "Time's up - greenhouse session complete";
      const unmet = [];
      if (healthyPlots < HEALTHY_CROP_TARGET) {
        unmet.push(`${HEALTHY_CROP_TARGET - healthyPlots} healthy crops missing`);
      }
      if (matureCount < READY_CROP_TARGET) {
        unmet.push(`${READY_CROP_TARGET - matureCount} ready crops missing`);
      }
      if (!cropRequirementsMet()) unmet.push("mixed-crop requirements incomplete");
      if (!hazardRequirementsMet()) {
        unmet.push(`${Math.max(0, 3 - hazardResponses)} hazard responses missing`);
      }
      showChallengeResult(
        false,
        `The timer expired. Remaining objectives: ${unmet.join(", ")}.`
      );
    }
  }
}

function evaluateChallenge(healthyPlots, matureCount) {
  if (!timerRunning || challengeFinished) return;
  if (healthyPlots >= HEALTHY_CROP_TARGET &&
      matureCount >= READY_CROP_TARGET &&
      cropRequirementsMet() &&
      hazardRequirementsMet()) {
    showChallengeResult(true);
  }
}

function showChallengeResult(success, reason = "") {
  if (challengeFinished) return;
  challengeFinished = true;
  timerRunning = false;
  gameState = success ? "won" : "lost";
  clearActiveHazard(false);
  saveLevelProgress(success);

  const result = document.querySelector("#levelResult");
  const resultCard = result.querySelector(".result-card");
  const resultIcon = document.querySelector("#resultIcon");
  const resultKicker = document.querySelector("#resultKicker");
  const resultTitle = document.querySelector("#resultTitle");
  const resultText = document.querySelector("#resultText");
  const retryButton = document.querySelector("#retryLevel");
  const minutes = Math.floor(remainingTime / 60);
  const seconds = remainingTime % 60;

  resultCard.classList.toggle("failure", !success);
  resultCard.classList.toggle("success", success);
  resultIcon.textContent = success ? "✓" : "×";
  resultIcon.className = `result-icon ${success ? "success" : "failure"}`;
  resultKicker.textContent = success
    ? `${LEVEL_CONFIG[activeLevel].name} Victory`
    : `${LEVEL_CONFIG[activeLevel].name} Failed`;
  resultTitle.textContent = success ? "Greenhouse Objectives Achieved" : "Crop Failure";
  resultText.textContent = success
    ? `You maintained ${HEALTHY_CROP_TARGET} healthy crops, grew ${READY_CROP_TARGET} ready crops, managed hazards, and met all crop requirements.`
    : reason || `The timer expired before all Level ${activeLevel} objectives were achieved.`;
  document.querySelector("#resultScore").textContent = String(gameScore);
  document.querySelector("#resultTime").textContent =
    `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  document.querySelector("#resultHealth").textContent =
    document.querySelector("#averageHealth").textContent;
  if (success && activeLevel === 1) {
    retryButton.textContent = "Continue to Level 2";
  } else {
    retryButton.textContent = success ? "Replay Level 2" : `Retry ${LEVEL_CONFIG[activeLevel].name}`;
  }
  result.classList.remove("hidden");
  interactionHint.textContent = success
    ? "Challenge complete - replay or adjust the greenhouse"
    : `Challenge failed - replay ${LEVEL_CONFIG[activeLevel].name}`;
}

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
  plot.dataset.growth = "0";
  plot.dataset.health = "100";

  const oldPlant = plot.querySelector(".plant");
  if (oldPlant) oldPlant.remove();

  const profile = cropProfiles[crop];
  const plant = createPlant(crop);
  const requirements = plot.querySelector(".growth-requirements");
  requirements.innerHTML = `${profile.growth}<br>Water ${profile.water}<br>Light ${profile.light}%<br>Moisture ${Math.round(plot.dataset.moisture || 60)}%<br>Temp ${profile.temperature[0]}-${profile.temperature[1]}C`;

  const number = plot.querySelector(".plot-number");
  plot.prepend(plant);
  plot.setAttribute("role", "img");
  plot.setAttribute("aria-label", `Plot ${number.textContent}: ${profile.name}. Growth ${profile.growth}, water ${profile.water}, soil ${profile.soil}, light ${profile.light}%`);
  const healthFill = plot.querySelector(".health-bar-fill");
  if (healthFill) {
    healthFill.style.width = "100%";
    healthFill.style.background = "#79a85a";
  }
  plot.classList.remove("health-warning", "health-critical");
  updateLightStatus();
  updateWaterStatus();
  updateTemperatureStatus();
  updateGrowthStatus();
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
  plot.dataset.moisture = "62";
  plot.dataset.growth = String([20, 42, 68, 88][index % 4]);
  plot.dataset.health = "100";
  plot.setAttribute("role", "img");
  const profile = cropProfiles[crop];
  const plant = createPlant(crop);

  const number = document.createElement("span");
  number.className = "plot-number";
  number.textContent = String(index + 1).padStart(2, "0");

  const requirements = document.createElement("span");
  requirements.className = "growth-requirements";
  requirements.innerHTML = `${profile.growth}<br>Water ${profile.water}<br>Light ${profile.light}%<br>Moisture 62%<br>Temp ${profile.temperature[0]}-${profile.temperature[1]}C`;

  const growthBadge = document.createElement("span");
  growthBadge.className = "growth-badge";
  growthBadge.textContent = "Growing";

  const healthBar = document.createElement("span");
  healthBar.className = "health-bar";
  healthBar.innerHTML = `<span class="health-bar-fill"></span>`;

  plot.append(plant, requirements, growthBadge, healthBar, number);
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

function cropConditionsAreSuitable(plot) {
  const profile = cropProfiles[plot.dataset.crop];
  const moisture = Number(plot.dataset.moisture || 62);

  const lightSuitable = growLightsActive &&
    sunlight >= profile.light - 10 &&
    sunlight <= profile.light + 10;
  const moistureSuitable =
    moisture >= profile.moisture[0] &&
    moisture <= profile.moisture[1];
  const temperatureSuitable =
    greenhouseTemperature >= profile.temperature[0] &&
    greenhouseTemperature <= profile.temperature[1];

  return lightSuitable && moistureSuitable && temperatureSuitable;
}

function updateCropHealth() {
  let healthy = 0;
  let totalHealth = 0;
  let critical = 0;

  document.querySelectorAll(".plot").forEach((plot) => {
    const suitable = cropConditionsAreSuitable(plot);
    let health = Number(plot.dataset.health || 100);

    if (suitable) {
      health = Math.min(100, health + 1);
    } else {
      health = Math.max(0, health - 4);
    }

    plot.dataset.health = String(Math.round(health));
    totalHealth += health;
    if (health >= 80) healthy += 1;

    plot.classList.remove("health-warning", "health-critical");
    if (health < 40) {
      plot.classList.add("health-critical");
      critical += 1;
    } else if (health < 75) {
      plot.classList.add("health-warning");
    }

    let healthBar = plot.querySelector(".health-bar");
    if (!healthBar) {
      healthBar = document.createElement("span");
      healthBar.className = "health-bar";
      healthBar.innerHTML = `<span class="health-bar-fill"></span>`;
      plot.appendChild(healthBar);
    }

    const fill = healthBar.querySelector(".health-bar-fill");
    fill.style.width = `${health}%`;
    fill.style.background =
      health < 40 ? "#bd604d" : health < 75 ? "#d4a64b" : "#79a85a";

    const profile = cropProfiles[plot.dataset.crop];
    const number = plot.querySelector(".plot-number").textContent;
    const growth = Math.round(Number(plot.dataset.growth || 0));
    plot.setAttribute(
      "aria-label",
      `Plot ${number}: ${profile.name}. Health ${Math.round(health)}%, growth ${growth}%. ${suitable ? "Conditions suitable" : "Conditions unsuitable"}`
    );
  });

  const averageHealth = Math.round(totalHealth / document.querySelectorAll(".plot").length);
  document.querySelector("#averageHealth").textContent = `${averageHealth}%`;

  updateHUD();

  const failureThreshold = activeLevel === 2
    ? (critical >= 3 || averageHealth < 45)
    : (critical >= 5 || averageHealth < 35);

  if (timerRunning && !challengeFinished &&
      (healthy === 0 || failureThreshold)) {
    showChallengeResult(
      false,
      `Crops became unhealthy: ${critical} plots are critical and average health is ${averageHealth}%.`
    );
  }
}

function updatePeriodicCareScore() {
  if (gameState !== "playing" || !timerRunning) return;
  const healthyPlots = [...document.querySelectorAll(".plot")].filter((plot) =>
    Number(plot.dataset.health || 100) >= HEALTHY_CROP_THRESHOLD
  ).length;

  if (healthyPlots === document.querySelectorAll(".plot").length) {
    careScore += 2;
  } else if (healthyPlots > 0) {
    careScore += 1;
  }
  document.querySelector("#careScore").textContent = String(careScore);
  updateHUD();
}

function updateGrowthStatus() {
  document.querySelectorAll(".plot").forEach((plot) => {
    if (cropConditionsAreSuitable(plot)) {
      const profile = cropProfiles[plot.dataset.crop];
      const current = Number(plot.dataset.growth || 0);
      plot.dataset.growth = String(Math.min(100, current + (100 / profile.growthSeconds)));
    }

    const growth = Number(plot.dataset.growth || 0);
    const stage = growth < 25 ? "seed" : growth < 50 ? "sprout" : growth < 85 ? "growing" : "mature";

    plot.classList.remove("growth-seed", "growth-sprout", "growth-growing", "growth-mature", "growth-paused");
    plot.classList.add(`growth-${stage}`);
    if (!cropConditionsAreSuitable(plot) && growth < 100) {
      plot.classList.add("growth-paused");
    }

    const plant = plot.querySelector(".plant");
    if (plant) {
      const scale = stage === "seed" ? 0.42 : stage === "sprout" ? 0.62 : stage === "growing" ? 0.82 : 1;
      plant.style.transform = `scale(${scale}) translateY(${stage === "seed" ? "14px" : "3px"})`;
    }

    const growthBadge = plot.querySelector(".growth-badge");
    if (growthBadge) {
      growthBadge.textContent = `${stage === "mature" ? "Ready" : stage[0].toUpperCase() + stage.slice(1)} ${Math.round(growth)}%`;
    }

    const profile = cropProfiles[plot.dataset.crop];
    const number = plot.querySelector(".plot-number").textContent;
    plot.setAttribute(
      "aria-label",
      `Plot ${number}: ${profile.name}. Growth ${stage}, ${Math.round(growth)}%. Light ${profile.light}%, water ${profile.water}, temperature ${profile.temperature[0]}-${profile.temperature[1]}C`
    );
  });
  updateHUD();
}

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
  updateHUD();
}

function updateWaterStatus() {
  let dry = 0;
  let optimal = 0;
  let saturated = 0;
  let total = 0;

  document.querySelectorAll(".plot").forEach((plot) => {
    const crop = cropProfiles[plot.dataset.crop];
    const moisture = Number(plot.dataset.moisture || 62);
    plot.classList.remove("moisture-dry", "moisture-optimal", "moisture-saturated");
    total += moisture;

    if (moisture < crop.moisture[0] - 5) {
      dry += 1;
      plot.classList.add("moisture-dry");
    } else if (moisture > crop.moisture[1] + 5) {
      saturated += 1;
      plot.classList.add("moisture-saturated");
    } else {
      optimal += 1;
      plot.classList.add("moisture-optimal");
    }

    const requirements = plot.querySelector(".growth-requirements");
    const base = `${crop.growth}<br>Water ${crop.water}<br>Light ${crop.light}%`;
    requirements.innerHTML = `${base}<br>Moisture ${Math.round(moisture)}%`;

    plot.setAttribute(
      "aria-label",
      `Plot ${plot.querySelector(".plot-number").textContent}: ${crop.name}. Growth ${crop.growth}, water ${crop.water}, soil ${crop.soil}, light ${crop.light}%, moisture ${Math.round(moisture)}%`
    );
  });

  const average = Math.round(total / document.querySelectorAll(".plot").length);
  const humidityStatus = [...document.querySelectorAll(".status-item")].find((item) =>
    item.textContent.includes("Humidity")
  );
  if (humidityStatus) humidityStatus.querySelector("strong").textContent = `${average}%`;
  document.querySelector("#waterSupply").textContent = `${waterSupply}u`;
  updateHUD();

  return { dry, optimal, saturated, average };
}

function waterPlot(plot) {
  if (gameState !== "playing" || !timerRunning) {
    interactionHint.textContent = "Watering is unavailable while the game is paused";
    return false;
  }
  if (waterSupply < waterDose) {
    interactionHint.textContent = "Water supply too low";
    return false;
  }

  const profile = cropProfiles[plot.dataset.crop];
  const moisture = Number(plot.dataset.moisture || 62);
  const projected = moisture + waterDose;

  if (moisture > profile.moisture[1] + 5) {
    interactionHint.textContent = "Overwatering prevented - plot is saturated";
    plot.classList.remove("interacted");
    void plot.offsetWidth;
    plot.classList.add("moisture-saturated");
    return false;
  }

  if (moisture >= profile.moisture[0] && moisture <= profile.moisture[1]) {
    interactionHint.textContent = "Watering skipped - moisture is already optimal";
    return false;
  }

  if (projected > profile.moisture[1] + 5) {
    interactionHint.textContent = `Overwatering prevented - reduce dose below ${Math.ceil(profile.moisture[1] + 5 - moisture)}u`;
    return false;
  }

  plot.dataset.moisture = String(projected);
  waterSupply -= waterDose;
  if (activeLevel === 2 && activeHazard?.type === "water" &&
      activeHazard.name.includes("Dry spell") &&
      projected >= profile.moisture[0] &&
      projected <= profile.moisture[1]) {
    activeHazardAdjusted = true;
  }
  updateWaterStatus();
  updateGrowthStatus();
  updateCropHealth();
  interactionHint.textContent = `Watered Plot ${plot.querySelector(".plot-number").textContent}: ${projected}% moisture`;
  return true;
}

function updateTemperatureStatus() {
  let cold = 0;
  let optimal = 0;
  let hot = 0;

  document.querySelectorAll(".plot").forEach((plot) => {
    const crop = cropProfiles[plot.dataset.crop];
    plot.classList.remove("temperature-cold", "temperature-optimal", "temperature-hot");

    if (greenhouseTemperature < crop.temperature[0]) {
      cold += 1;
      plot.classList.add("temperature-cold");
    } else if (greenhouseTemperature > crop.temperature[1]) {
      hot += 1;
      plot.classList.add("temperature-hot");
    } else {
      optimal += 1;
      plot.classList.add("temperature-optimal");
    }

    const moisture = Number(plot.dataset.moisture || 62);
    const requirements = plot.querySelector(".growth-requirements");
    requirements.innerHTML =
      `${crop.growth}<br>Water ${crop.water}<br>Light ${crop.light}%` +
      `<br>Moisture ${Math.round(moisture)}%<br>Temp ${crop.temperature[0]}-${crop.temperature[1]}C`;
  });

  const temperatureStatus = [...document.querySelectorAll(".status-item")].find((item) =>
    item.textContent.includes("Temperature")
  );
  if (temperatureStatus) {
    const value = temperatureStatus.querySelector("strong");
    if (!ventilationActive && greenhouseTemperature > 28) {
      value.textContent = `${greenhouseTemperature}°C Hot`;
    } else if (cold > 0 && hot === 0) {
      value.textContent = `${greenhouseTemperature}°C Cold`;
    } else if (hot > 0 && cold === 0) {
      value.textContent = `${greenhouseTemperature}°C Hot`;
    } else if (cold > 0 || hot > 0) {
      value.textContent = `${greenhouseTemperature}°C Mixed`;
    } else {
      value.textContent = `${greenhouseTemperature}°C Optimal`;
    }
  }

  document.querySelector("#temperatureValue").textContent = `${greenhouseTemperature}°C`;
  document.querySelector("#temperatureRange").value = String(greenhouseTemperature);
  updateHUD();
  return { cold, optimal, hot };
}

const greenhouse = document.querySelector(".greenhouse");
const player = document.querySelector("#player");
const interactionHint = document.querySelector("#interactionHint");
const controlButtons = document.querySelectorAll(".console-control");
const movementButtons = document.querySelectorAll("[data-direction]");
const cropOptions = document.querySelectorAll(".crop-option");

cropOptions.forEach((option) => {
  option.addEventListener("click", () => {
    if (gameState !== "playing") {
      interactionHint.textContent = "Crop selection is unavailable while paused";
      return;
    }
    cropOptions.forEach((item) => item.classList.remove("active"));
    option.classList.add("active");
    selectedCrop = option.dataset.crop;
    const profile = cropProfiles[selectedCrop];
    interactionHint.textContent =
      `${profile.name} selected - ${profile.growth}, ${profile.water} water, ` +
      `${profile.light}% light, ${profile.temperature[0]}-${profile.temperature[1]}°C`;
  });
});

let playerX = greenhouse.clientWidth * 0.48;
let playerY = 520;
const moveSpeed = 9;
const keys = new Set();
const PLAYER_HALF_WIDTH = 21;
const PLAYER_HALF_HEIGHT = 31;

function getGreenhouseRelativeRect(element) {
  const greenhouseRect = greenhouse.getBoundingClientRect();
  const rect = element.getBoundingClientRect();
  return {
    left: rect.left - greenhouseRect.left,
    top: rect.top - greenhouseRect.top,
    right: rect.right - greenhouseRect.left,
    bottom: rect.bottom - greenhouseRect.top
  };
}

function playerRectAt(x, y) {
  return {
    left: x - PLAYER_HALF_WIDTH,
    top: y - PLAYER_HALF_HEIGHT,
    right: x + PLAYER_HALF_WIDTH,
    bottom: y + PLAYER_HALF_HEIGHT
  };
}

function rectanglesOverlap(a, b, padding = 0) {
  return a.left < b.right - padding &&
    a.right > b.left + padding &&
    a.top < b.bottom - padding &&
    a.bottom > b.top + padding;
}

function isPlayerPositionBlocked(x, y) {
  const playerRect = playerRectAt(x, y);
  const greenhouseRect = {
    left: 0,
    top: 54,
    right: greenhouse.clientWidth,
    bottom: greenhouse.clientHeight
  };

  if (!rectanglesOverlap(playerRect, greenhouseRect)) return true;

  const obstacleSelectors = [
    ".game-hud",
    ".control-console",
    ".hazard-alert:not(.hidden)",
    ".environment-details",
    ".movement-pad",
    ".plot"
  ];

  return [...document.querySelectorAll(obstacleSelectors.join(","))].some((obstacle) => {
    const rect = getGreenhouseRelativeRect(obstacle);
    return rectanglesOverlap(playerRect, rect, 3);
  });
}

function setPlayerPosition(previousX = null, previousY = null) {
  const maxX = greenhouse.clientWidth - 24;
  const maxY = greenhouse.clientHeight - 28;
  if (previousX === null) previousX = playerX;
  if (previousY === null) previousY = playerY;
  const candidateX = Math.max(24, Math.min(maxX, playerX));
  const candidateY = Math.max(74, Math.min(maxY, playerY));

  if (isPlayerPositionBlocked(candidateX, candidateY)) {
    playerX = previousX;
    playerY = previousY;
  } else {
    playerX = candidateX;
    playerY = candidateY;
  }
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
  if (gameState !== "playing" ||
      !levelIntro.classList.contains("hidden") ||
      !document.querySelector("#levelResult").classList.contains("hidden") ||
      !timerRunning ||
      challengeFinished) {
    interactionHint.textContent = "Interactions are unavailable right now";
    return false;
  }

  const greenhouseRect = greenhouse.getBoundingClientRect();
  const plotRect = plot.getBoundingClientRect();
  const plotX = plotRect.left - greenhouseRect.left + plotRect.width / 2;
  const plotY = plotRect.top - greenhouseRect.top + plotRect.height / 2;
  const distance = Math.hypot(playerX - plotX, playerY - plotY);

  if (distance >= 110) {
    interactionHint.textContent = `Move closer to Plot ${plot.querySelector(".plot-number").textContent}`;
    return false;
  }

  plot.classList.remove("interacted");
  void plot.offsetWidth;
  plot.classList.add("interacted");
  updatePlotCrop(plot, selectedCrop);
  const crop = plot.dataset.crop;
  const plotNumber = plot.querySelector(".plot-number").textContent;
  const profile = cropProfiles[crop];
  const planted = `Plot ${plotNumber}: ${profile.name} planted - ${profile.growth}, ${profile.water} water`;
  interactionHint.textContent = planted;
  waterPlot(plot);
  return true;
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
  if (gameState !== "playing") {
    window.requestAnimationFrame(movePlayer);
    return;
  }
  const previousX = playerX;
  const previousY = playerY;
  if (keys.has("arrowup") || keys.has("w")) playerY -= moveSpeed;
  if (keys.has("arrowdown") || keys.has("s")) playerY += moveSpeed;
  if (keys.has("arrowleft") || keys.has("a")) playerX -= moveSpeed;
  if (keys.has("arrowright") || keys.has("d")) playerX += moveSpeed;

  if (keys.size > 0) setPlayerPosition(previousX, previousY);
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
    if (gameState !== "playing") {
      interactionHint.textContent = "Controls are locked while paused";
      return;
    }
    const isActive = button.classList.toggle("active");
    button.setAttribute("aria-pressed", String(isActive));
    button.querySelector("strong").textContent = isActive ? "ON" : "OFF";

    const statusName = button.dataset.control;
    if (statusName === "Light") {
      growLightsActive = isActive;
      updateLightStatus();
      updateGrowthStatus();
      updateCropHealth();
    }
    if (statusName === "Temperature") {
      ventilationActive = isActive;
      updateTemperatureStatus();
      updateGrowthStatus();
      updateCropHealth();
    }
    const statusItem = [...document.querySelectorAll(".status-item")].find((item) =>
      item.textContent.includes(statusName)
    );

    if (statusItem) {
      const statusValue = statusItem.querySelector("strong");
      if (isActive) {
        if (statusName === "Light") updateLightStatus();
        if (statusName === "Temperature") updateTemperatureStatus();
        if (statusName === "Humidity") statusValue.textContent = "68%";
      } else {
        if (statusName === "Temperature") {
          updateTemperatureStatus();
        } else {
          statusValue.textContent = statusName === "Light" ? "Off" : "Manual";
        }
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
  if (gameState !== "playing") return;
  const previousSunlight = sunlight;
  sunlight = Math.max(0, Math.min(100, value));
  if (activeLevel === 2 && activeHazard?.type === "light") {
    const suitablePlots = [...document.querySelectorAll(".plot")].filter((plot) => {
      const profile = cropProfiles[plot.dataset.crop];
      return sunlight >= profile.light - 10 && sunlight <= profile.light + 10;
    }).length;
    activeHazardAdjusted = previousSunlight !== sunlight && suitablePlots >= 12;
  }
  lightRange.value = String(sunlight);
  lightValue.textContent = `${sunlight}%`;
  updateLightStatus();
  updateGrowthStatus();
  updateCropHealth();
  interactionHint.textContent = `Sunlight adjusted to ${sunlight}%`;
}

lightRange.addEventListener("input", (event) => setSunlight(Number(event.target.value)));
lightDecrease.addEventListener("click", () => setSunlight(sunlight - 5));
lightIncrease.addEventListener("click", () => setSunlight(sunlight + 5));

const waterRange = document.querySelector("#waterRange");
const waterValue = document.querySelector("#waterValue");
const waterDecrease = document.querySelector("#waterDecrease");
const waterIncrease = document.querySelector("#waterIncrease");

function setWaterDose(value) {
  if (gameState !== "playing") return;
  const previousWaterDose = waterDose;
  waterDose = Math.max(5, Math.min(20, value));
  if (activeLevel === 2 && activeHazard?.type === "water" &&
      activeHazard.name.includes("Rain burst") &&
      previousWaterDose !== waterDose && waterDose <= 5) {
    activeHazardAdjusted = true;
  }
  waterRange.value = String(waterDose);
  waterValue.textContent = `${waterDose}u`;
  interactionHint.textContent = `Water dose set to ${waterDose} units`;
}

waterRange.addEventListener("input", (event) => setWaterDose(Number(event.target.value)));
waterDecrease.addEventListener("click", () => setWaterDose(waterDose - 5));
waterIncrease.addEventListener("click", () => setWaterDose(waterDose + 5));

const temperatureRange = document.querySelector("#temperatureRange");
const temperatureValue = document.querySelector("#temperatureValue");
const temperatureDecrease = document.querySelector("#temperatureDecrease");
const temperatureIncrease = document.querySelector("#temperatureIncrease");

function setGreenhouseTemperature(value) {
  if (gameState !== "playing") return;
  const previousTemperature = greenhouseTemperature;
  greenhouseTemperature = Math.max(10, Math.min(35, value));
  if (activeLevel === 2 && activeHazard?.type === "temperature") {
    const suitablePlots = [...document.querySelectorAll(".plot")].filter((plot) => {
      const profile = cropProfiles[plot.dataset.crop];
      return greenhouseTemperature >= profile.temperature[0] &&
        greenhouseTemperature <= profile.temperature[1];
    }).length;
    activeHazardAdjusted = previousTemperature !== greenhouseTemperature && suitablePlots >= 12;
  }
  temperatureRange.value = String(greenhouseTemperature);
  temperatureValue.textContent = `${greenhouseTemperature}°C`;

  let temperatureLimited = false;
  if (ventilationActive && greenhouseTemperature > 28) {
    greenhouseTemperature = 28;
    temperatureRange.value = "28";
    temperatureValue.textContent = "28°C";
    temperatureLimited = true;
  }

  updateTemperatureStatus();
  updateGrowthStatus();
  updateCropHealth();
  interactionHint.textContent =
    temperatureLimited
      ? "Temperature limited to 28°C - ventilation is active"
      : `Greenhouse temperature set to ${greenhouseTemperature}°C`;
}

temperatureRange.addEventListener("input", (event) => setGreenhouseTemperature(Number(event.target.value)));
temperatureDecrease.addEventListener("click", () => setGreenhouseTemperature(greenhouseTemperature - 1));
temperatureIncrease.addEventListener("click", () => setGreenhouseTemperature(greenhouseTemperature + 1));

function clearActiveHazard(countResponse = true) {
  if (!activeHazard) return;

  if (countResponse && activeLevel === 2 && activeHazardAdjusted) {
    hazardResponses += 1;
    careScore += 2;
  }

  if (activeHazard.type === "temperature") {
    greenhouseTemperature = activeHazard.previousValue;
  } else if (activeHazard.type === "light") {
    sunlight = activeHazard.previousValue;
  }
  if (activeHazard.type === "water") {
    hazardExtraMoistureDecay = 0;
  }

  activeHazard = null;
  activeHazardAdjusted = false;
  hazardSeconds = 0;
  hazardCountdown = activeLevel === 2 ? 25 : 35;

  const alert = document.querySelector("#hazardAlert");
  alert.classList.add("hidden");
  alert.classList.remove("hazard-temperature", "hazard-light", "hazard-water");

  updateLightStatus();
  updateTemperatureStatus();
  updateWaterStatus();
  updateGrowthStatus();
  updateCropHealth();
}

function triggerEnvironmentHazard() {
  if (!timerRunning || challengeFinished) return;
  activeHazardAdjusted = false;

  const types = ["temperature", "light", "water"];
  const type = types[hazardTypeIndex % types.length];
  hazardTypeIndex += 1;
  const levelIntensity = activeLevel === 2 ? 1 : 0;
  const duration = activeLevel === 2 ? 18 : 24;
  let name = "";

  if (type === "temperature") {
    const heatWave = (hazardTypeIndex + levelIntensity) % 2 === 0;
    const previousValue = greenhouseTemperature;
    const change = levelIntensity ? 7 : 5;
    greenhouseTemperature = Math.max(
      10,
      Math.min(35, heatWave ? previousValue + change : previousValue - change)
    );
    activeHazard = {
      type,
      name,
      previousValue
    };
    name = heatWave ? "Heatwave - temperature spike" : "Cold snap - temperature drop";
    activeHazard.name = name;
  }

  if (type === "light") {
    const shadeFront = (hazardTypeIndex + levelIntensity) % 2 === 0;
    const previousValue = sunlight;
    sunlight = shadeFront
      ? Math.max(15, previousValue - (levelIntensity ? 40 : 30))
      : Math.min(100, previousValue + (levelIntensity ? 30 : 20));
    name = shadeFront ? "Cloud front - light loss" : "Solar flare - excess light";
    activeHazard = {
      type,
      name,
      previousValue
    };
  }

  if (type === "water") {
    const drySpell = (hazardTypeIndex + levelIntensity) % 2 === 0;
    if (drySpell) {
      hazardExtraMoistureDecay = levelIntensity ? 4 : 3;
      document.querySelectorAll(".plot").forEach((plot) => {
        plot.dataset.moisture = String(Math.max(
          20,
          Number(plot.dataset.moisture || 62) - (levelIntensity ? 8 : 5)
        ));
      });
      waterSupply = Math.max(0, waterSupply - (levelIntensity ? 12 : 8));
      name = "Dry spell - rapid moisture loss";
    } else {
      document.querySelectorAll(".plot").forEach((plot) => {
        plot.dataset.moisture = String(Math.min(
          95,
          Number(plot.dataset.moisture || 62) + (levelIntensity ? 10 : 7)
        ));
      });
      waterSupply = Math.min(100, waterSupply + (levelIntensity ? 8 : 12));
      name = "Rain burst - excess moisture";
    }
    activeHazard = {
      type,
      name,
      previousValue: null
    };
  }

  hazardSeconds = duration;

  const alert = document.querySelector("#hazardAlert");
  alert.classList.remove("hidden");
  alert.classList.remove("hazard-temperature", "hazard-light", "hazard-water");
  alert.classList.add(`hazard-${type}`);
  document.querySelector("#hazardName").textContent = name;
  document.querySelector("#hazardTimer").textContent =
    `00:${String(hazardSeconds).padStart(2, "0")}`;

  updateLightStatus();
  updateTemperatureStatus();
  updateWaterStatus();
  updateGrowthStatus();
  updateCropHealth();
  interactionHint.textContent = `Environment hazard: ${name}`;
}

function updateHazardStatus() {
  if (!timerRunning || challengeFinished) return;

  if (activeHazard) {
    hazardSeconds = Math.max(0, hazardSeconds - 1);
    document.querySelector("#hazardTimer").textContent =
      `00:${String(hazardSeconds).padStart(2, "0")}`;
    if (hazardSeconds === 0) {
      clearActiveHazard();
      interactionHint.textContent = "Hazard cleared - greenhouse conditions stabilizing";
    }
  } else {
    hazardCountdown = Math.max(0, hazardCountdown - 1);
    if (hazardCountdown === 0) triggerEnvironmentHazard();
  }
}

window.setInterval(() => {
  if (!timerRunning || gameState !== "playing") return;
  document.querySelectorAll(".plot").forEach((plot) => {
    const decay = LEVEL_CONFIG[activeLevel].moistureDecay + hazardExtraMoistureDecay;
    plot.dataset.moisture = String(Math.max(20, Number(plot.dataset.moisture || 62) - decay));
  });
  updateWaterStatus();
  updateCropHealth();
}, 12000);

window.setInterval(() => {
  if (timerRunning && gameState === "playing") updateGrowthStatus();
}, 1000);
window.setInterval(() => {
  if (timerRunning && gameState === "playing") {
    updateCropHealth();
    updatePeriodicCareScore();
  }
}, 5000);
window.setInterval(updateTimer, 1000);
window.setInterval(updateHazardStatus, 1000);

window.addEventListener("resize", setPlayerPosition);

let tutorialSteps = [
  {
    kicker: "Welcome to Greenhouse 01",
    title: "Learn the growing basics",
    text: "Select a crop, plant it in a matching bed, and keep its light, water, and temperature levels in the healthy range.",
    guide: true
  },
  {
    kicker: "Move and interact",
    title: "Explore the greenhouse",
    text: "Use WASD or the arrow keys to move the gardener. Press E near a plot or click a plot directly to interact.",
    guide: true
  },
  {
    kicker: "Control the environment",
    title: "Balance greenhouse systems",
    text: "Adjust sunlight, ventilation and temperature, and set the watering dose. Green icons and health bars show when crops are stable.",
    guide: false
  },
  {
    kicker: "Level 1 objective",
    title: "Grow a healthy greenhouse",
    text: "Maintain strong crop health, reach ready growth stages, and earn care points before the three-minute timer expires.",
    guide: false
  }
];

let tutorialStep = 0;
const levelIntro = document.querySelector("#levelIntro");
const tutorialTitle = document.querySelector("#tutorialTitle");
const tutorialKicker = document.querySelector("#tutorialKicker");
const tutorialText = document.querySelector("#tutorialText");
const tutorialProgress = document.querySelector("#tutorialProgress");
const controlGuide = document.querySelector("#controlGuide");
const nextTutorial = document.querySelector("#nextTutorial");
const skipTutorial = document.querySelector("#skipTutorial");

function renderTutorialStep() {
  const step = tutorialSteps[tutorialStep];
  tutorialProgress.textContent = `${tutorialStep + 1} / ${tutorialSteps.length}`;
  tutorialKicker.textContent = step.kicker;
  tutorialTitle.textContent = step.title;
  tutorialText.textContent = step.text;
  controlGuide.style.display = step.guide ? "grid" : "none";
  nextTutorial.textContent =
    tutorialStep === tutorialSteps.length - 1
      ? `Start ${LEVEL_CONFIG[activeLevel].name}`
      : "Next";
}

function finishTutorial() {
  levelIntro.classList.add("hidden");
  levelIntro.setAttribute("aria-hidden", "true");
  timerRunning = true;
  gameState = "playing";
  interactionHint.textContent =
    `${LEVEL_CONFIG[activeLevel].name} started - select a crop and move to a planting bed`;
  nextTutorial.blur();
}

nextTutorial.addEventListener("click", () => {
  if (tutorialStep < tutorialSteps.length - 1) {
    tutorialStep += 1;
    renderTutorialStep();
  } else {
    finishTutorial();
  }
});

skipTutorial.addEventListener("click", finishTutorial);

function startLevel(level) {
  activeLevel = level;
  const config = LEVEL_CONFIG[level];
  HEALTHY_CROP_TARGET = config.healthyTarget;
  READY_CROP_TARGET = config.readyTarget;
  remainingTime = config.timer;
  waterSupply = config.water;
  waterDose = level === 2 ? 5 : 10;
  sunlight = level === 2 ? 68 : 75;
  greenhouseTemperature = level === 2 ? 24 : 22;
  growLightsActive = true;
  ventilationActive = true;
  careScore = 0;
  gameScore = 0;
  hazardResponses = 0;
  activeHazardAdjusted = false;
  challengeFinished = false;
  timerRunning = false;
  gameState = "intro";
  document.title = `${config.name} - Greenhouse Environment`;
  activeHazard = null;
  hazardExtraMoistureDecay = 0;
  hazardTypeIndex = 0;
  hazardSeconds = 0;
  hazardCountdown = level === 2 ? 15 : 20;
  document.querySelector("#hazardAlert").classList.add("hidden");
  pauseOverlay.classList.add("hidden");
  pauseButton.textContent = "Pause";
  pauseButton.setAttribute("aria-label", "Pause game");

  document.querySelectorAll(".console-control").forEach((button) => {
    button.classList.add("active");
    button.setAttribute("aria-pressed", "true");
    button.querySelector("strong").textContent = "ON";
  });

  const greenhouse = document.querySelector(".greenhouse");
  greenhouse.classList.toggle("level-2", level === 2);
  document.querySelector("#greenhouseTitle").textContent =
    level === 2 ? "Greenhouse 02" : "Greenhouse 01";
  document.querySelector("#missionTitle").textContent =
    level === 2 ? "Complete mixed-crop challenge" : "Complete Level 1 challenge";
  document.querySelector(".intro-topline span").textContent = config.name;
  document.querySelector("#levelResult").classList.add("hidden");
  document.querySelector("#gameTimer").textContent =
    `${String(Math.floor(remainingTime / 60)).padStart(2, "0")}:${String(remainingTime % 60).padStart(2, "0")}`;

  document.querySelectorAll(".plot").forEach((plot, index) => {
    const crop = crops[index];
    plot.dataset.crop = crop;
    plot.dataset.moisture = "62";
    plot.dataset.growth = level === 2 ? String([35, 58, 78, 88][index % 4]) : String([20, 42, 68, 88][index % 4]);
    plot.dataset.health = "100";
    plot.className = `plot ${crop}`;
    plot.setAttribute("aria-label", `${cropProfiles[crop].name} planting plot`);
  });

  tutorialStep = 0;
  if (level === 2) {
    tutorialSteps = [
      { kicker: "Welcome to Greenhouse 02", title: "Enter the balanced-growth challenge", text: "Level 2 uses mixed crops, 75 water units, and faster moisture loss.", guide: false },
      { kicker: "Crop requirements", title: "Grow five lettuces and more", text: "You need 5 mature lettuces, 3 mature tomatoes, 2 mature carrots, 16 healthy crops, and 12 ready crops.", guide: false },
      { kicker: "Control the climate", title: "Keep every crop in range", text: "The greenhouse starts warmer. Adjust sunlight and temperature while watering frequently.", guide: false },
      { kicker: "Environment hazards", title: "React to sudden changes", text: "Heatwaves, cold snaps, cloud fronts, solar flares, dry spells, and rain bursts occur throughout the challenge. Manage at least 3.", guide: false },
      { kicker: "Four-minute objective", title: "Complete the challenge", text: "Meet the mixed-crop, health, ready-crop, and hazard-response targets before the timer expires.", guide: false }
    ];
  } else {
    tutorialSteps = [
      { kicker: "Welcome to Greenhouse 01", title: "Learn the growing basics", text: "Select a crop, plant it in a matching bed, and keep its light, water, and temperature levels in the healthy range.", guide: true },
      { kicker: "Move and interact", title: "Explore the greenhouse", text: "Use WASD or the arrow keys to move. Press E near a plot or click it directly.", guide: true },
      { kicker: "Control the environment", title: "Balance greenhouse systems", text: "Adjust sunlight, ventilation and temperature, and set the watering dose.", guide: false },
      { kicker: "Watch for hazards", title: "Respond to changing conditions", text: "Heat, cold, cloud cover, sudden light, dry spells, and rain may disrupt the greenhouse.", guide: false },
      { kicker: "Level 1 objective", title: "Grow a healthy greenhouse", text: "Maintain 12 healthy crops and reach 8 ready crops before the timer expires.", guide: false }
    ];
  }

  levelIntro.classList.remove("hidden");
  levelIntro.removeAttribute("aria-hidden");
  document.querySelector("#lightRange").value = String(sunlight);
  document.querySelector("#lightValue").textContent = `${sunlight}%`;
  document.querySelector("#temperatureRange").value = String(greenhouseTemperature);
  document.querySelector("#temperatureValue").textContent = `${greenhouseTemperature}°C`;
  document.querySelector("#waterRange").value = String(waterDose);
  document.querySelector("#waterValue").textContent = `${waterDose}u`;
  document.querySelector("#waterSupply").textContent = `${waterSupply}u`;
  renderTutorialStep();
  updateLightStatus();
  updateWaterStatus();
  updateTemperatureStatus();
  updateGrowthStatus();
  updateCropHealth();
  updateHUD();
}

document.querySelector("#retryLevel").addEventListener("click", () => {
  if (challengeFinished && activeLevel === 1 &&
      document.querySelector(".result-card").classList.contains("success")) {
    startLevel(2);
  } else {
    startLevel(activeLevel);
  }
});

const pauseOverlay = document.querySelector("#pauseOverlay");
const pauseButton = document.querySelector("#pauseButton");
const resumeButton = document.querySelector("#resumeButton");
const restartButton = document.querySelector("#restartButton");

function readLevelProgress() {
  try {
    return JSON.parse(sessionStorage.getItem("greenhouseLevelProgress")) || {
      unlockedLevel: 1,
      completedLevels: [],
      bestScores: {}
    };
  } catch {
    return {
      unlockedLevel: 1,
      completedLevels: [],
      bestScores: {}
    };
  }
}

function saveLevelProgress(success) {
  if (!success) return;
  const progress = readLevelProgress();
  if (!progress.completedLevels.includes(activeLevel)) {
    progress.completedLevels.push(activeLevel);
  }
  progress.unlockedLevel = Math.max(progress.unlockedLevel, activeLevel + 1);
  progress.bestScores[String(activeLevel)] =
    Math.max(progress.bestScores[String(activeLevel)] || 0, gameScore);
  sessionStorage.setItem("greenhouseLevelProgress", JSON.stringify(progress));

  document.querySelector("#missionTitle").textContent =
    `${LEVEL_CONFIG[activeLevel].name} complete - Score ${gameScore}`;
}

function pauseGame() {
  if (gameState !== "playing") return;
  pausedBeforeState = gameState;
  gameState = "paused";
  timerRunning = false;
  pauseOverlay.classList.remove("hidden");
  pauseOverlay.setAttribute("aria-hidden", "false");
  const progress = readLevelProgress();
  document.querySelector("#pauseProgress").textContent =
    `${LEVEL_CONFIG[activeLevel].name} in progress - Score ${gameScore} - ` +
    `Level ${progress.unlockedLevel > activeLevel ? "2 unlocked" : "1 unlocked"}`;
  pauseButton.textContent = "Resume";
  pauseButton.setAttribute("aria-label", "Resume game");
  keys.clear();
}

function resumeGame() {
  if (gameState !== "paused") return;
  gameState = pausedBeforeState;
  timerRunning = true;
  pauseOverlay.classList.add("hidden");
  pauseOverlay.setAttribute("aria-hidden", "true");
  pauseButton.textContent = "Pause";
  pauseButton.setAttribute("aria-label", "Pause game");
  interactionHint.textContent = `${LEVEL_CONFIG[activeLevel].name} resumed`;
}

pauseButton.addEventListener("click", () => {
  if (gameState === "paused") resumeGame();
  else pauseGame();
});
resumeButton.addEventListener("click", resumeGame);
restartButton.addEventListener("click", () => startLevel(activeLevel));

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" || event.key.toLowerCase() === "p") {
    event.preventDefault();
    if (gameState === "paused") resumeGame();
    else pauseGame();
  }
});

renderTutorialStep();

setPlayerPosition();
updateLightStatus();
updateWaterStatus();
updateTemperatureStatus();
updateGrowthStatus();
updateCropHealth();
updateHUD();
window.requestAnimationFrame(movePlayer);
