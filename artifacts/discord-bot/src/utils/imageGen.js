import { createCanvas, GlobalFonts, loadImage } from '@napi-rs/canvas';
import GIFEncoder from 'gif-encoder-2';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const fontPath   = path.join(__dirname, '../../assets/NotoArabic.ttf');

try { GlobalFonts.registerFromPath(fontPath, 'Arabic'); }
catch (e) { console.error('Font registration failed:', e.message); }

// ── Vibrant color palette for wheel segments ─────────────────────────────────
const PALETTE = [
  { bg: '#E74C3C', rim: '#FF6B6B', txt: '#FFFFFF' },
  { bg: '#2ECC71', rim: '#58D68D', txt: '#000000' },
  { bg: '#3498DB', rim: '#5DADE2', txt: '#FFFFFF' },
  { bg: '#F39C12', rim: '#F5B041', txt: '#000000' },
  { bg: '#9B59B6', rim: '#BB8FCE', txt: '#FFFFFF' },
  { bg: '#1ABC9C', rim: '#48C9B0', txt: '#000000' },
  { bg: '#E91E63', rim: '#F06292', txt: '#FFFFFF' },
  { bg: '#FF5722', rim: '#FF8A65', txt: '#FFFFFF' },
  { bg: '#00BCD4', rim: '#4DD0E1', txt: '#000000' },
  { bg: '#8BC34A', rim: '#AED581', txt: '#000000' },
  { bg: '#673AB7', rim: '#9575CD', txt: '#FFFFFF' },
  { bg: '#FF9800', rim: '#FFB74D', txt: '#000000' },
  { bg: '#F44336', rim: '#EF9A9A', txt: '#FFFFFF' },
  { bg: '#009688', rim: '#4DB6AC', txt: '#FFFFFF' },
  { bg: '#795548', rim: '#A1887F', txt: '#FFFFFF' },
  { bg: '#607D8B', rim: '#90A4AE', txt: '#FFFFFF' },
  { bg: '#C0392B', rim: '#E74C3C', txt: '#FFFFFF' },
  { bg: '#27AE60', rim: '#2ECC71', txt: '#FFFFFF' },
  { bg: '#2980B9', rim: '#3498DB', txt: '#FFFFFF' },
  { bg: '#D35400', rim: '#E67E22', txt: '#FFFFFF' },
];

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

// ── SPINNING WHEEL GIF (fully programmatic, beautiful) ────────────────────────
export async function generateSpinningWheelGif(players, winnerIdx) {
  const W = 720, H = 620;
  const cx = 300, cy = H / 2;
  const R = 260; // wheel radius

  const n = players.length;
  const sliceAngle = (2 * Math.PI) / n;

  // Arrow is on the right → winner centre at angle 0 in world space
  // In the wheel's rotated frame, winner is at: finalRot + winnerIdx*slice + slice/2 - π/2 = 0
  const winnerOffset  = winnerIdx * sliceAngle + sliceAngle / 2;
  const finalRotAngle = Math.PI / 2 - winnerOffset;
  const totalRotation = 8 * 2 * Math.PI; // 8 full spins

  const FRAMES = 48;
  const frameDelays = [];
  const frameAngles = [];
  for (let f = 0; f < FRAMES; f++) {
    const t    = f / (FRAMES - 1);
    const ease = 1 - Math.pow(1 - t, 3.2);
    frameAngles.push(finalRotAngle - totalRotation + ease * totalRotation);
    frameDelays.push(Math.round(10 + Math.pow(t, 1.6) * 130));
  }
  const totalDurationMs = frameDelays.reduce((a, b) => a + b, 0);

  const encoder = new GIFEncoder(W, H, 'neuquant', true);
  encoder.start();
  encoder.setRepeat(0);
  encoder.setQuality(6);

  const canvas = createCanvas(W, H);
  const ctx    = canvas.getContext('2d');

  function drawWheel(angle, isFinished) {
    ctx.clearRect(0, 0, W, H);

    // ── Background ──
    const bg = ctx.createRadialGradient(cx, cy, 20, cx, cy, 400);
    bg.addColorStop(0, '#1A0A2E');
    bg.addColorStop(0.5, '#0D0618');
    bg.addColorStop(1, '#050010');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // ── Outer glow ring ──
    const glowR = ctx.createRadialGradient(cx, cy, R - 10, cx, cy, R + 30);
    glowR.addColorStop(0, 'rgba(180,100,255,0.25)');
    glowR.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glowR;
    ctx.beginPath();
    ctx.arc(cx, cy, R + 30, 0, 2 * Math.PI);
    ctx.fill();

    // ── Rotating wheel ──
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);

    // Draw each segment
    for (let i = 0; i < n; i++) {
      const startA = i * sliceAngle - Math.PI / 2;
      const endA   = startA + sliceAngle;
      const col    = PALETTE[i % PALETTE.length];
      const isWinner = isFinished && i === winnerIdx;

      // Segment fill with gradient
      const gradAngle = startA + sliceAngle / 2;
      const gx1 = Math.cos(gradAngle) * R * 0.2;
      const gy1 = Math.sin(gradAngle) * R * 0.2;
      const gx2 = Math.cos(gradAngle) * R;
      const gy2 = Math.sin(gradAngle) * R;
      const segGrad = ctx.createLinearGradient(gx1, gy1, gx2, gy2);
      segGrad.addColorStop(0, isWinner ? lighten(col.bg, 60) : lighten(col.bg, 30));
      segGrad.addColorStop(1, col.bg);

      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, R, startA, endA);
      ctx.closePath();
      ctx.fillStyle = isWinner ? lighten(col.bg, 40) : col.bg;
      ctx.fill();

      // Segment border
      ctx.strokeStyle = 'rgba(255,255,255,0.90)';
      ctx.lineWidth = isWinner ? 3 : 1.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, R, startA, endA);
      ctx.closePath();
      ctx.stroke();

      // Winner glow
      if (isWinner) {
        ctx.save();
        ctx.shadowColor = '#FFD700';
        ctx.shadowBlur = 35;
        ctx.strokeStyle = '#FFD700';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, R - 2, startA, endA);
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
      }

      // Player name
      const na     = i * sliceAngle - Math.PI / 2 + sliceAngle / 2;
      const dist   = n === 2 ? R * 0.52 : n <= 4 ? R * 0.58 : R * (n > 10 ? 0.65 : 0.60);
      const lx     = Math.cos(na) * dist;
      const ly     = Math.sin(na) * dist;

      // Font size
      const fs = n === 2 ? 22 : n <= 4 ? 18 : n <= 6 ? 15 : n <= 10 ? 12 : n <= 14 ? 10 : 9;
      const maxLen = n === 2 ? 14 : n <= 4 ? 12 : n <= 6 ? 10 : n <= 10 ? 8 : 6;
      const rawName = players[i];
      const nameStr = rawName.length > maxLen ? rawName.slice(0, maxLen) + '..' : rawName;

      ctx.save();
      ctx.translate(lx, ly);

      // Flip text so it's readable on left half
      const normNa = ((na % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
      const flip = normNa > Math.PI / 2 && normNa < 3 * Math.PI / 2;
      ctx.rotate(flip ? na - Math.PI / 2 : na + Math.PI / 2);

      ctx.direction = 'rtl';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `bold ${fs}px Arabic, sans-serif`;

      // Text shadow for readability
      ctx.shadowColor = 'rgba(0,0,0,1)';
      ctx.shadowBlur = 6;
      ctx.fillStyle = col.txt;
      ctx.fillText(nameStr, 0, 0);
      if (isWinner && i === winnerIdx) {
        ctx.shadowColor = '#FFD700';
        ctx.shadowBlur = 14;
        ctx.fillStyle = '#FFD700';
        ctx.fillText(nameStr, 0, 0);
      }
      ctx.shadowBlur = 0;
      ctx.restore();
    }

    // Center circle
    const centerGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, 28);
    centerGrad.addColorStop(0, '#F5F5F5');
    centerGrad.addColorStop(0.5, '#D0D0D0');
    centerGrad.addColorStop(1, '#999');
    ctx.beginPath();
    ctx.arc(0, 0, 28, 0, 2 * Math.PI);
    ctx.fillStyle = centerGrad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.restore(); // end wheel rotation

    // ── Arrow (right side, pointing left) ──
    drawArrow(ctx, cx, cy, R);

    // ── Winner banner ──
    if (isFinished) {
      const banY = H - 68;
      const banH = 56;
      const banX = 30, banW = W - 60;

      ctx.save();
      ctx.shadowColor = '#FFD700';
      ctx.shadowBlur = 20;
      const banGrad = ctx.createLinearGradient(banX, banY, banX + banW, banY);
      banGrad.addColorStop(0, 'rgba(80,20,10,0.96)');
      banGrad.addColorStop(0.5, 'rgba(120,60,10,0.98)');
      banGrad.addColorStop(1, 'rgba(80,20,10,0.96)');
      ctx.fillStyle = banGrad;
      ctx.beginPath();
      ctx.roundRect(banX, banY, banW, banH, 14);
      ctx.fill();
      ctx.strokeStyle = '#FFD700';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(banX, banY, banW, banH, 14);
      ctx.stroke();
      ctx.restore();

      ctx.direction = 'rtl';
      ctx.font = 'bold 24px Arabic, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#FFD700';
      ctx.shadowColor = '#FF8C00';
      ctx.shadowBlur = 15;
      ctx.fillText(`🎯 توقفت على: ${players[winnerIdx]}`, W / 2, banY + banH / 2);
      ctx.shadowBlur = 0;
    }

    // Side panel for player list
    drawSidePanel(ctx, W, H, cx, R, players, winnerIdx, isFinished);
  }

  for (let f = 0; f < FRAMES; f++) {
    drawWheel(frameAngles[f], f === FRAMES - 1);
    encoder.setDelay(frameDelays[f]);
    encoder.addFrame(ctx);
  }
  encoder.finish();
  const gifBuffer = encoder.out.getData();

  // ── Static stopped PNG ──
  const pCanvas = createCanvas(W, H);
  const pCtx = pCanvas.getContext('2d');
  // Reuse drawWheel on a fresh canvas - use closure trick
  const origCanvas = canvas;
  drawWheel(finalRotAngle, true);
  // Copy from main canvas to pCanvas
  pCtx.drawImage(canvas, 0, 0);
  const stoppedImageBuffer = pCanvas.toBuffer('image/png');

  return { gifBuffer, stoppedImageBuffer, totalDurationMs };
}

function drawArrow(ctx, cx, cy, R) {
  const tipX  = cx + R + 6;
  const backX = tipX + 50;
  const halfH = 22;
  const notch = backX - 14;

  ctx.save();
  ctx.shadowColor = '#FFD700';
  ctx.shadowBlur = 25;
  ctx.shadowOffsetX = -2;

  const ag = ctx.createLinearGradient(tipX, cy, backX, cy);
  ag.addColorStop(0, '#FFFFFF');
  ag.addColorStop(0.4, '#FFD700');
  ag.addColorStop(1, '#FF8C00');

  ctx.beginPath();
  ctx.moveTo(tipX, cy);
  ctx.lineTo(backX, cy - halfH);
  ctx.lineTo(notch, cy);
  ctx.lineTo(backX, cy + halfH);
  ctx.closePath();
  ctx.fillStyle = ag;
  ctx.fill();

  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

function drawSidePanel(ctx, W, H, cx, R, players, winnerIdx, isFinished) {
  const panelX = cx + R + 65;
  const panelW = W - panelX - 12;
  if (panelW < 60) return;

  const panelH = H - 100;
  const panelY = 40;

  // Panel background
  ctx.save();
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = '#0D0520';
  ctx.beginPath();
  ctx.roundRect(panelX, panelY, panelW, panelH, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(180,100,255,0.4)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Title
  ctx.direction = 'rtl';
  ctx.font = `bold 13px Arabic, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#BB8FCE';
  ctx.fillText('اللاعبون', panelX + panelW / 2, panelY + 10);

  // Divider
  ctx.strokeStyle = 'rgba(180,100,255,0.3)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(panelX + 8, panelY + 28);
  ctx.lineTo(panelX + panelW - 8, panelY + 28);
  ctx.stroke();

  const itemH = Math.min(22, (panelH - 40) / players.length);
  const fontSize = Math.min(12, itemH - 4);

  for (let i = 0; i < players.length; i++) {
    const iy = panelY + 36 + i * itemH;
    const isWinner = isFinished && i === winnerIdx;
    const col = PALETTE[i % PALETTE.length];

    // Color dot
    ctx.beginPath();
    ctx.arc(panelX + 10, iy + itemH / 2 - 1, 5, 0, 2 * Math.PI);
    ctx.fillStyle = col.bg;
    ctx.fill();

    // Name
    const maxLen = Math.floor(panelW / fontSize);
    const rawName = players[i];
    const nameStr = rawName.length > maxLen ? rawName.slice(0, maxLen - 2) + '..' : rawName;
    ctx.font = `${isWinner ? 'bold' : ''} ${fontSize}px Arabic, sans-serif`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = isWinner ? '#FFD700' : 'rgba(220,200,255,0.85)';
    if (isWinner) { ctx.shadowColor = '#FFD700'; ctx.shadowBlur = 8; }
    ctx.fillText(nameStr, panelX + panelW - 8, iy + itemH / 2);
    ctx.shadowBlur = 0;
  }
  ctx.restore();
}

function lighten(hex, amount) {
  const num = parseInt(hex.slice(1), 16);
  const r = Math.min(255, (num >> 16) + amount);
  const g = Math.min(255, ((num >> 8) & 0xFF) + amount);
  const b = Math.min(255, (num & 0xFF) + amount);
  return `rgb(${r},${g},${b})`;
}

// ── WORD IMAGE for -اسرع ──────────────────────────────────────────────────────
export async function generateWordImage(word, subtitle = 'اسرع من يكتب') {
  const W = 900, H = 520;
  const canvas = createCanvas(W, H);
  const ctx    = canvas.getContext('2d');

  // ── Background ──
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#0A0020');
  bg.addColorStop(0.5, '#120035');
  bg.addColorStop(1, '#0A0020');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Animated stars / particles
  const rng = mulberry32(word.charCodeAt(0) * 1337);
  for (let i = 0; i < 80; i++) {
    const sx = rng() * W;
    const sy = rng() * H;
    const sr = rng() * 1.8 + 0.3;
    const alpha = rng() * 0.6 + 0.1;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, 2 * Math.PI);
    ctx.fillStyle = `rgba(200,170,255,${alpha})`;
    ctx.fill();
  }

  // Central glow
  const glow = ctx.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, 280);
  glow.addColorStop(0, 'rgba(130,60,255,0.40)');
  glow.addColorStop(0.5, 'rgba(80,30,180,0.15)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // ── Subtitle pill ──
  drawPill(ctx, W / 2, H * 0.18, subtitle, 18, 'rgba(180,100,255,0.20)', '#9B59B6', '#D7BDE2', 380, 46);

  // ── Word area (main pill) ──
  const wordY = H * 0.50;
  const wordFs = word.length > 18 ? 36 : word.length > 12 ? 46 : word.length > 7 ? 58 : 70;

  // Neon word glow layers
  const glowColors = ['#9B59B6', '#BDC3E8', '#FFFFFF'];
  const glowBlurs  = [30, 14, 0];
  for (let g = 0; g < glowColors.length; g++) {
    ctx.save();
    ctx.direction = 'rtl';
    ctx.font = `bold ${wordFs}px Arabic, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = glowColors[g];
    ctx.shadowBlur = glowBlurs[g];
    ctx.fillStyle = g < 2 ? glowColors[g] + '44' : '#FFFFFF';
    ctx.fillText(word, W / 2, wordY);
    ctx.restore();
  }

  // Underline glow
  const textMeasure = wordFs * word.length * 0.55;
  const lineW = Math.min(textMeasure + 60, W - 100);
  const lineY = wordY + wordFs / 2 + 14;
  const lineGrad = ctx.createLinearGradient(W / 2 - lineW / 2, 0, W / 2 + lineW / 2, 0);
  lineGrad.addColorStop(0, 'rgba(155,89,182,0)');
  lineGrad.addColorStop(0.5, 'rgba(155,89,182,0.9)');
  lineGrad.addColorStop(1, 'rgba(155,89,182,0)');
  ctx.beginPath();
  ctx.moveTo(W / 2 - lineW / 2, lineY);
  ctx.lineTo(W / 2 + lineW / 2, lineY);
  ctx.strokeStyle = lineGrad;
  ctx.lineWidth = 2;
  ctx.shadowColor = '#9B59B6';
  ctx.shadowBlur = 10;
  ctx.stroke();
  ctx.shadowBlur = 0;

  // ── Timer pill ──
  drawPill(ctx, W / 2, H * 0.84, '⏱ لديك 15 ثانية', 16, 'rgba(80,30,150,0.25)', '#6C3483', '#A9CCE3', 280, 42);

  return canvas.toBuffer('image/png');
}

function drawPill(ctx, x, y, text, fontSize, fillColor, borderColor, textColor, width, height) {
  const px = x - width / 2, py = y - height / 2;
  ctx.save();
  ctx.shadowColor = borderColor;
  ctx.shadowBlur = 16;
  ctx.fillStyle = fillColor;
  ctx.beginPath();
  ctx.roundRect(px, py, width, height, height / 2);
  ctx.fill();
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.restore();
  ctx.direction = 'rtl';
  ctx.font = `bold ${fontSize}px Arabic, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = textColor;
  ctx.shadowColor = borderColor;
  ctx.shadowBlur = 10;
  ctx.fillText(text, x, y);
  ctx.shadowBlur = 0;
}

function mulberry32(seed) {
  return function() {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

// ── FLAG CHALLENGE IMAGE ──────────────────────────────────────────────────────
export async function fetchFlagBuffer(countryCode) {
  const url = `https://flagcdn.com/w320/${countryCode.toLowerCase()}.png`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Flag not found');
  return Buffer.from(await res.arrayBuffer());
}

export async function generateFlagChallengeImage(countryCode) {
  const W = 760, H = 420;
  const canvas = createCanvas(W, H);
  const ctx    = canvas.getContext('2d');

  // ── Background ──
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#0B1426');
  bg.addColorStop(0.5, '#0F1D35');
  bg.addColorStop(1, '#0B1426');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(0, 0, W, H, 20);
  ctx.fill();

  // Grid lines subtle
  ctx.strokeStyle = 'rgba(255,255,255,0.03)';
  ctx.lineWidth = 1;
  for (let gx = 0; gx < W; gx += 40) {
    ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke();
  }
  for (let gy = 0; gy < H; gy += 40) {
    ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke();
  }

  // ── Title bar ──
  const titleGrad = ctx.createLinearGradient(0, 0, W, 0);
  titleGrad.addColorStop(0, 'rgba(0,100,200,0.0)');
  titleGrad.addColorStop(0.5, 'rgba(0,150,255,0.25)');
  titleGrad.addColorStop(1, 'rgba(0,100,200,0.0)');
  ctx.fillStyle = titleGrad;
  ctx.fillRect(0, 0, W, 60);

  ctx.direction = 'rtl';
  ctx.font = 'bold 28px Arabic, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFFFFF';
  ctx.shadowColor = '#0080FF';
  ctx.shadowBlur = 20;
  ctx.fillText('🌍  ما اسم هذا العلم؟', W / 2, 32);
  ctx.shadowBlur = 0;

  // Divider
  const divGrad = ctx.createLinearGradient(0, 0, W, 0);
  divGrad.addColorStop(0, 'rgba(0,150,255,0)');
  divGrad.addColorStop(0.5, 'rgba(0,150,255,0.7)');
  divGrad.addColorStop(1, 'rgba(0,150,255,0)');
  ctx.strokeStyle = divGrad;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(60, 62); ctx.lineTo(W - 60, 62);
  ctx.stroke();

  // ── Flag area ──
  try {
    const flagBuf = await fetchFlagBuffer(countryCode);
    const flagImg = await loadImage(flagBuf);
    const maxW = 440, maxH = 260;
    const scale = Math.min(maxW / flagImg.width, maxH / flagImg.height);
    const fw = Math.round(flagImg.width * scale);
    const fh = Math.round(flagImg.height * scale);
    const fx = (W - fw) / 2;
    const fy = 72 + (maxH - fh) / 2;

    // Shadow behind flag
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.8)';
    ctx.shadowBlur = 30;
    ctx.shadowOffsetY = 10;
    ctx.fillStyle = 'rgba(0,0,0,0.01)';
    ctx.fillRect(fx, fy, fw, fh);
    ctx.restore();

    // Flag with rounded corners clip
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(fx, fy, fw, fh, 8);
    ctx.clip();
    ctx.drawImage(flagImg, fx, fy, fw, fh);
    ctx.restore();

    // Flag border
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.30)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(fx, fy, fw, fh, 8);
    ctx.stroke();
    ctx.restore();

  } catch {
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(160, 75, 440, 260);
    ctx.font = '70px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🌍', W / 2, 205);
  }

  // ── Bottom bar ──
  ctx.fillStyle = 'rgba(0,150,255,0.10)';
  ctx.fillRect(0, H - 50, W, 50);

  ctx.direction = 'rtl';
  ctx.font = 'bold 18px Arabic, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(150,200,255,0.80)';
  ctx.fillText('⚡ أسرع شخص يكتب اسم الدولة يفوز! | لديك 20 ثانية', W / 2, H - 26);

  return canvas.toBuffer('image/png');
}
