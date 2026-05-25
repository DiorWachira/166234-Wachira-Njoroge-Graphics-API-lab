// @ts-nocheck
const canvas = document.getElementById("scene-canvas");
const planetNameElement = document.getElementById("planet-name");
const planetDescriptionElement = document.getElementById("planet-description");
const resetFocusButton = document.getElementById("reset-focus");
const togglePauseButton = document.getElementById("toggle-pause");

let previousTime = 0;

function syncPauseButton() {
  if (!togglePauseButton) {
    return;
  }
  const paused = Pipeline.isPaused();
  togglePauseButton.textContent = paused ? "Resume" : "Pause";
  togglePauseButton.setAttribute("aria-pressed", paused ? "true" : "false");
}

function updateInfoCard() {
  const info = Pipeline.getSelectedInfo();
  planetNameElement.textContent = info.name;
  planetDescriptionElement.textContent = info.description;
}

function pointerToCanvasCoords(event) {
  const rect = canvas.getBoundingClientRect();
  return new Vec2(event.clientX - rect.left, event.clientY - rect.top);
}

function bindEvents() {
  window.addEventListener("resize", () => {
    Pipeline.resizeViewport();
  });

  canvas.addEventListener("mousemove", (event) => {
    const pointer = pointerToCanvasCoords(event);
    const hovered = Pipeline.getPlanetAtScreenPoint(pointer.x, pointer.y);
    Pipeline.setHoveredPlanet(hovered);
    canvas.style.cursor = hovered ? "pointer" : "default";
  });

  canvas.addEventListener("click", (event) => {
    const pointer = pointerToCanvasCoords(event);
    const selected = Pipeline.getPlanetAtScreenPoint(pointer.x, pointer.y);
    Pipeline.setSelectedPlanet(selected);
    updateInfoCard();
  });

  resetFocusButton.addEventListener("click", () => {
    Pipeline.setSelectedPlanet(null);
    updateInfoCard();
  });

  togglePauseButton.addEventListener("click", () => {
    Pipeline.togglePaused();
    syncPauseButton();
  });

  window.addEventListener("keydown", (event) => {
    if (event.code !== "Space") {
      return;
    }
    event.preventDefault();
    Pipeline.togglePaused();
    syncPauseButton();
  });
}

function animationFrame(timestamp) {
  if (!previousTime) {
    previousTime = timestamp;
  }
  const dt = Math.min((timestamp - previousTime) / 1000, 0.05);
  previousTime = timestamp;

  Pipeline.applicationStage(dt);
  Pipeline.geometryStage();
  Pipeline.rasterizationStage();

  requestAnimationFrame(animationFrame);
}

function init() {
  if (!canvas || !planetNameElement || !planetDescriptionElement || !resetFocusButton || !togglePauseButton) {
    return;
  }
  Pipeline.initPipeline(canvas);
  bindEvents();
  updateInfoCard();
  syncPauseButton();
  requestAnimationFrame(animationFrame);
}

window.addEventListener("load", init);
