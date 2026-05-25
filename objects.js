class Star {
  constructor(config) {
    this.name = config.name;
    this.radius = config.radius;
    this.color = config.color;
    this.description = config.description;
  }

  getWorldPosition() {
    return new Vec2(0, 0);
  }
}

class Planet {
  constructor(config) {
    this.name = config.name;
    this.radius = config.radius;
    this.orbitRadius = config.orbitRadius;
    this.orbitSpeed = config.orbitSpeed;
    this.phase = config.phase;
    this.color = config.color;
    this.description = config.description;
    this.hasRing = Boolean(config.hasRing);
  }

  getWorldPosition(time, center) {
    const angle = this.phase + time * this.orbitSpeed;
    return new Vec2(
      center.x + Math.cos(angle) * this.orbitRadius,
      center.y + Math.sin(angle) * this.orbitRadius
    );
  }
}

function createSolarSystem() {
  const sun = new Star({
    name: "Sun",
    radius: 60,
    color: { h: 48, s: 95, l: 56 },
    description: "The star at the center of our system, powering every orbit with its gravity."
  });

  const planets = [
    new Planet({
      name: "Mercury",
      radius: 8,
      orbitRadius: 120,
      orbitSpeed: 1.55,
      phase: 0.3,
      color: { h: 28, s: 18, l: 52 },
      description: "A small rocky world with extreme day and night temperatures."
    }),
    new Planet({
      name: "Venus",
      radius: 12,
      orbitRadius: 175,
      orbitSpeed: 1.15,
      phase: 2.2,
      color: { h: 36, s: 62, l: 58 },
      description: "A bright, cloud-covered planet with a dense and very hot atmosphere."
    }),
    new Planet({
      name: "Earth",
      radius: 14,
      orbitRadius: 235,
      orbitSpeed: 0.95,
      phase: 4.1,
      color: { h: 207, s: 62, l: 50 },
      description: "Our home planet, rich with oceans, atmosphere, and life."
    }),
    new Planet({
      name: "Mars",
      radius: 11,
      orbitRadius: 295,
      orbitSpeed: 0.76,
      phase: 1.6,
      color: { h: 12, s: 62, l: 47 },
      description: "The red planet known for iron-rich dust and giant ancient volcanoes."
    }),
    new Planet({
      name: "Jupiter",
      radius: 33,
      orbitRadius: 395,
      orbitSpeed: 0.45,
      phase: 3.8,
      color: { h: 34, s: 54, l: 55 },
      description: "The largest planet, a gas giant with colorful cloud bands and powerful storms."
    }),
    new Planet({
      name: "Saturn",
      radius: 28,
      orbitRadius: 520,
      orbitSpeed: 0.34,
      phase: 0.5,
      color: { h: 42, s: 48, l: 66 },
      hasRing: true,
      description: "A gas giant famous for its wide rings made of ice and rock fragments."
    }),
    new Planet({
      name: "Uranus",
      radius: 20,
      orbitRadius: 635,
      orbitSpeed: 0.24,
      phase: 2.8,
      color: { h: 189, s: 39, l: 57 },
      description: "An ice giant that rotates on its side, giving it unusual seasons."
    }),
    new Planet({
      name: "Neptune",
      radius: 19,
      orbitRadius: 740,
      orbitSpeed: 0.2,
      phase: 5.3,
      color: { h: 226, s: 53, l: 51 },
      description: "A distant blue giant with very strong winds in its upper atmosphere."
    })
  ];

  return { sun, planets };
}

function createStarfield(count, spread) {
  const stars = [];
  for (let i = 0; i < count; i += 1) {
    const depth = Math.random();
    const temperature = Math.random();
    stars.push({
      x: (Math.random() - 0.5) * spread * 2,
      y: (Math.random() - 0.5) * spread * 2,
      depth,
      size: 0.35 + Math.pow(1 - depth, 2) * 2.25,
      alpha: 0.2 + Math.pow(1 - depth, 1.3) * 0.7,
      twinkleSpeed: 0.7 + Math.random() * 3.8,
      phase: Math.random() * Math.PI * 2,
      hue: temperature > 0.72 ? 38 + Math.random() * 20 : 200 + Math.random() * 35,
      saturation: temperature > 0.72 ? 75 : 52,
      isSpark: Math.random() > 0.985
    });
  }
  return stars;
}
