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
  grid.appendChild(plot);
});
