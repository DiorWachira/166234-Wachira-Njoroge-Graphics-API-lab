const Pipeline = (() => {
  const state = {
    canvas: null,
    ctx: null,
    viewport: { width: 0, height: 0, centerX: 0, centerY: 0 },
    solarSystem: null,
    stars: [],
    time: 0,
    paused: false,
    selectedPlanet: null,
    hoveredPlanet: null,
    camera: {
      position: new Vec2(0, 0),
      zoom: 1,
      targetPosition: new Vec2(0, 0),
      targetZoom: 1
    }
  };

  function initPipeline(canvas) {
    state.canvas = canvas;
    state.ctx = canvas.getContext("2d");
    state.solarSystem = createSolarSystem();
    state.stars = createStarfield(760, 3600);
    resizeViewport();
  }

  function resizeViewport() {
    const dpr = window.devicePixelRatio || 1;
    const width = window.innerWidth;
    const height = window.innerHeight;

    state.canvas.width = Math.floor(width * dpr);
    state.canvas.height = Math.floor(height * dpr);
    state.canvas.style.width = `${width}px`;
    state.canvas.style.height = `${height}px`;

    state.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    state.viewport = {
      width,
      height,
      centerX: width * 0.5,
      centerY: height * 0.5
    };
  }

  function worldToScreen(point) {
    return new Vec2(
      (point.x - state.camera.position.x) * state.camera.zoom + state.viewport.centerX,
      (point.y - state.camera.position.y) * state.camera.zoom + state.viewport.centerY
    );
  }

  function screenToWorld(point) {
    return new Vec2(
      (point.x - state.viewport.centerX) / state.camera.zoom + state.camera.position.x,
      (point.y - state.viewport.centerY) / state.camera.zoom + state.camera.position.y
    );
  }

  function getPlanetAtScreenPoint(x, y) {
    const worldPoint = screenToWorld(new Vec2(x, y));
    const sunWorld = state.solarSystem.sun.getWorldPosition();
    let hit = null;

    for (const planet of state.solarSystem.planets) {
      const planetWorld = planet.getWorldPosition(state.time, sunWorld);
      if (worldPoint.distanceTo(planetWorld) <= planet.radius * 1.25) {
        hit = planet;
      }
    }

    return hit;
  }

  function setSelectedPlanet(planet) {
    state.selectedPlanet = planet || null;
  }

  function setHoveredPlanet(planet) {
    state.hoveredPlanet = planet || null;
  }

  function togglePaused() {
    state.paused = !state.paused;
    return state.paused;
  }

  function isPaused() {
    return state.paused;
  }

  function getSystemFitZoom() {
    const maxOrbit = state.solarSystem.planets.reduce((largest, planet) => Math.max(largest, planet.orbitRadius), 0);
    const radiusWithPadding = maxOrbit + 180;
    const minHalfScreen = Math.max(180, Math.min(state.viewport.width, state.viewport.height) * 0.5 - 60);
    return clamp(minHalfScreen / radiusWithPadding, 0.34, 1);
  }

  function getSelectedInfo() {
    if (state.selectedPlanet) {
      return {
        name: state.selectedPlanet.name,
        description: state.selectedPlanet.description
      };
    }
    return {
      name: "Solar System",
      description:
        "Select any planet to focus on it. The camera will zoom to the planet and the panel will show quick facts."
    };
  }

  // Application stage: updates world state, selection, and camera targets.
  function applicationStage(dt) {
    if (!state.paused) {
      state.time += dt;
    }

    const sunWorld = state.solarSystem.sun.getWorldPosition();
    if (state.selectedPlanet) {
      const selectedWorld = state.selectedPlanet.getWorldPosition(state.time, sunWorld);
      state.camera.targetPosition = selectedWorld;
      state.camera.targetZoom = clamp(4.4 - state.selectedPlanet.radius * 0.06, 1.8, 3.8);
    } else {
      state.camera.targetPosition = sunWorld;
      state.camera.targetZoom = getSystemFitZoom();
    }

    state.camera.position = new Vec2(
      damp(state.camera.position.x, state.camera.targetPosition.x, 4.5, dt),
      damp(state.camera.position.y, state.camera.targetPosition.y, 4.5, dt)
    );
    state.camera.zoom = damp(state.camera.zoom, state.camera.targetZoom, 3.8, dt);
  }

  // Geometry stage: converts world coordinates into draw-ready screen data.
  function geometryStage() {
    const sun = state.solarSystem.sun;
    const sunWorld = sun.getWorldPosition();
    sun.worldPosition = sunWorld;
    sun.screenPosition = worldToScreen(sunWorld);

    for (const planet of state.solarSystem.planets) {
      const worldPos = planet.getWorldPosition(state.time, sunWorld);
      const screenPos = worldToScreen(worldPos);
      planet.worldPosition = worldPos;
      planet.screenPosition = screenPos;
      planet.screenRadius = planet.radius * state.camera.zoom;

      const margin = 120;
      planet.isVisible =
        screenPos.x + planet.screenRadius > -margin &&
        screenPos.x - planet.screenRadius < state.viewport.width + margin &&
        screenPos.y + planet.screenRadius > -margin &&
        screenPos.y - planet.screenRadius < state.viewport.height + margin;
    }
  }

  // Rasterization stage: draws stars, orbits, sun, planets, and UI hints.
  function rasterizationStage() {
    const ctx = state.ctx;
    const { width, height } = state.viewport;

    const backdrop = ctx.createLinearGradient(0, 0, width, height);
    backdrop.addColorStop(0, "#04070f");
    backdrop.addColorStop(0.38, "#050d1d");
    backdrop.addColorStop(1, "#020309");
    ctx.fillStyle = backdrop;
    ctx.fillRect(0, 0, width, height);

    drawNebulae();
    drawStarfield();
    drawOrbits();
    drawSun();
    drawPlanets();
    drawHintText();
  }

  function drawNebulae() {
    const ctx = state.ctx;
    const { width, height } = state.viewport;
    const driftX = Math.sin(state.time * 0.05) * 24;
    const driftY = Math.cos(state.time * 0.04) * 18;

    const clouds = [
      { x: width * 0.18 + driftX, y: height * 0.22 + driftY, r: Math.max(width, height) * 0.5, color: "rgba(42, 82, 128, 0.16)" },
      { x: width * 0.8 - driftX * 0.8, y: height * 0.7 - driftY * 0.6, r: Math.max(width, height) * 0.62, color: "rgba(28, 52, 98, 0.13)" },
      { x: width * 0.55 + driftY * 0.7, y: height * 0.32 - driftX * 0.4, r: Math.max(width, height) * 0.45, color: "rgba(72, 58, 98, 0.09)" }
    ];

    for (const cloud of clouds) {
      const glow = ctx.createRadialGradient(cloud.x, cloud.y, 0, cloud.x, cloud.y, cloud.r);
      glow.addColorStop(0, cloud.color);
      glow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cloud.x, cloud.y, cloud.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawStarfield() {
    const ctx = state.ctx;
    for (const star of state.stars) {
      const parallax = 0.16 + (1 - star.depth) * 0.55;
      const spreadScale = 0.25 + (1 - star.depth) * 0.55;
      const screenX = (star.x - state.camera.position.x * parallax) * spreadScale + state.viewport.centerX;
      const screenY = (star.y - state.camera.position.y * parallax) * spreadScale + state.viewport.centerY;
      if (screenX < -10 || screenY < -10 || screenX > state.viewport.width + 10 || screenY > state.viewport.height + 10) {
        continue;
      }

      const twinkle = (Math.sin(state.time * star.twinkleSpeed + star.phase) + 1) * 0.5;
      ctx.globalAlpha = star.alpha * (0.58 + twinkle * 0.42);
      ctx.fillStyle = `hsl(${star.hue} ${star.saturation}% ${78 + twinkle * 12}%)`;
      ctx.beginPath();
      ctx.arc(screenX, screenY, star.size, 0, Math.PI * 2);
      ctx.fill();

      if (star.isSpark && twinkle > 0.85) {
        ctx.strokeStyle = `hsla(${star.hue} ${star.saturation}% 84% / 0.65)`;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(screenX - star.size * 3.2, screenY);
        ctx.lineTo(screenX + star.size * 3.2, screenY);
        ctx.moveTo(screenX, screenY - star.size * 3.2);
        ctx.lineTo(screenX, screenY + star.size * 3.2);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawOrbits() {
    const ctx = state.ctx;
    const sunScreen = state.solarSystem.sun.screenPosition;
    ctx.save();
    ctx.strokeStyle = "rgba(182, 210, 245, 0.14)";
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 8]);
    for (const planet of state.solarSystem.planets) {
      ctx.beginPath();
      ctx.arc(sunScreen.x, sunScreen.y, planet.orbitRadius * state.camera.zoom, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawSun() {
    const ctx = state.ctx;
    const sun = state.solarSystem.sun;
    const sunRadius = sun.radius * state.camera.zoom;
    const p = sun.screenPosition;
    const pulse = 0.9 + Math.sin(state.time * 1.1) * 0.1;

    drawSunProminences(p, sunRadius, pulse);

    const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, sunRadius * 3.8 * pulse);
    glow.addColorStop(0, "rgba(255, 214, 90, 0.95)");
    glow.addColorStop(0.28, "rgba(255, 164, 44, 0.55)");
    glow.addColorStop(1, "rgba(255, 120, 30, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(p.x, p.y, sunRadius * 3.8 * pulse, 0, Math.PI * 2);
    ctx.fill();

    const core = ctx.createRadialGradient(
      p.x - sunRadius * 0.35,
      p.y - sunRadius * 0.35,
      sunRadius * 0.15,
      p.x,
      p.y,
      sunRadius
    );
    core.addColorStop(0, "hsl(52 100% 78%)");
    core.addColorStop(0.6, "hsl(40 94% 58%)");
    core.addColorStop(1, "hsl(24 90% 44%)");
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(p.x, p.y, sunRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "rgba(255, 226, 176, 0.33)";
    ctx.lineWidth = Math.max(1.2, sunRadius * 0.03);
    ctx.beginPath();
    ctx.arc(p.x, p.y, sunRadius * 1.08, 0, Math.PI * 2);
    ctx.stroke();
  }

  function drawSunProminences(center, sunRadius, pulse) {
    const ctx = state.ctx;
    const petals = 20;
    const baseLength = sunRadius * (1.35 + pulse * 0.2);

    ctx.save();
    ctx.translate(center.x, center.y);

    for (let i = 0; i < petals; i += 1) {
      const t = i / petals;
      const angle = t * Math.PI * 2 + state.time * 0.22;
      const wobble = Math.sin(state.time * 2.1 + i * 1.7) * 0.11;
      const inner = sunRadius * 0.95;
      const outer = baseLength + Math.sin(state.time * 1.6 + i * 1.2) * (sunRadius * 0.22);
      const spread = sunRadius * (0.13 + (0.06 + wobble));

      ctx.save();
      ctx.rotate(angle);

      const flame = ctx.createLinearGradient(inner, 0, outer, 0);
      flame.addColorStop(0, "rgba(255, 224, 146, 0.34)");
      flame.addColorStop(0.52, "rgba(255, 162, 64, 0.28)");
      flame.addColorStop(1, "rgba(255, 96, 42, 0)");

      ctx.fillStyle = flame;
      ctx.beginPath();
      ctx.moveTo(inner, -spread * 0.52);
      ctx.quadraticCurveTo((inner + outer) * 0.52, -spread * 1.45, outer, 0);
      ctx.quadraticCurveTo((inner + outer) * 0.52, spread * 1.45, inner, spread * 0.52);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }

    ctx.restore();
  }

  function drawPlanets() {
    const ctx = state.ctx;
    for (const planet of state.solarSystem.planets) {
      if (!planet.isVisible) {
        continue;
      }

      if (planet.hasRing) {
        drawPlanetRing(planet);
      }

      const p = planet.screenPosition;
      const isSmallInnerPlanet =
        planet.name === "Mercury" ||
        planet.name === "Venus" ||
        planet.name === "Earth" ||
        planet.name === "Mars";
      const minDisplayRadius = isSmallInnerPlanet ? 4.4 : 2;
      const r = Math.max(minDisplayRadius, planet.screenRadius);

      const g = ctx.createRadialGradient(
        p.x - r * 0.34,
        p.y - r * 0.38,
        r * 0.15,
        p.x,
        p.y,
        r
      );
      g.addColorStop(0, `hsl(${planet.color.h} ${planet.color.s + 18}% ${clamp(planet.color.l + 18, 0, 100)}%)`);
      g.addColorStop(0.65, `hsl(${planet.color.h} ${planet.color.s}% ${planet.color.l}%)`);
      g.addColorStop(1, `hsl(${planet.color.h} ${clamp(planet.color.s - 16, 0, 100)}% ${clamp(planet.color.l - 23, 0, 100)}%)`);

      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();

      const lightDir = p.sub(state.solarSystem.sun.screenPosition);
      const d = Math.max(1, lightDir.length());
      const nx = lightDir.x / d;
      const ny = lightDir.y / d;
      const terminator = ctx.createRadialGradient(
        p.x + nx * r * 0.25,
        p.y + ny * r * 0.25,
        r * 0.2,
        p.x + nx * r * 1.2,
        p.y + ny * r * 1.2,
        r * 1.35
      );
      terminator.addColorStop(0, "rgba(0, 0, 0, 0)");
      terminator.addColorStop(1, "rgba(0, 0, 0, 0.48)");
      ctx.fillStyle = terminator;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();

      const atmosphere = ctx.createRadialGradient(p.x, p.y, r * 0.86, p.x, p.y, r * 1.38);
      atmosphere.addColorStop(0, "rgba(160, 204, 255, 0)");
      atmosphere.addColorStop(1, "rgba(160, 204, 255, 0.17)");
      ctx.fillStyle = atmosphere;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r * 1.38, 0, Math.PI * 2);
      ctx.fill();

      if (isSmallInnerPlanet && state.camera.zoom <= 0.95) {
        ctx.strokeStyle = "rgba(236, 245, 255, 0.55)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r + 1.4, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (planet.name === "Jupiter") {
        ctx.save();
        ctx.strokeStyle = "rgba(255, 230, 200, 0.35)";
        ctx.lineWidth = Math.max(1, r * 0.08);
        for (let i = -2; i <= 2; i += 1) {
          const y = p.y + i * r * 0.24;
          ctx.beginPath();
          ctx.arc(p.x, y, r * 0.86, Math.PI * 0.15, Math.PI * 0.85);
          ctx.stroke();
        }
        ctx.restore();
      }

      const isActive = state.selectedPlanet === planet || state.hoveredPlanet === planet;
      if (isActive) {
        ctx.strokeStyle = state.selectedPlanet === planet ? "rgba(255,255,255,0.9)" : "rgba(220,235,255,0.7)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r + 6, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (state.camera.zoom < 0.95 || isActive) {
        ctx.fillStyle = "rgba(225, 236, 255, 0.9)";
        ctx.font = "600 12px Rajdhani, Segoe UI, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(planet.name, p.x, p.y - r - 10);
      }
    }
  }

  function drawPlanetRing(planet) {
    const ctx = state.ctx;
    const p = planet.screenPosition;
    const r = Math.max(3, planet.screenRadius);

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(-0.4);

    ctx.strokeStyle = "rgba(221, 210, 188, 0.75)";
    ctx.lineWidth = Math.max(2, r * 0.18);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.65, r * 0.52, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = "rgba(255, 245, 220, 0.33)";
    ctx.lineWidth = Math.max(1, r * 0.08);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.44, r * 0.44, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawHintText() {
    const ctx = state.ctx;
    ctx.fillStyle = "rgba(230, 240, 255, 0.84)";
    ctx.font = "600 14px Rajdhani, Segoe UI, sans-serif";
    ctx.textAlign = "left";
    const pauseLabel = state.paused ? "Paused" : "Running";
    ctx.fillText(`Click a planet to zoom • Space to pause (${pauseLabel})`, 20, state.viewport.height - 24);
  }

  return {
    initPipeline,
    resizeViewport,
    applicationStage,
    geometryStage,
    rasterizationStage,
    getPlanetAtScreenPoint,
    setSelectedPlanet,
    setHoveredPlanet,
    getSelectedInfo,
    togglePaused,
    isPaused
  };
})();
