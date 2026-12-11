// =========================================================
// ROCK PAPER SCISSORS: game logic
// =========================================================

const WIN_SCORE = 5;

// Emoji for each move, and what each move beats
const MOVES = { rock: "✊", paper: "✋", scissors: "✌️" };
const BEATS = { rock: "scissors", paper: "rock", scissors: "paper" };

// Game state
const state = { player: 0, cpu: 0, streak: 0, over: false };

// DOM references
const playerScoreEl = document.getElementById("player-score");
const cpuScoreEl = document.getElementById("cpu-score");
const streakEl = document.getElementById("streak");
const playerHandEl = document.getElementById("player-hand");
const cpuHandEl = document.getElementById("cpu-hand");
const resultEl = document.getElementById("result");
const choiceButtons = document.querySelectorAll(".choice");
const resetButton = document.getElementById("reset");

/** Pick a random move for the computer. */
function getCpuMove() {
  const keys = Object.keys(MOVES);
  return keys[Math.floor(Math.random() * keys.length)];
}

/** Decide the round: returns "win", "lose" or "draw" from the player's view. */
function decideRound(player, cpu) {
  if (player === cpu) return "draw";
  return BEATS[player] === cpu ? "win" : "lose";
}

/** Update the scoreboard numbers on screen. */
function renderScores() {
  playerScoreEl.textContent = state.player;
  cpuScoreEl.textContent = state.cpu;
  streakEl.textContent = state.streak;
}

/** Show the result message with a colour class. */
function showResult(text, type) {
  resultEl.textContent = text;
  resultEl.className = "result " + type;
}

/** Lock or unlock the choice buttons. */
function setButtonsDisabled(disabled) {
  choiceButtons.forEach((btn) => (btn.disabled = disabled));
}

/** Play one round with the player's chosen move. */
function playRound(playerMove) {
  if (state.over) return;

  const cpuMove = getCpuMove();
  const outcome = decideRound(playerMove, cpuMove);

  // Shake animation first, reveal moves after a short delay
  setButtonsDisabled(true);
  sfx.shake();
  playerHandEl.textContent = "✊";
  cpuHandEl.textContent = "✊";
  playerHandEl.className = "hand shake";
  cpuHandEl.className = "hand hand--cpu shake";
  showResult("Rock... paper... scissors!", "draw");

  setTimeout(() => {
    playerHandEl.textContent = MOVES[playerMove];
    cpuHandEl.textContent = MOVES[cpuMove];
    playerHandEl.className = "hand " + (outcome === "win" ? "win" : outcome === "lose" ? "lose" : "");
    cpuHandEl.className = "hand hand--cpu " + (outcome === "lose" ? "win" : outcome === "win" ? "lose" : "");

    applyOutcome(outcome, playerMove, cpuMove);
    setButtonsDisabled(state.over);
  }, 550);
}

/** Update scores/streak and check whether the match is finished. */
function applyOutcome(outcome, playerMove, cpuMove) {
  if (outcome === "win") {
    state.player++;
    state.streak++;
    showResult(`You win! ${capitalize(playerMove)} beats ${cpuMove}.`, "win");
    sfx.win();
    burstFromElement(playerHandEl, 36);          // gold sparkles on your hand
    bump(playerScoreEl);
  } else if (outcome === "lose") {
    state.cpu++;
    state.streak = 0;
    showResult(`You lose! ${capitalize(cpuMove)} beats ${playerMove}.`, "lose");
    sfx.lose();
    burstFromElement(cpuHandEl, 24);             // rose sparkles on the CPU hand
    shakeScreen();
    bump(cpuScoreEl);
  } else {
    sfx.draw();
    showResult("It's a draw!", "draw");
    burstFromElement(playerHandEl, 10);
    burstFromElement(cpuHandEl, 10);
  }

  renderScores();
  checkMatchEnd();
}

/** End the match when someone reaches the winning score. */
function checkMatchEnd() {
  if (state.player < WIN_SCORE && state.cpu < WIN_SCORE) return;

  state.over = true;
  const playerWon = state.player > state.cpu;
  showResult(
    playerWon ? "🏆 You won the match! Press reset to play again." : "💀 CPU won the match. Press reset to try again.",
    playerWon ? "win" : "lose"
  );
  if (playerWon) { confettiRain(); sfx.fanfare(); } else sfx.lose();                 // celebrate the match win!
}

/** Reset everything for a new match. */
function resetGame() {
  state.player = 0;
  state.cpu = 0;
  state.streak = 0;
  state.over = false;

  playerHandEl.textContent = "❔";
  cpuHandEl.textContent = "❔";
  playerHandEl.className = "hand";
  cpuHandEl.className = "hand hand--cpu";
  showResult("Make your move", "");
  renderScores();
  setButtonsDisabled(false);
}

function capitalize(word) {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

// Event listeners
choiceButtons.forEach((btn) =>
  btn.addEventListener("click", () => { sfx.click(); playRound(btn.dataset.choice); })
);
resetButton.addEventListener("click", resetGame);

/* =========================================================
   VISUAL EFFECTS
   1. Sparkle canvas (round and match win effects)
   2. Cursor: shared by the whole site (../cursor.js)
   3. Small helpers: bump, shake, confetti
   ========================================================= */

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const canvas = document.getElementById("sparkles");
const ctx = canvas.getContext("2d");
const particles = [];
const COLORS = ["#f5c76b", "#ff3d81", "#9b5cff", "#2ef2d0", "#fff1d0"];

function resizeCanvas() {
  canvas.width = innerWidth;
  canvas.height = innerHeight;
}
resizeCanvas();
addEventListener("resize", resizeCanvas);

/** Create one sparkle at (x, y). `burst` makes it faster and bigger. */
function spawn(x, y, burst = false, colors = COLORS) {
  const angle = Math.random() * Math.PI * 2;
  const speed = burst ? 2 + Math.random() * 5 : 0.3 + Math.random() * 1.1;
  particles.push({
    x, y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed - (burst ? 0 : 0.4),
    size: burst ? 3 + Math.random() * 5 : 2 + Math.random() * 4,
    life: 1,
    decay: burst ? 0.018 : 0.025 + Math.random() * 0.02,
    color: colors[Math.floor(Math.random() * colors.length)],
    spin: Math.random() * Math.PI,
    gravity: 0.03,
    shape: "star",
  });
}

/** Burst of sparkles from the centre of an element. */
function burstFromElement(el, count) {
  if (reduceMotion) return;
  const r = el.getBoundingClientRect();
  for (let i = 0; i < count; i++) spawn(r.left + r.width / 2, r.top + r.height / 2, true);
}

/** Falling confetti across the whole screen (match win). */
function confettiRain() {
  if (reduceMotion) return;
  for (let i = 0; i < 140; i++) {
    particles.push({
      x: Math.random() * canvas.width,
      y: -20 - Math.random() * canvas.height * 0.5,
      vx: (Math.random() - 0.5) * 2,
      vy: 2 + Math.random() * 3,
      size: 4 + Math.random() * 5,
      life: 1,
      decay: 0.004,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      spin: Math.random() * Math.PI,
      gravity: 0.02,
      shape: "rect",
    });
  }
}

/** Draw one particle (four-point star or confetti rectangle). */
function drawParticle(p) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.spin);
  ctx.globalAlpha = Math.max(p.life, 0);
  ctx.fillStyle = p.color;
  ctx.shadowColor = p.color;
  ctx.shadowBlur = 12;

  if (p.shape === "rect") {
    ctx.fillRect(-p.size / 2, -p.size, p.size, p.size * 2);
  } else {
    const s = p.size * p.life + 0.5;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 === 0 ? s * 2 : s * 0.6;
      const a = (Math.PI / 4) * i;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/* Animation loop: updates particles */
function animate() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vy += p.gravity;
    p.spin += 0.05;
    p.life -= p.decay;
    if (p.life <= 0 || p.y > canvas.height + 40) particles.splice(i, 1);
    else drawParticle(p);
  }
  requestAnimationFrame(animate);
}
animate();

/* 3. Small helpers -------------------------------------- */
/** Make a score number pop. */
function bump(el) {
  el.classList.remove("bump");
  void el.offsetWidth;            // restart the animation
  el.classList.add("bump");
}

/** Shake the whole game card (used when you lose a round). */
function shakeScreen() {
  const card = document.querySelector(".game");
  card.classList.remove("shake-screen");
  void card.offsetWidth;
  card.classList.add("shake-screen");
}

// Hide the "Back to CV" link when the game is shown inside the CV cabin
if (self !== top) document.querySelector(".back")?.remove();
