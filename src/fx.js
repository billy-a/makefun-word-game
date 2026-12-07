// Weld sparks, floating score text and screen shake. Sparks come from a fixed pool, so a burst
// never allocates, and clear() empties everything at once on restart.
const MAX_SPARKS = 220;
const MAX_POPUPS = 6;

export function createEffects() {
  const sparks = Array.from({ length: MAX_SPARKS }, () => ({ alive: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, hot: 0 }));
  const popups = [];
  let shakeTime = 0;
  let shakePower = 0;
  let flash = 0;
  let flashColor = '#ffffff';

  /** A burst of `count` sparks at (x, y); `heat` 0 to 1 makes them faster and whiter. */
  function burst(x, y, count, heat, random = Math.random) {
    let made = 0;
    for (const s of sparks) {
      if (made >= count) break;
      if (s.alive) continue;
      const angle = -Math.PI / 2 + (random() - 0.5) * Math.PI * 1.6;
      const speed = 160 + random() * 340 * (0.6 + heat);
      s.alive = true;
      s.x = x + (random() - 0.5) * 20;
      s.y = y;
      s.vx = Math.cos(angle) * speed;
      s.vy = Math.sin(angle) * speed;
      s.max = 0.35 + random() * 0.5;
      s.life = s.max;
      s.hot = heat;
      made += 1;
    }
  }

  function popup(text, x, y, color, size = 30) {
    if (popups.length >= MAX_POPUPS) popups.shift();
    popups.push({ text, x, y, color, size, age: 0, life: 1.3 });
  }

  function shake(power, time = 0.25) {
    shakePower = Math.max(shakePower, power);
    shakeTime = Math.max(shakeTime, time);
  }

  function flashScreen(color, amount = 0.35) {
    flash = amount;
    flashColor = color;
  }

  function update(dt) {
    for (const s of sparks) {
      if (!s.alive) continue;
      s.life -= dt;
      if (s.life <= 0) {
        s.alive = false;
        continue;
      }
      s.vy += 900 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
    }
    for (let i = popups.length - 1; i >= 0; i -= 1) {
      popups[i].age += dt;
      if (popups[i].age >= popups[i].life) popups.splice(i, 1);
    }
    shakeTime = Math.max(0, shakeTime - dt);
    if (shakeTime === 0) shakePower = 0;
    flash = Math.max(0, flash - dt * 1.6);
  }

  /** The current shake offset to translate the board by. */
  function offset(random = Math.random) {
    if (shakeTime === 0) return { x: 0, y: 0 };
    return { x: (random() - 0.5) * 2 * shakePower, y: (random() - 0.5) * 2 * shakePower };
  }

  function draw(ctx) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const s of sparks) {
      if (!s.alive) continue;
      const t = s.life / s.max;
      ctx.strokeStyle = t > 0.6 && s.hot > 0.5 ? '#fff6d8' : t > 0.3 ? '#ffb340' : '#ff5a10';
      ctx.globalAlpha = Math.min(1, t * 1.5);
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x - s.vx * 0.03, s.y - s.vy * 0.03);
      ctx.stroke();
    }
    ctx.restore();
    ctx.save();
    for (const p of popups) {
      const t = p.age / p.life;
      ctx.globalAlpha = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3;
      ctx.font = `900 ${p.size}px "Arial Black", "Segoe UI Black", Impact, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#15171c';
      const y = p.y - 60 * Math.sqrt(t);
      ctx.strokeText(p.text, p.x, y);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, y);
    }
    ctx.restore();
    if (flash > 0) {
      ctx.save();
      ctx.globalAlpha = flash;
      ctx.fillStyle = flashColor;
      ctx.fillRect(0, 0, 1280, 720);
      ctx.restore();
    }
  }

  function clear() {
    for (const s of sparks) s.alive = false;
    popups.length = 0;
    shakeTime = 0;
    shakePower = 0;
    flash = 0;
  }

  return { burst, popup, shake, flashScreen, update, offset, draw, clear };
}
