/* Cat Collector - HTML5 Canvas Game */
(function () {
  "use strict";

  // Canvas setup and coordinate system
  const canvas = document.getElementById("gameCanvas");
  const context = canvas.getContext("2d", { alpha: false });

  const BASE_WIDTH = 800;
  const BASE_HEIGHT = 600;
  let viewScale = 1;
  let viewOffsetX = 0;
  let viewOffsetY = 0;

  function resizeCanvas() {
    const devicePixelRatio = window.devicePixelRatio || 1;
    const displayWidth = canvas.clientWidth;
    const displayHeight = canvas.clientHeight;

    const scaleX = displayWidth / BASE_WIDTH;
    const scaleY = displayHeight / BASE_HEIGHT;
    viewScale = Math.min(scaleX, scaleY);
    const contentWidth = BASE_WIDTH * viewScale;
    const contentHeight = BASE_HEIGHT * viewScale;
    viewOffsetX = (displayWidth - contentWidth) / 2;
    viewOffsetY = (displayHeight - contentHeight) / 2;

    canvas.width = Math.floor(displayWidth * devicePixelRatio);
    canvas.height = Math.floor(displayHeight * devicePixelRatio);

    context.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.setTransform(
      devicePixelRatio * viewScale,
      0,
      0,
      devicePixelRatio * viewScale,
      devicePixelRatio * viewOffsetX,
      devicePixelRatio * viewOffsetY
    );
  }

  // UI elements
  const scoreText = document.getElementById("scoreText");
  const livesText = document.getElementById("livesText");
  const highScoreText = document.getElementById("highScoreText");
  const menuOverlay = document.getElementById("menuOverlay");
  const gameOverOverlay = document.getElementById("gameOverOverlay");
  const finalScoreText = document.getElementById("finalScoreText");
  const finalHighScoreText = document.getElementById("finalHighScoreText");
  const startBtn = document.getElementById("startBtn");
  const restartBtn = document.getElementById("restartBtn");
  const backToMenuBtn = document.getElementById("backToMenuBtn");
  const pauseBtn = document.getElementById("pauseBtn");

  // Input management
  const inputState = {
    up: false,
    down: false,
    left: false,
    right: false,
    pausePressed: false,
  };

  function bindKeyboard() {
    const keyToAction = {
      ArrowUp: "up",
      KeyW: "up",
      ArrowDown: "down",
      KeyS: "down",
      ArrowLeft: "left",
      KeyA: "left",
      ArrowRight: "right",
      KeyD: "right",
    };
    window.addEventListener("keydown", (e) => {
      const code = e.code;
      if (code === "KeyP" || code === "Escape") {
        inputState.pausePressed = true;
        e.preventDefault();
        return;
      }
      if (keyToAction[code]) {
        inputState[keyToAction[code]] = true;
        e.preventDefault();
      }
    });
    window.addEventListener("keyup", (e) => {
      const code = e.code;
      if (keyToAction[code]) {
        inputState[keyToAction[code]] = false;
        e.preventDefault();
      }
    });
  }

  function bindTouchControls() {
    function press(pressing, action) {
      inputState[action] = pressing;
    }
    function wireButton(id, action) {
      const el = document.getElementById(id);
      const start = (e) => {
        press(true, action);
        e.preventDefault();
      };
      const end = (e) => {
        press(false, action);
        e.preventDefault();
      };
      ["touchstart", "mousedown"].forEach((t) => el.addEventListener(t, start));
      ["touchend", "touchcancel", "mouseup", "mouseleave"].forEach((t) =>
        el.addEventListener(t, end)
      );
    }
    wireButton("btnUp", "up");
    wireButton("btnDown", "down");
    wireButton("btnLeft", "left");
    wireButton("btnRight", "right");
  }

  // Game state
  const gameState = {
    scene: "menu", // menu | playing | paused | gameover
    score: 0,
    highScore: Number(localStorage.getItem("cat_high_score") || 0),
    lives: 3,
    isInvincible: false,
    invincibleTimerMs: 0,
  };

  // World boundaries (in base coordinates)
  const worldBounds = { x: 40, y: 40, width: BASE_WIDTH - 80, height: BASE_HEIGHT - 80 };

  // Entities
  const playerCat = {
    x: BASE_WIDTH / 2,
    y: BASE_HEIGHT / 2,
    radius: 20,
    baseSpeed: 240,
    velocityX: 0,
    velocityY: 0,
  };

  const fishItems = [];
  const dogEnemies = [];

  function resetGame() {
    gameState.score = 0;
    gameState.lives = 3;
    gameState.scene = "playing";
    gameState.isInvincible = false;
    gameState.invincibleTimerMs = 0;

    playerCat.x = BASE_WIDTH / 2;
    playerCat.y = BASE_HEIGHT / 2;

    fishItems.length = 0;
    dogEnemies.length = 0;
    for (let i = 0; i < 5; i++) spawnFish();
    for (let i = 0; i < 3; i++) spawnDog();

    updateHud();
  }

  function updateHud() {
    scoreText.textContent = `得分: ${gameState.score}`;
    livesText.textContent = `生命: ${gameState.lives}`;
    highScoreText.textContent = `最高分: ${gameState.highScore}`;
  }

  // Spawning helpers
  function randomInRange(min, max) {
    return Math.random() * (max - min) + min;
  }
  function positionNotNearPlayer(x, y, minDistance) {
    const dx = x - playerCat.x;
    const dy = y - playerCat.y;
    return dx * dx + dy * dy > minDistance * minDistance;
  }

  function spawnFish() {
    let x, y;
    do {
      x = randomInRange(worldBounds.x + 20, worldBounds.x + worldBounds.width - 20);
      y = randomInRange(worldBounds.y + 20, worldBounds.y + worldBounds.height - 20);
    } while (!positionNotNearPlayer(x, y, 120));
    fishItems.push({ x, y, radius: 14, bobPhase: Math.random() * Math.PI * 2 });
  }

  function spawnDog() {
    let x, y;
    do {
      x = randomInRange(worldBounds.x + 30, worldBounds.x + worldBounds.width - 30);
      y = randomInRange(worldBounds.y + 30, worldBounds.y + worldBounds.height - 30);
    } while (!positionNotNearPlayer(x, y, 180));
    const angle = randomInRange(0, Math.PI * 2);
    const speed = randomInRange(80, 140);
    dogEnemies.push({
      x,
      y,
      radius: 22,
      velocityX: Math.cos(angle) * speed,
      velocityY: Math.sin(angle) * speed,
      colorHue: Math.floor(randomInRange(15, 30)),
    });
  }

  // Drawing helpers
  function drawWorldBackground(ctx) {
    // Soft playfield with rounded rectangle
    ctx.save();
    ctx.fillStyle = "#f3f8ff";
    roundRect(ctx, worldBounds.x, worldBounds.y, worldBounds.width, worldBounds.height, 16);
    ctx.fill();

    // Grid
    ctx.strokeStyle = "#e6eefc";
    ctx.lineWidth = 1;
    for (let x = worldBounds.x + 20; x < worldBounds.x + worldBounds.width; x += 40) {
      line(x, worldBounds.y + 6, x, worldBounds.y + worldBounds.height - 6);
    }
    for (let y = worldBounds.y + 20; y < worldBounds.y + worldBounds.height; y += 40) {
      line(worldBounds.x + 6, y, worldBounds.x + worldBounds.width - 6, y);
    }
    ctx.restore();
  }

  function drawCat(ctx, cat, isInvincible) {
    ctx.save();
    ctx.translate(cat.x, cat.y);

    const bodyColor = isInvincible ? "hsl(200 90% 55%)" : "hsl(220 28% 40%)";
    const earColor = "hsl(220 28% 28%)";
    const noseColor = "#ff8aa0";

    // Tail
    ctx.save();
    ctx.rotate(Math.atan2(cat.velocityY, cat.velocityX) * 0.2);
    ctx.fillStyle = bodyColor;
    roundRect(ctx, -cat.radius - 20, 6, 28, 10, 5);
    ctx.fill();
    ctx.restore();

    // Body
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.ellipse(0, 6, cat.radius + 6, cat.radius + 2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Head
    ctx.beginPath();
    ctx.arc(0, -8, cat.radius, 0, Math.PI * 2);
    ctx.fill();

    // Ears
    ctx.fillStyle = earColor;
    triangle(-cat.radius + 6, -8 - cat.radius + 6, -4, -8 - cat.radius - 6, -cat.radius + 16, -8 - cat.radius + 10);
    triangle(cat.radius - 6, -8 - cat.radius + 6, 4, -8 - cat.radius - 6, cat.radius - 16, -8 - cat.radius + 10);

    // Eyes
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.ellipse(-8, -12, 6, 8, 0, 0, Math.PI * 2);
    ctx.ellipse(8, -12, 6, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#111";
    ctx.beginPath();
    ctx.arc(-8, -12, 2.8, 0, Math.PI * 2);
    ctx.arc(8, -12, 2.8, 0, Math.PI * 2);
    ctx.fill();

    // Nose
    ctx.fillStyle = noseColor;
    ctx.beginPath();
    ctx.arc(0, -2, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawDog(ctx, dog) {
    ctx.save();
    ctx.translate(dog.x, dog.y);

    const dogColor = `hsl(${dog.colorHue} 60% 45%)`;
    ctx.fillStyle = dogColor;

    // Body
    roundRect(ctx, -18, -10, 36, 20, 8);
    ctx.fill();

    // Head
    roundRect(ctx, 12, -12, 18, 18, 6);
    ctx.fill();

    // Ear
    ctx.fillStyle = `hsl(${dog.colorHue} 60% 35%)`;
    roundRect(ctx, 20, -18, 8, 10, 3);
    ctx.fill();

    // Eye
    ctx.fillStyle = "#111";
    ctx.beginPath();
    ctx.arc(22, -6, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawFish(ctx, fish, t) {
    ctx.save();
    const bob = Math.sin(t * 0.006 + fish.bobPhase) * 2;
    ctx.translate(fish.x, fish.y + bob);

    ctx.fillStyle = "hsl(200 80% 55%)";
    ctx.strokeStyle = "hsl(200 80% 40%)";
    ctx.lineWidth = 1.5;

    // Body
    ctx.beginPath();
    ctx.ellipse(0, 0, 12, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Tail
    ctx.beginPath();
    ctx.moveTo(-12, 0);
    ctx.lineTo(-18, -6);
    ctx.lineTo(-18, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Eye
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(7, -2, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#111";
    ctx.beginPath();
    ctx.arc(8, -2, 1, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // Primitive helpers
  function roundRect(ctx, x, y, w, h, r) {
    const radius = Math.min(r || 0, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  function triangle(x1, y1, x2, y2, x3, y3) {
    context.beginPath();
    context.moveTo(x1, y1);
    context.lineTo(x2, y2);
    context.lineTo(x3, y3);
    context.closePath();
    context.fill();
  }

  function line(x1, y1, x2, y2) {
    context.beginPath();
    context.moveTo(x1, y1);
    context.lineTo(x2, y2);
    context.stroke();
  }

  // Physics and collisions
  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function distanceSquared(ax, ay, bx, by) {
    const dx = ax - bx;
    const dy = ay - by;
    return dx * dx + dy * dy;
  }

  // Scene control
  function showMenu() {
    menuOverlay.classList.add("visible");
    gameOverOverlay.classList.remove("visible");
    gameState.scene = "menu";
  }

  function showGameOver() {
    finalScoreText.textContent = `得分: ${gameState.score}`;
    finalHighScoreText.textContent = `最高分: ${gameState.highScore}`;
    gameOverOverlay.classList.add("visible");
    gameState.scene = "gameover";
  }

  function togglePause() {
    if (gameState.scene === "playing") {
      gameState.scene = "paused";
      pauseBtn.textContent = "▶";
    } else if (gameState.scene === "paused") {
      gameState.scene = "playing";
      pauseBtn.textContent = "⏸";
    }
  }

  // Event wiring
  startBtn.addEventListener("click", () => {
    menuOverlay.classList.remove("visible");
    resetGame();
  });

  restartBtn.addEventListener("click", () => {
    gameOverOverlay.classList.remove("visible");
    resetGame();
  });

  backToMenuBtn.addEventListener("click", () => {
    gameOverOverlay.classList.remove("visible");
    showMenu();
  });

  pauseBtn.addEventListener("click", () => {
    if (gameState.scene === "menu" || gameState.scene === "gameover") return;
    togglePause();
  });

  // Core update loop
  let previousTimestampMs = performance.now();
  function gameLoop(nowMs) {
    const deltaTimeMs = Math.min(nowMs - previousTimestampMs, 50);
    previousTimestampMs = nowMs;

    resizeCanvas();

    if (gameState.scene === "playing") {
      updateGame(deltaTimeMs);
      renderGame(nowMs);
    } else if (gameState.scene === "paused") {
      renderGame(nowMs);
      drawPauseBadge();
    } else {
      renderGame(nowMs); // Render static background/menu state
    }

    // Handle one-shot pause key after rendering to avoid input loss
    if (inputState.pausePressed) {
      inputState.pausePressed = false;
      if (gameState.scene === "playing" || gameState.scene === "paused") {
        togglePause();
      }
    }

    requestAnimationFrame(gameLoop);
  }

  function updateGame(dtMs) {
    const dt = dtMs / 1000;

    // Update player movement
    const desiredX = (inputState.right ? 1 : 0) - (inputState.left ? 1 : 0);
    const desiredY = (inputState.down ? 1 : 0) - (inputState.up ? 1 : 0);

    const moveLength = Math.hypot(desiredX, desiredY) || 1;
    const moveX = (desiredX / moveLength) * playerCat.baseSpeed * dt;
    const moveY = (desiredY / moveLength) * playerCat.baseSpeed * dt;

    playerCat.x += moveX;
    playerCat.y += moveY;

    playerCat.velocityX = moveX / dt;
    playerCat.velocityY = moveY / dt;

    const minX = worldBounds.x + playerCat.radius;
    const maxX = worldBounds.x + worldBounds.width - playerCat.radius;
    const minY = worldBounds.y + playerCat.radius;
    const maxY = worldBounds.y + worldBounds.height - playerCat.radius;
    playerCat.x = clamp(playerCat.x, minX, maxX);
    playerCat.y = clamp(playerCat.y, minY, maxY);

    // Update dogs
    for (const dog of dogEnemies) {
      dog.x += dog.velocityX * dt;
      dog.y += dog.velocityY * dt;

      // Bounce inside bounds
      if (dog.x - dog.radius < worldBounds.x) {
        dog.x = worldBounds.x + dog.radius;
        dog.velocityX *= -1;
      } else if (dog.x + dog.radius > worldBounds.x + worldBounds.width) {
        dog.x = worldBounds.x + worldBounds.width - dog.radius;
        dog.velocityX *= -1;
      }
      if (dog.y - dog.radius < worldBounds.y) {
        dog.y = worldBounds.y + dog.radius;
        dog.velocityY *= -1;
      } else if (dog.y + dog.radius > worldBounds.y + worldBounds.height) {
        dog.y = worldBounds.y + worldBounds.height - dog.radius;
        dog.velocityY *= -1;
      }
    }

    // Collect fish
    for (let i = fishItems.length - 1; i >= 0; i--) {
      const fish = fishItems[i];
      const r = playerCat.radius + fish.radius - 2;
      if (distanceSquared(playerCat.x, playerCat.y, fish.x, fish.y) <= r * r) {
        fishItems.splice(i, 1);
        gameState.score += 10;
        if (gameState.score % 50 === 0) spawnDog();
        spawnFish();
        updateHud();
      }
    }

    // Invincibility timer
    if (gameState.isInvincible) {
      gameState.invincibleTimerMs -= dtMs;
      if (gameState.invincibleTimerMs <= 0) {
        gameState.isInvincible = false;
        gameState.invincibleTimerMs = 0;
      }
    }

    // Collide with dogs
    if (!gameState.isInvincible) {
      for (const dog of dogEnemies) {
        const r = playerCat.radius + dog.radius - 4;
        if (distanceSquared(playerCat.x, playerCat.y, dog.x, dog.y) <= r * r) {
          gameState.lives -= 1;
          if (gameState.lives <= 0) {
            // Update high score
            if (gameState.score > gameState.highScore) {
              gameState.highScore = gameState.score;
              localStorage.setItem("cat_high_score", String(gameState.highScore));
            }
            updateHud();
            showGameOver();
            return;
          } else {
            gameState.isInvincible = true;
            gameState.invincibleTimerMs = 1200;
            updateHud();
          }
          break;
        }
      }
    }
  }

  function renderGame(nowMs) {
    // Clear full canvas area (in base coordinates via transform already set)
    context.clearRect(-1000, -1000, 4000, 4000);

    // Background and world
    drawWorldBackground(context);

    // Entities
    for (const fish of fishItems) drawFish(context, fish, nowMs);

    for (const dog of dogEnemies) drawDog(context, dog);

    drawCat(context, playerCat, gameState.isInvincible && Math.floor(nowMs / 80) % 2 === 0);

    // Draw border
    context.save();
    context.lineWidth = 3;
    context.strokeStyle = "#cfe0ff";
    roundRect(context, worldBounds.x, worldBounds.y, worldBounds.width, worldBounds.height, 16);
    context.stroke();
    context.restore();
  }

  function drawPauseBadge() {
    context.save();
    const w = 220, h = 60;
    const x = BASE_WIDTH / 2 - w / 2;
    const y = 20;
    context.fillStyle = "rgba(255,255,255,.9)";
    roundRect(context, x, y, w, h, 12);
    context.fill();
    context.fillStyle = "#111";
    context.font = "700 22px system-ui, -apple-system, Segoe UI, Roboto";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText("已暂停 - Press P 继续", BASE_WIDTH / 2, y + h / 2);
    context.restore();
  }

  // Boot
  bindKeyboard();
  bindTouchControls();
  updateHud();
  showMenu();
  requestAnimationFrame(gameLoop);
})();