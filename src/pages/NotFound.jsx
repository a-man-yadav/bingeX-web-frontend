import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Home, RotateCcw, Trophy } from 'lucide-react';
import { useAuth } from '../context/useAuth';

const LOGICAL_W = 640;
const LOGICAL_H = 420;
const PADDLE_W = 96;
const PADDLE_H = 10;
const PADDLE_Y = LOGICAL_H - 28;
const BALL_R = 4;
const BASE_SPEED = 4.4;
const BEST_SCORE_KEY = 'bingex-404-best';

// Pixel-art sad face (13 cols x 10 rows)
const FACE_GRID = [
  '....#####....',
  '..##.....##..',
  '.#.........#.',
  '#..#.#.#.#..#',
  '#...#...#...#',
  '#..#.#.#.#..#',
  '#...........#',
  '.#...###...#.',
  '..#.#...#.#..',
  '....#####....',
];

// Pixel-art "404" (25 cols x 9 rows)
const NUM_404_GRID = [
  '....###...#####......###.',
  '...####..#######....####.',
  '..##.##.##.....##..##.##.',
  '.##..##.##.....##.##..##.',
  '#######.##.....##.#######',
  '#######.##.....##.#######',
  '.....##.##.....##......##',
  '.....##..#######.......##',
  '.....##...#####........##',
];

const addSubdividedBricks = (bricks, grid, { startX, startY, sub, cell, gap, getStyle }) => {
  const step = cell + gap;
  grid.forEach((row, r) => {
    for (let c = 0; c < row.length; c += 1) {
      if (row[c] !== '#') continue;
      const { color, points } = getStyle(r, c);
      for (let sr = 0; sr < sub; sr += 1) {
        for (let sc = 0; sc < sub; sc += 1) {
          bricks.push({
            x: startX + (c * sub + sc) * step,
            y: startY + (r * sub + sr) * step,
            w: cell,
            h: cell,
            color,
            alive: true,
            points,
          });
        }
      }
    }
  });
};

const createBricks = () => {
  const bricks = [];

  // Fine pixel sad face (26 x 20 mini tiles)
  const faceSub = 2;
  const faceCell = 3.5;
  const faceGap = 1;
  const faceTotalW = FACE_GRID[0].length * faceSub * (faceCell + faceGap) - faceGap;
  addSubdividedBricks(bricks, FACE_GRID, {
    startX: (LOGICAL_W - faceTotalW) / 2,
    startY: 22,
    sub: faceSub,
    cell: faceCell,
    gap: faceGap,
    getStyle: () => ({ color: '#F5C518', points: 2 }),
  });

  // Fine pixel "404" (75 x 27 mini tiles)
  const numSub = 3;
  const numCell = 4.5;
  const numGap = 1.2;
  const numTotalW = NUM_404_GRID[0].length * numSub * (numCell + numGap) - numGap;
  addSubdividedBricks(bricks, NUM_404_GRID, {
    startX: (LOGICAL_W - numTotalW) / 2,
    startY: 130,
    sub: numSub,
    cell: numCell,
    gap: numGap,
    getStyle: (_r, c) => ({
      color: c >= 8 && c <= 16 ? '#B8AAFF' : '#9D8CFF',
      points: 1,
    }),
  });

  return bricks;
};

const readBestScore = () => {
  try {
    return Number(localStorage.getItem(BEST_SCORE_KEY)) || 0;
  } catch {
    return 0;
  }
};

const saveBestScore = (val) => {
  try {
    localStorage.setItem(BEST_SCORE_KEY, String(val));
  } catch {
    // ignore storage errors
  }
};

const createInitialGameState = () => {
  const bricks = createBricks();
  return {
    paddleX: (LOGICAL_W - PADDLE_W) / 2,
    ballX: LOGICAL_W / 2,
    ballY: PADDLE_Y - BALL_R - 2,
    vx: 0,
    vy: 0,
    trail: [],
    particles: [],
    popups: [],
    bricks,
    score: 0,
    combo: 0,
    lives: 3,
    status: 'paused',
    launched: false,
  };
};

const NotFound = ({ subtitle, resetLabel, onReset }) => {
  const { user } = useAuth();
  const displayName = user?.username || 'traveler';

  const canvasRef = useRef(null);
  const keysRef = useRef({ left: false, right: false });
  const gameRef = useRef(null);

  const [hud, setHud] = useState(() => ({
    score: 0,
    best: readBestScore(),
    lives: 3,
    status: 'paused', // 'playing' | 'paused' | 'won' | 'lost'
  }));

  const resetGame = useCallback(() => {
    gameRef.current = createInitialGameState();
    setHud((prev) => ({
      score: 0,
      best: prev.best,
      lives: 3,
      status: 'paused',
    }));
  }, []);

  const launchAfterMiss = useCallback(() => {
    const g = gameRef.current;
    if (!g || g.status !== 'paused') return;
    const angle = -Math.PI / 2 + (Math.random() * 0.45 - 0.225);
    g.vx = Math.cos(angle) * BASE_SPEED;
    g.vy = Math.sin(angle) * BASE_SPEED;
    g.status = 'playing';
    g.launched = true;
    setHud((prev) => ({ ...prev, status: 'playing' }));
  }, []);

  useEffect(() => {
    if (!gameRef.current) {
      gameRef.current = createInitialGameState();
    }
  }, []);

  // Keyboard controls (ArrowLeft/ArrowRight, A/D, Space to relaunch)
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        keysRef.current.left = true;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        keysRef.current.right = true;
      } else if (e.key === ' ') {
        const g = gameRef.current;
        if (g?.status === 'paused') {
          e.preventDefault();
          launchAfterMiss();
        } else if (g?.status === 'won' || g?.status === 'lost') {
          e.preventDefault();
          resetGame();
        }
      }
    };

    const onKeyUp = (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        keysRef.current.left = false;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        keysRef.current.right = false;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [launchAfterMiss, resetGame]);

  // Main 60fps canvas animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = LOGICAL_W * dpr;
    canvas.height = LOGICAL_H * dpr;

    let rafId = 0;
    let lastTs = performance.now();

    const step = (now) => {
      const dt = Math.min(2.2, (now - lastTs) / 16.667);
      lastTs = now;
      const g = gameRef.current;
      if (!g) {
        rafId = window.requestAnimationFrame(step);
        return;
      }

      // Keyboard paddle movement
      const keySpeed = 8 * dt;
      if (keysRef.current.left) g.paddleX -= keySpeed;
      if (keysRef.current.right) g.paddleX += keySpeed;
      g.paddleX = Math.max(8, Math.min(LOGICAL_W - PADDLE_W - 8, g.paddleX));

      if (g.status === 'paused') {
        g.ballX = g.paddleX + PADDLE_W / 2;
        g.ballY = PADDLE_Y - BALL_R - 2;
      }

      if (g.status === 'playing') {
        g.trail.push({ x: g.ballX, y: g.ballY });
        if (g.trail.length > 9) g.trail.shift();

        g.ballX += g.vx * dt;
        g.ballY += g.vy * dt;

        // Side walls
        if (g.ballX - BALL_R <= 0) {
          g.ballX = BALL_R;
          g.vx = Math.abs(g.vx);
        } else if (g.ballX + BALL_R >= LOGICAL_W) {
          g.ballX = LOGICAL_W - BALL_R;
          g.vx = -Math.abs(g.vx);
        }

        // Top wall
        if (g.ballY - BALL_R <= 0) {
          g.ballY = BALL_R;
          g.vy = Math.abs(g.vy);
        }

        // Paddle collision
        if (
          g.vy > 0 &&
          g.ballY + BALL_R >= PADDLE_Y &&
          g.ballY - BALL_R <= PADDLE_Y + PADDLE_H &&
          g.ballX + BALL_R >= g.paddleX &&
          g.ballX - BALL_R <= g.paddleX + PADDLE_W
        ) {
          const hitOffset = (g.ballX - (g.paddleX + PADDLE_W / 2)) / (PADDLE_W / 2);
          const clamped = Math.max(-0.92, Math.min(0.92, hitOffset));
          const bounceAngle = clamped * (Math.PI / 3);
          const speed = Math.min(6.8, Math.hypot(g.vx, g.vy) * 1.012);
          g.vx = Math.sin(bounceAngle) * speed;
          g.vy = -Math.cos(bounceAngle) * speed;
          g.ballY = PADDLE_Y - BALL_R - 1;
          g.combo = 0;
        }

        // Brick collisions
        let hitBrick = null;
        for (const b of g.bricks) {
          if (!b.alive) continue;
          const closestX = Math.max(b.x, Math.min(g.ballX, b.x + b.w));
          const closestY = Math.max(b.y, Math.min(g.ballY, b.y + b.h));
          const dx = g.ballX - closestX;
          const dy = g.ballY - closestY;
          if (dx * dx + dy * dy <= BALL_R * BALL_R) {
            hitBrick = b;
            const overlapLeft = g.ballX + BALL_R - b.x;
            const overlapRight = b.x + b.w - (g.ballX - BALL_R);
            const overlapTop = g.ballY + BALL_R - b.y;
            const overlapBottom = b.y + b.h - (g.ballY - BALL_R);
            const minX = Math.min(overlapLeft, overlapRight);
            const minY = Math.min(overlapTop, overlapBottom);
            if (minX < minY) g.vx = -g.vx;
            else g.vy = -g.vy;
            break;
          }
        }

        if (hitBrick) {
          hitBrick.alive = false;
          g.combo += 1;
          const earned = hitBrick.points + Math.min(4, g.combo - 1);
          g.score += earned;

          // Spawn shatter particles
          for (let i = 0; i < 6; i += 1) {
            const pAngle = Math.random() * Math.PI * 2;
            const pSpeed = 1 + Math.random() * 2.5;
            g.particles.push({
              x: hitBrick.x + hitBrick.w / 2,
              y: hitBrick.y + hitBrick.h / 2,
              vx: Math.cos(pAngle) * pSpeed,
              vy: Math.sin(pAngle) * pSpeed,
              life: 1,
              color: hitBrick.color,
              size: 2.5 + Math.random() * 2,
            });
          }

          g.popups.push({
            x: hitBrick.x + hitBrick.w / 2,
            y: hitBrick.y,
            text: `+${earned}`,
            life: 1,
          });

          const remaining = g.bricks.reduce((acc, b) => acc + (b.alive ? 1 : 0), 0);
          const nextBest = Math.max(readBestScore(), g.score);
          if (nextBest > readBestScore()) saveBestScore(nextBest);

          if (remaining === 0) {
            g.status = 'won';
          }

          setHud({
            score: g.score,
            best: nextBest,
            lives: g.lives,
            status: g.status,
            bricksLeft: remaining,
          });
        }

        // Bottom miss
        if (g.ballY - BALL_R > LOGICAL_H) {
          g.lives -= 1;
          g.trail = [];
          g.combo = 0;
          if (g.lives <= 0) {
            g.status = 'lost';
          } else {
            g.status = 'paused';
            g.ballX = g.paddleX + PADDLE_W / 2;
            g.ballY = PADDLE_Y - BALL_R - 2;
          }
          setHud((prev) => ({
            ...prev,
            lives: Math.max(0, g.lives),
            status: g.status,
          }));
        }
      }

      // Update particles & floating popups
      for (let i = g.particles.length - 1; i >= 0; i -= 1) {
        const p = g.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= 0.035 * dt;
        if (p.life <= 0) g.particles.splice(i, 1);
      }

      for (let i = g.popups.length - 1; i >= 0; i -= 1) {
        const pop = g.popups[i];
        pop.y -= 0.8 * dt;
        pop.life -= 0.025 * dt;
        if (pop.life <= 0) g.popups.splice(i, 1);
      }

      // Draw stage
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Subtle arcade background glow
      const bgGrad = ctx.createRadialGradient(
        LOGICAL_W / 2,
        LOGICAL_H * 0.35,
        20,
        LOGICAL_W / 2,
        LOGICAL_H * 0.45,
        LOGICAL_W * 0.65
      );
      bgGrad.addColorStop(0, 'rgba(157, 140, 255, 0.12)');
      bgGrad.addColorStop(1, 'rgba(14, 14, 19, 0.96)');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Helper text inside stage
      ctx.fillStyle = 'rgba(230, 228, 241, 0.48)';
      ctx.font = '600 11px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(
        g.status === 'paused'
          ? '( CLICK OR PRESS SPACE TO LAUNCH )'
          : '( MIGHT AS WELL PLAY )',
        LOGICAL_W / 2,
        305
      );

      // Draw bricks (crisp mini pixel tiles)
      for (const b of g.bricks) {
        if (!b.alive) continue;
        ctx.fillStyle = b.color;
        ctx.fillRect(b.x, b.y, b.w, b.h);
      }

      // Draw particles
      for (const p of g.particles) {
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }
      ctx.globalAlpha = 1;

      // Draw score popups
      ctx.font = '700 11px ui-monospace, SFMono-Regular, Menlo, monospace';
      for (const pop of g.popups) {
        ctx.globalAlpha = Math.max(0, pop.life);
        ctx.fillStyle = '#E7DFFF';
        ctx.fillText(pop.text, pop.x, pop.y);
      }
      ctx.globalAlpha = 1;

      // Draw ball trail
      for (let i = 0; i < g.trail.length; i += 1) {
        const pt = g.trail[i];
        const ratio = (i + 1) / g.trail.length;
        ctx.globalAlpha = ratio * 0.3;
        ctx.fillStyle = '#9D8CFF';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, BALL_R * ratio * 0.85, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Draw ball
      if (g.status !== 'lost') {
        ctx.shadowColor = '#9D8CFF';
        ctx.shadowBlur = 12;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(g.ballX, g.ballY, BALL_R, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      // Draw paddle
      ctx.shadowColor = 'rgba(157, 140, 255, 0.55)';
      ctx.shadowBlur = 10;
      ctx.fillStyle = '#9D8CFF';
      ctx.beginPath();
      ctx.roundRect(g.paddleX, PADDLE_Y, PADDLE_W, PADDLE_H, 6);
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.restore();
      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const handlePointerMove = (e) => {
    const canvas = canvasRef.current;
    const g = gameRef.current;
    if (!canvas || !g) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = LOGICAL_W / rect.width;
    const x = (e.clientX - rect.left) * scaleX;
    g.paddleX = Math.max(8, Math.min(LOGICAL_W - PADDLE_W - 8, x - PADDLE_W / 2));
  };

  const handleCanvasTap = () => {
    const g = gameRef.current;
    if (!g) return;
    if (g.status === 'paused') launchAfterMiss();
    else if (g.status === 'won' || g.status === 'lost') resetGame();
  };

  return (
    <main className="mx-auto flex max-w-4xl flex-col items-center justify-center px-4 sm:px-6 py-6 sm:py-8 space-y-5">
      {/* Header */}
      <div className="w-full flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-widest text-accent">
            404 · Off The Map
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-dark-on-surface">
            Hey {displayName}, you&apos;re lost!
          </h1>
          {subtitle && (
            <p className="text-xs sm:text-sm text-dark-on-surface-variant">{subtitle}</p>
          )}
        </div>

        {/* Live Game Stats */}
        <div className="glass-panel inline-flex items-center gap-4 self-start sm:self-auto rounded-2xl px-4 py-2 text-xs font-mono">
          <span className="text-dark-on-surface-variant">
            SCORE <strong className="text-dark-on-surface">{hud.score}</strong>
          </span>
          <span className="inline-flex items-center gap-1 text-dark-on-surface-variant">
            <Trophy className="h-3.5 w-3.5 text-rating" />
            <strong className="text-dark-on-surface">{hud.best}</strong>
          </span>
          <span className="inline-flex items-center gap-1" aria-label={`${hud.lives} lives left`}>
            {Array.from({ length: 3 }).map((_, i) => (
              <Heart
                key={i}
                className={`h-3.5 w-3.5 ${
                  i < hud.lives ? 'fill-rose-400 text-rose-400' : 'text-dark-outline-variant/50'
                }`}
              />
            ))}
          </span>
        </div>
      </div>

      {/* Interactive 404 Brick-Breaker Canvas */}
      <div className="glass-panel relative w-full max-w-[680px] overflow-hidden rounded-3xl p-2 sm:p-3">
        <canvas
          ref={canvasRef}
          onPointerMove={handlePointerMove}
          onPointerDown={(e) => {
            handlePointerMove(e);
            handleCanvasTap();
          }}
          className="block w-full aspect-[640/420] rounded-2xl bg-[#0E0E13] touch-none cursor-crosshair select-none"
        />

        {(hud.status === 'won' || hud.status === 'lost') && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/70 backdrop-blur-sm p-6 text-center space-y-4">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
              {hud.status === 'won' ? 'You smashed 404!' : 'Game Over'}
            </h2>
            <p className="text-sm font-mono text-white/80">
              Final Score: <span className="text-accent font-bold">{hud.score}</span> · Best:{' '}
              <span className="text-rating font-bold">{hud.best}</span>
            </p>
            <button
              type="button"
              onClick={resetGame}
              className="inline-flex items-center gap-2 rounded-full bg-accent px-6 py-2.5 text-sm font-semibold text-[#17122b] shadow-lg shadow-accent/25 transition hover:opacity-90 active:scale-95"
            >
              <RotateCcw className="h-4 w-4" />
              Play Again
            </button>
          </div>
        )}
      </div>

      {/* Navigation & Restart Actions */}
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-full bg-accent px-6 py-2.5 text-sm font-semibold text-[#17122b] shadow-md shadow-accent/20 transition hover:opacity-90 active:scale-95"
        >
          <Home className="h-4 w-4" />
          Take me to Explore
        </Link>

        {resetLabel && onReset && (
          <button
            type="button"
            onClick={onReset}
            className="glass-control inline-flex items-center justify-center rounded-full px-6 py-2.5 text-sm font-semibold text-dark-on-surface transition hover:border-accent/60"
          >
            {resetLabel}
          </button>
        )}

        <button
          type="button"
          onClick={resetGame}
          className="glass-control inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-semibold text-dark-on-surface transition hover:border-accent/60"
        >
          <RotateCcw className="h-3.5 w-3.5 text-accent" />
          Restart
        </button>
      </div>
    </main>
  );
};

export default NotFound;
