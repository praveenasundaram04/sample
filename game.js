(() => {
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  const scoreEl = document.getElementById("score");
  const highScoreEl = document.getElementById("high-score");
  const livesEl = document.getElementById("lives");
  const overlayEl = document.getElementById("overlay");
  const overlayTitleEl = document.getElementById("overlay-title");
  const overlaySubtitleEl = document.getElementById("overlay-subtitle");
  const startBtn = document.getElementById("start-btn");

  const W = canvas.width;
  const H = canvas.height;
  const HIGH_SCORE_KEY = "star_collector_high_score";

  const keys = new Set();

  const state = {
    mode: "start", // "start" | "playing" | "gameover"
    score: 0,
    highScore: Number(localStorage.getItem(HIGH_SCORE_KEY) || 0),
    lives: 3,
    elapsed: 0,
    lastTime: 0,
    starSpawnTimer: 0,
    asteroidSpawnTimer: 0,
  };

  const player = {
    x: W / 2,
    y: H / 2,
    vx: 0,
    vy: 0,
    radius: 17,
    speed: 320,
    accel: 1500,
    angle: -Math.PI / 2,
    thrust: 0,
    invulnTimer: 0,
  };

  const bgStars = Array.from({ length: 130 }, () => {
    const isBright = Math.random() < 0.16;
    const tints = ["#e2efff", "#bfe6ff", "#ffe7b3", "#ffd6f0"];
    return {
      x: Math.random() * W,
      y: Math.random() * H,
      r: isBright ? Math.random() * 1.4 + 1.2 : Math.random() * 1.2 + 0.35,
      speed: isBright ? Math.random() * 18 + 14 : Math.random() * 14 + 5,
      alpha: isBright ? Math.random() * 0.35 + 0.55 : Math.random() * 0.5 + 0.2,
      twinkleOffset: Math.random() * Math.PI * 2,
      bright: isBright,
      color: tints[Math.floor(Math.random() * tints.length)],
    };
  });

  const nebulae = [
    { x: W * 0.22, y: H * 0.28, r: 220, color: "rgba(76, 201, 240, 0.11)" },
    { x: W * 0.78, y: H * 0.68, r: 250, color: "rgba(247, 37, 133, 0.10)" },
    { x: W * 0.55, y: H * 0.22, r: 190, color: "rgba(114, 9, 183, 0.10)" },
  ];

  const planets = [
    {
      x: W * 0.82,
      y: H * 0.24,
      r: 36,
      baseColor: "#2b3a67",
      highlightColor: "#5c7cfa",
      hasRing: true,
      ringColor: "rgba(114, 239, 221, 0.24)",
    },
    {
      x: W * 0.14,
      y: H * 0.78,
      r: 22,
      baseColor: "#3d2c54",
      highlightColor: "#b5179e",
      hasRing: false,
    },
  ];

  const spaceDust = Array.from({ length: 28 }, () => ({
    x: Math.random() * W,
    y: Math.random() * H,
    vx: (Math.random() - 0.5) * 18,
    vy: Math.random() * 24 + 10,
    size: Math.random() * 1.6 + 0.6,
    alpha: Math.random() * 0.35 + 0.15,
  }));

  let stars = [];
  let asteroids = [];
  let particles = [];

  highScoreEl.textContent = state.highScore;

  function resetGame() {
    state.score = 0;
    state.lives = 3;
    state.elapsed = 0;
    state.starSpawnTimer = 0.2;
    state.asteroidSpawnTimer = 1.2;

    player.x = W / 2;
    player.y = H / 2;
    player.vx = 0;
    player.vy = 0;
    player.angle = -Math.PI / 2;
    player.invulnTimer = 0;

    stars = [];
    asteroids = [];
    particles = [];

    for (let i = 0; i < 4; i += 1) {
      spawnStar();
    }

    updateHud();
  }

  function startGame() {
    resetGame();
    state.mode = "playing";
    overlayEl.classList.add("hidden");
  }

  function endGame() {
    state.mode = "gameover";
    if (state.score > state.highScore) {
      state.highScore = state.score;
      localStorage.setItem(HIGH_SCORE_KEY, String(state.highScore));
    }
    updateHud();
    overlayTitleEl.textContent = "MISSION OVER";
    overlaySubtitleEl.textContent = `Final Score: ${state.score} — Press Space or click below to fly again.`;
    startBtn.textContent = "PLAY AGAIN";
    overlayEl.classList.remove("hidden");
  }

  function updateHud() {
    scoreEl.textContent = state.score;
    highScoreEl.textContent = state.highScore;
    livesEl.textContent = state.lives;
  }

  function spawnStar() {
    const isBonus = Math.random() < 0.2;
    const margin = 36;
    stars.push({
      x: margin + Math.random() * (W - margin * 2),
      y: margin + Math.random() * (H - margin * 2),
      radius: isBonus ? 13 : 10,
      points: isBonus ? 25 : 10,
      color: isBonus ? "#4cc9f0" : "#ffd166",
      pulse: Math.random() * Math.PI * 2,
    });
  }

  function spawnAsteroid() {
    const edge = Math.floor(Math.random() * 4);
    const radius = 16 + Math.random() * 14;
    let x = 0;
    let y = 0;

    if (edge === 0) {
      x = Math.random() * W;
      y = -radius;
    } else if (edge === 1) {
      x = W + radius;
      y = Math.random() * H;
    } else if (edge === 2) {
      x = Math.random() * W;
      y = H + radius;
    } else {
      x = -radius;
      y = Math.random() * H;
    }

    const targetX = W * (0.25 + Math.random() * 0.5);
    const targetY = H * (0.25 + Math.random() * 0.5);
    const angle = Math.atan2(targetY - y, targetX - x);
    const speed = 75 + Math.random() * 75 + Math.min(state.elapsed * 2, 110);

    asteroids.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 2.4,
    });
  }

  function emitParticles(x, y, color, count = 12) {
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 40 + Math.random() * 140;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
        size: 2 + Math.random() * 2.5,
        color,
      });
    }
  }

  function update(dt) {
    // Always animate background stars
    for (const s of bgStars) {
      s.y += s.speed * dt;
      if (s.y > H + 2) {
        s.y = -2;
        s.x = Math.random() * W;
      }
    }

    for (const d of spaceDust) {
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      if (d.y > H + 4) d.y = -4;
      if (d.x < -4) d.x = W + 4;
      if (d.x > W + 4) d.x = -4;
    }

    if (state.mode !== "playing") {
      return;
    }

    state.elapsed += dt;

    // Player movement
    let moveX = 0;
    let moveY = 0;
    if (keys.has("ArrowLeft") || keys.has("KeyA")) moveX -= 1;
    if (keys.has("ArrowRight") || keys.has("KeyD")) moveX += 1;
    if (keys.has("ArrowUp") || keys.has("KeyW")) moveY -= 1;
    if (keys.has("ArrowDown") || keys.has("KeyS")) moveY += 1;

    if (moveX !== 0 || moveY !== 0) {
      const len = Math.hypot(moveX, moveY);
      moveX /= len;
      moveY /= len;

      player.vx += moveX * player.accel * dt;
      player.vy += moveY * player.accel * dt;

      const currentSpeed = Math.hypot(player.vx, player.vy);
      if (currentSpeed > player.speed) {
        player.vx = (player.vx / currentSpeed) * player.speed;
        player.vy = (player.vy / currentSpeed) * player.speed;
      }

      // Smoothly rotate toward movement direction
      const targetAngle = Math.atan2(moveY, moveX);
      let diff = targetAngle - player.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      player.angle += diff * Math.min(1, dt * 14);
      player.thrust = Math.min(1, player.thrust + dt * 8);

      // Glowing thruster particles
      if (Math.random() < 0.85) {
        particles.push({
          x: player.x - Math.cos(player.angle) * 16,
          y: player.y - Math.sin(player.angle) * 16,
          vx: -Math.cos(player.angle) * (85 + Math.random() * 45) + (Math.random() - 0.5) * 30,
          vy: -Math.sin(player.angle) * (85 + Math.random() * 45) + (Math.random() - 0.5) * 30,
          life: 0.28,
          maxLife: 0.28,
          size: 2.5 + Math.random() * 1.5,
          color: Math.random() < 0.5 ? "#4cc9f0" : "#72efdd",
        });
      }
    } else {
      const damping = Math.exp(-5.5 * dt);
      player.vx *= damping;
      player.vy *= damping;
      player.thrust = Math.max(0, player.thrust - dt * 6);
    }

    player.x += player.vx * dt;
    player.y += player.vy * dt;

    if (player.x < player.radius) {
      player.x = player.radius;
      player.vx = 0;
    } else if (player.x > W - player.radius) {
      player.x = W - player.radius;
      player.vx = 0;
    }

    if (player.y < player.radius) {
      player.y = player.radius;
      player.vy = 0;
    } else if (player.y > H - player.radius) {
      player.y = H - player.radius;
      player.vy = 0;
    }

    if (player.invulnTimer > 0) {
      player.invulnTimer = Math.max(0, player.invulnTimer - dt);
    }

    // Spawn stars & asteroids
    state.starSpawnTimer -= dt;
    if (state.starSpawnTimer <= 0 && stars.length < 7) {
      spawnStar();
      state.starSpawnTimer = 1.25;
    }

    state.asteroidSpawnTimer -= dt;
    if (state.asteroidSpawnTimer <= 0) {
      spawnAsteroid();
      state.asteroidSpawnTimer = Math.max(0.55, 1.8 - state.elapsed * 0.02);
    }

    // Collect stars
    for (let i = stars.length - 1; i >= 0; i -= 1) {
      const star = stars[i];
      star.pulse += dt * 4;
      const dist = Math.hypot(player.x - star.x, player.y - star.y);
      if (dist < player.radius + star.radius) {
        state.score += star.points;
        emitParticles(star.x, star.y, star.color, 14);
        stars.splice(i, 1);
        updateHud();
      }
    }

    // Update asteroids & check collisions
    for (let i = asteroids.length - 1; i >= 0; i -= 1) {
      const a = asteroids[i];
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      a.rot += a.rotSpeed * dt;

      if (a.x < -60 || a.x > W + 60 || a.y < -60 || a.y > H + 60) {
        asteroids.splice(i, 1);
        continue;
      }

      if (player.invulnTimer <= 0) {
        const dist = Math.hypot(player.x - a.x, player.y - a.y);
        if (dist < player.radius + a.radius - 4) {
          state.lives -= 1;
          player.invulnTimer = 1.5;
          emitParticles(player.x, player.y, "#f72585", 20);
          asteroids.splice(i, 1);
          updateHud();

          if (state.lives <= 0) {
            endGame();
            return;
          }
        }
      }
    }

    // Update particles
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
      }
    }
  }

  function drawBackground() {
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, "#030612");
    grad.addColorStop(0.55, "#060b1e");
    grad.addColorStop(1, "#0a0f29");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Nebula clouds
    for (const n of nebulae) {
      const nebGrad = ctx.createRadialGradient(n.x, n.y, 10, n.x, n.y, n.r);
      nebGrad.addColorStop(0, n.color);
      nebGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = nebGrad;
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Distant planets
    for (const p of planets) {
      ctx.save();
      const planetGrad = ctx.createRadialGradient(
        p.x - p.r * 0.35,
        p.y - p.r * 0.35,
        p.r * 0.15,
        p.x,
        p.y,
        p.r
      );
      planetGrad.addColorStop(0, p.highlightColor);
      planetGrad.addColorStop(0.65, p.baseColor);
      planetGrad.addColorStop(1, "rgba(5, 8, 20, 0.95)");

      ctx.fillStyle = planetGrad;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();

      if (p.hasRing) {
        ctx.translate(p.x, p.y);
        ctx.rotate(-0.32);
        ctx.strokeStyle = p.ringColor;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.r * 1.75, p.r * 0.42, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Glowing & twinkling stars
    const now = performance.now() * 0.001;
    for (const s of bgStars) {
      const twinkle = 0.7 + 0.3 * Math.sin(now * 2 + s.twinkleOffset);
      ctx.save();
      ctx.globalAlpha = s.alpha * twinkle;
      ctx.fillStyle = s.color;
      if (s.bright) {
        ctx.shadowColor = s.color;
        ctx.shadowBlur = 8;
      }
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Small moving space-dust particles
    for (const d of spaceDust) {
      ctx.fillStyle = `rgba(180, 225, 255, ${d.alpha})`;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawStarShape(x, y, spikes, outerR, innerR, color) {
    let rot = (Math.PI / 2) * 3;
    const step = Math.PI / spikes;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x, y - outerR);
    for (let i = 0; i < spikes; i += 1) {
      ctx.lineTo(x + Math.cos(rot) * outerR, y + Math.sin(rot) * outerR);
      rot += step;
      ctx.lineTo(x + Math.cos(rot) * innerR, y + Math.sin(rot) * innerR);
      rot += step;
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 14;
    ctx.fill();
    ctx.restore();
  }

  function drawPlayer() {
    if (player.invulnTimer > 0 && Math.floor(player.invulnTimer * 12) % 2 === 0) {
      return;
    }

    const now = performance.now() * 0.001;
    const flicker = 0.85 + 0.3 * Math.sin(now * 42);
    const flameLen = (10 + player.thrust * 16) * flicker;

    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(player.angle);

    // Glowing engine exhaust flame
    ctx.save();
    ctx.shadowColor = "#4cc9f0";
    ctx.shadowBlur = 16;

    ctx.beginPath();
    ctx.moveTo(-10, -5.5);
    ctx.lineTo(-10 - flameLen, 0);
    ctx.lineTo(-10, 5.5);
    ctx.closePath();
    ctx.fillStyle = "rgba(76, 201, 240, 0.88)";
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-10, -2.8);
    ctx.lineTo(-10 - flameLen * 0.6, 0);
    ctx.lineTo(-10, 2.8);
    ctx.closePath();
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.restore();

    // Swept wings
    ctx.beginPath();
    ctx.moveTo(6, 0);
    ctx.lineTo(-13, -15);
    ctx.lineTo(-10, -4);
    ctx.lineTo(-10, 4);
    ctx.lineTo(-13, 15);
    ctx.closePath();
    ctx.fillStyle = "#1d3557";
    ctx.strokeStyle = "#4cc9f0";
    ctx.lineWidth = 1.6;
    ctx.fill();
    ctx.stroke();

    // Main hull
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(-11, -9);
    ctx.lineTo(-7, 0);
    ctx.lineTo(-11, 9);
    ctx.closePath();

    const hullGrad = ctx.createLinearGradient(-11, 0, 20, 0);
    hullGrad.addColorStop(0, "#3a86ff");
    hullGrad.addColorStop(1, "#72efdd");
    ctx.fillStyle = hullGrad;
    ctx.shadowColor = "#4cc9f0";
    ctx.shadowBlur = 14;
    ctx.fill();

    // Cockpit canopy
    ctx.beginPath();
    ctx.ellipse(4, 0, 5.5, 3.2, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#edf2f4";
    ctx.fill();

    ctx.restore();
  }

  function drawAsteroids() {
    for (const a of asteroids) {
      ctx.save();
      ctx.translate(a.x, a.y);
      ctx.rotate(a.rot);

      ctx.beginPath();
      const sides = 7;
      for (let i = 0; i < sides; i += 1) {
        const ang = (i / sides) * Math.PI * 2;
        const r = a.radius * (i % 2 === 0 ? 1 : 0.82);
        const px = Math.cos(ang) * r;
        const py = Math.sin(ang) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();

      ctx.fillStyle = "#3a3f58";
      ctx.strokeStyle = "#8d99ae";
      ctx.lineWidth = 2;
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawParticles() {
    for (const p of particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function render() {
    drawBackground();

    for (const star of stars) {
      const scale = 1 + Math.sin(star.pulse) * 0.14;
      drawStarShape(star.x, star.y, 5, star.radius * scale, star.radius * 0.48 * scale, star.color);
    }

    drawAsteroids();
    drawParticles();
    if (state.mode === "playing") {
      drawPlayer();
    }
  }

  function gameLoop(timestamp) {
    if (!state.lastTime) state.lastTime = timestamp;
    const dt = Math.min(0.05, (timestamp - state.lastTime) / 1000);
    state.lastTime = timestamp;

    update(dt);
    render();
    requestAnimationFrame(gameLoop);
  }

  window.addEventListener("keydown", (e) => {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
      e.preventDefault();
    }
    keys.add(e.code);

    if (e.code === "Space" && state.mode !== "playing") {
      startGame();
    }
  });

  window.addEventListener("keyup", (e) => {
    keys.delete(e.code);
  });

  startBtn.addEventListener("click", startGame);

  requestAnimationFrame(gameLoop);
})();
