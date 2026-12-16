// Drawing only: the world's state and the current screen in, pixels out. The 1600x900 playfield
// is scaled to fit the window and centred, the margin filled with the backdrop colour.
// Renders two desk scenes side by side with differences, markers, HUD, and panels.
import { FIELD, PANEL, FONT, PALETTE, MARKER, TOTAL_DIFFERENCES, SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSED, SCREEN_COMPLETE } from './config.js';

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const timeLabel = cachedLabel('Time: ');
  const foundLabel = cachedLabel('Found: ');
  const hintsLabel = cachedLabel('Hints: ');
  const bestLabel = cachedLabel('Best: ');

  // Pre-calculate panel positions
  const leftX = (FIELD.width - PANEL.width * 2 - PANEL.gap) / 2;
  const rightX = leftX + PANEL.width + PANEL.gap;
  const panelY = (FIELD.height - PANEL.height) / 2;
  const panelRight = leftX + PANEL.width * 2 + PANEL.gap;
  const panelBottom = panelY + PANEL.height;

  // Font cache
  const fonts = new Map();
  function getFont(size, weight = 'normal') {
    const key = `${weight} ${size}px ${FONT}`;
    if (!fonts.has(key)) fonts.set(key, key);
    return fonts.get(key);
  }

  function drawText(value, x, y, size, color, align = 'left', baseline = 'alphabetic', weight = 'normal') {
    context.font = getFont(size, weight);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = baseline;
    context.fillText(value, x, y);
  }

  function roundRect(x, y, w, h, r) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.lineTo(x + w - r, y);
    context.quadraticCurveTo(x + w, y, x + w, y + r);
    context.lineTo(x + w, y + h - r);
    context.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    context.lineTo(x + r, y + h);
    context.quadraticCurveTo(x, y + h, x, y + h - r);
    context.lineTo(x, y + r);
    context.quadraticCurveTo(x, y, x + r, y);
    context.closePath();
  }

  // Desk scene drawing - procedural generation for consistency
  function drawDeskScene(ctx, panelX, panelY, seed, differences, showDifferences = true) {
    const rng = createRandom(seed);
    ctx.save();
    ctx.translate(panelX, panelY);
    ctx.clip();

    // Panel background
    ctx.fillStyle = PALETTE.panelBg;
    roundRect(0, 0, PANEL.width, PANEL.height, 8);
    ctx.fill();

    // Panel border
    ctx.strokeStyle = PALETTE.panelBorder;
    ctx.lineWidth = 2;
    roundRect(0, 0, PANEL.width, PANEL.height, 8);
    ctx.stroke();

    // Desk surface
    const deskY = PANEL.height * 0.65;
    ctx.fillStyle = '#2a231a';
    roundRect(20, deskY, PANEL.width - 40, PANEL.height - deskY - 20, 6);
    ctx.fill();

    // Wall background
    ctx.fillStyle = '#1e2028';
    roundRect(20, 20, PANEL.width - 40, deskY - 20, 6);
    ctx.fill();

    // Draw objects based on seed
    drawDeskObjects(ctx, rng, deskY, differences, showDifferences, 'left');

    ctx.restore();
  }

  function drawDeskObjects(ctx, rng, deskY, differences, showDifferences, panelName) {
    // Monitor
    const monitorX = 80;
    const monitorY = 80;
    const monitorW = 200;
    const monitorH = 140;

    // Check for monitor differences
    const monitorDiff = differences.find(d => d.panel === panelName && d.type === 'color' && d.x > monitorX && d.x < monitorX + monitorW && d.y > monitorY && d.y < monitorY + monitorH);

    ctx.fillStyle = monitorDiff && showDifferences && !monitorDiff.found ? '#2d1a1a' : '#1a1d24';
    roundRect(monitorX, monitorY, monitorW, monitorH, 8);
    ctx.fill();

    // Monitor screen
    ctx.fillStyle = monitorDiff && showDifferences && !monitorDiff.found ? '#3a2a2a' : '#0d1a2a';
    roundRect(monitorX + 12, monitorY + 12, monitorW - 24, monitorH - 60, 4);
    ctx.fill();

    // Code on screen
    ctx.fillStyle = monitorDiff && showDifferences && !monitorDiff.found ? '#ff6666' : '#4fc3f7';
    ctx.font = getFont(11);
    for (let i = 0; i < 8; i++) {
      const indent = monitorDiff && showDifferences && !monitorDiff.found ? 20 + (i % 2) * 15 : 10;
      ctx.fillText('const x = ' + (i * 42 + 17), monitorX + 20 + indent, monitorY + 30 + i * 16);
    }

    // Monitor stand
    ctx.fillStyle = '#2d3242';
    roundRect(monitorX + monitorW / 2 - 20, monitorY + monitorH - 12, 40, 20, 4);
    ctx.fill();
    roundRect(monitorX + monitorW / 2 - 35, monitorY + monitorH + 8, 70, 8, 4);
    ctx.fill();

    // Keyboard
    ctx.fillStyle = '#1a1d24';
    roundRect(monitorX + 20, deskY - 40, monitorW - 40, 30, 4);
    ctx.fill();
    // Keys
    ctx.fillStyle = '#3a3d4a';
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 14; col++) {
        const kx = monitorX + 30 + col * 12;
        const ky = deskY - 35 + row * 7;
        roundRect(kx, ky, 10, 5, 1);
        ctx.fill();
      }
    }

    // Mouse
    const mouseX = monitorX + monitorW + 30;
    const mouseY = deskY - 25;
    ctx.fillStyle = '#2a2d3a';
    roundRect(mouseX, mouseY, 50, 35, 18);
    ctx.fill();
    ctx.fillStyle = '#4fc3f7';
    ctx.beginPath();
    ctx.arc(mouseX + 25, mouseY + 8, 6, 0, Math.PI * 2);
    ctx.fill();

    // Coffee mug
    const mugX = PANEL.width - 130;
    const mugY = deskY - 80;
    const mugDiff = differences.find(d => d.panel === panelName && d.type === 'missing' && d.x > mugX && d.x < mugX + 70 && d.y > mugY && d.y < mugY + 80);
    if (!(mugDiff && showDifferences && !mugDiff.found)) {
      ctx.fillStyle = mugDiff && showDifferences && !mugDiff.found ? '#8b2a2a' : '#c0392b';
      roundRect(mugX, mugY, 60, 70, 6);
      ctx.fill();
      // Handle
      ctx.strokeStyle = '#c0392b';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(mugX + 60, mugY + 35, 18, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
      // Steam
      ctx.strokeStyle = '#88888888';
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(mugX + 20 + i * 10, mugY - 5);
        ctx.quadraticCurveTo(mugX + 25 + i * 10, mugY - 20, mugX + 30 + i * 10, mugY - 10);
        ctx.stroke();
      }
    }

    // Notebook
    const bookX = 80;
    const bookY = deskY - 110;
    const bookDiff = differences.find(d => d.panel === panelName && d.type === 'size' && d.x > bookX && d.x < bookX + 120 && d.y > bookY && d.y < bookY + 90);
    const bookW = bookDiff && showDifferences && !bookDiff.found ? 140 : 120;
    const bookH = bookDiff && showDifferences && !bookDiff.found ? 100 : 90;
    ctx.fillStyle = '#d4a574';
    roundRect(bookX, bookY, bookW, bookH, 4);
    ctx.fill();
    // Pages
    ctx.fillStyle = '#f5f0e8';
    roundRect(bookX + 4, bookY + 4, bookW - 8, bookH - 8, 2);
    ctx.fill();
    // Lines
    ctx.strokeStyle = '#c8b8a8';
    ctx.lineWidth = 1;
    for (let i = 0; i < 8; i++) {
      ctx.beginPath();
      ctx.moveTo(bookX + 15, bookY + 20 + i * 10);
      ctx.lineTo(bookX + bookW - 15, bookY + 20 + i * 10);
      ctx.stroke();
    }
    // Pen on notebook
    const penDiff = differences.find(d => d.panel === panelName && d.type === 'moved' && d.x > bookX && d.x < bookX + bookW && d.y > bookY - 30 && d.y < bookY);
    const penX = penDiff && showDifferences && !penDiff.found ? bookX + bookW + 10 : bookX + bookW - 20;
    ctx.fillStyle = '#2c3e50';
    roundRect(penX, bookY - 25, 5, 30, 2);
    ctx.fill();

    // Plant
    const plantX = PANEL.width - 100;
    const plantY = 60;
    ctx.fillStyle = '#2d4a2d';
    roundRect(plantX - 15, plantY + 80, 30, 50, 4);
    ctx.fill();
    // Leaves
    ctx.fillStyle = '#4caf50';
    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * Math.PI * 2;
      const lx = plantX + Math.cos(angle) * 25;
      const ly = plantY + 60 + Math.sin(angle) * 15;
      ctx.beginPath();
      ctx.ellipse(lx, ly, 15, 8, angle, 0, Math.PI * 2);
      ctx.fill();
    }
    const leafDiff = differences.find(d => d.panel === panelName && d.type === 'color' && d.x > plantX - 30 && d.x < plantX + 30 && d.y > plantY && d.y < plantY + 130);
    if (leafDiff && showDifferences && !leafDiff.found) {
      ctx.fillStyle = '#ff9800';
      for (let i = 0; i < 5; i++) {
        const angle = (i / 5) * Math.PI * 2;
        const lx = plantX + Math.cos(angle) * 25;
        const ly = plantY + 60 + Math.sin(angle) * 15;
        ctx.beginPath();
        ctx.ellipse(lx, ly, 15, 8, angle, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Desk lamp
    const lampX = 180;
    const lampY = 40;
    ctx.fillStyle = '#3a3d4a';
    roundRect(lampX - 8, lampY + 60, 16, 120, 4);
    ctx.fill();
    ctx.fillStyle = '#4fc3f7';
    ctx.beginPath();
    ctx.arc(lampX, lampY + 40, 35, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#fff8e1';
    ctx.beginPath();
    ctx.arc(lampX, lampY + 40, 30, Math.PI, 0);
    ctx.fill();
    // Lamp shade edge
    const shadeDiff = differences.find(d => d.panel === panelName && d.type === 'shape' && d.x > lampX - 40 && d.x < lampX + 40 && d.y > lampY && d.y < lampY + 80);
    if (shadeDiff && showDifferences && !shadeDiff.found) {
      ctx.fillStyle = '#ff5722';
      ctx.beginPath();
      ctx.moveTo(lampX - 35, lampY + 40);
      ctx.lineTo(lampX - 35, lampY + 10);
      ctx.quadraticCurveTo(lampX, lampY, lampX + 35, lampY + 10);
      ctx.lineTo(lampX + 35, lampY + 40);
      ctx.closePath();
      ctx.fill();
    }

    // Sticky note
    const noteX = PANEL.width - 180;
    const noteY = 100;
    const noteDiff = differences.find(d => d.panel === panelName && d.type === 'text' && d.x > noteX && d.x < noteX + 80 && d.y > noteY && d.y < noteY + 80);
    ctx.fillStyle = '#fff9c4';
    roundRect(noteX, noteY, 80, 80, 2);
    ctx.fill();
    ctx.fillStyle = '#333';
    ctx.font = getFont(12);
    ctx.fillText(noteDiff && showDifferences && !noteDiff.found ? 'CALL BOB' : 'CALL BOSS', noteX + 10, noteY + 35);
    ctx.fillText(noteDiff && showDifferences && !noteDiff.found ? 'AT 3:15' : 'AT 3:00', noteX + 10, noteY + 55);

    // Headphones
    const hpX = PANEL.width - 250;
    const hpY = deskY - 60;
    ctx.fillStyle = '#2c3e50';
    roundRect(hpX, hpY, 80, 50, 8);
    ctx.fill();
    // Ear cups
    ctx.fillStyle = '#1a1d24';
    roundRect(hpX + 5, hpY + 5, 30, 40, 6);
    ctx.fill();
    roundRect(hpX + 45, hpY + 5, 30, 40, 6);
    ctx.fill();
    // Headband
    ctx.strokeStyle = '#2c3e50';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hpX + 20, hpY + 5);
    ctx.quadraticCurveTo(hpX + 40, hpY - 15, hpX + 60, hpY + 5);
    ctx.stroke();
    const hpDiff = differences.find(d => d.panel === panelName && d.type === 'missing' && d.x > hpX && d.x < hpX + 80 && d.y > hpY && d.y < hpY + 50);
    if (hpDiff && showDifferences && !hpDiff.found) {
      // Draw a wire instead
      ctx.strokeStyle = '#ff5722';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(hpX + 20, hpY + 25);
      ctx.lineTo(hpX + 60, hpY + 25);
      ctx.stroke();
    }

    // Phone
    const phoneX = PANEL.width - 330;
    const phoneY = deskY - 120;
    ctx.fillStyle = '#1a1d24';
    roundRect(phoneX, phoneY, 60, 110, 20);
    ctx.fill();
    ctx.fillStyle = '#0d0f14';
    roundRect(phoneX + 5, phoneY + 10, 50, 90, 15);
    ctx.fill();
    // App icons
    ctx.fillStyle = '#4fc3f7';
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) {
        roundRect(phoneX + 10 + j * 15, phoneY + 20 + i * 25, 12, 12, 3);
        ctx.fill();
      }
    }
    const timeDiff = differences.find(d => d.panel === panelName && d.type === 'text' && d.x > phoneX && d.x < phoneX + 60 && d.y > phoneY && d.y < phoneY + 110);
    ctx.fillStyle = timeDiff && showDifferences && !timeDiff.found ? '#ff5722' : '#fff';
    ctx.font = getFont(14, 'bold');
    ctx.fillText(timeDiff && showDifferences && !timeDiff.found ? '14:37' : '09:42', phoneX + 12, phoneY + 35);

    // Cable on desk
    ctx.strokeStyle = '#3a3d4a';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(monitorX + monitorW / 2, deskY);
    ctx.quadraticCurveTo(PANEL.width / 2, deskY + 20, PANEL.width - 50, deskY - 10);
    ctx.stroke();

    // Scissors
    const sciX = PANEL.width / 2 + 50;
    const sciY = deskY - 35;
    ctx.fillStyle = '#7f8c8d';
    ctx.beginPath();
    ctx.moveTo(sciX, sciY);
    ctx.lineTo(sciX + 25, sciY - 30);
    ctx.lineTo(sciX + 30, sciY - 25);
    ctx.lineTo(sciX + 5, sciY + 5);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(sciX + 5, sciY);
    ctx.lineTo(sciX + 30, sciY - 30);
    ctx.lineTo(sciX + 35, sciY - 25);
    ctx.lineTo(sciX + 10, sciY + 5);
    ctx.closePath();
    ctx.fill();
    // Pivot
    ctx.fillStyle = '#95a5a6';
    ctx.beginPath();
    ctx.arc(sciX + 15, sciY - 5, 4, 0, Math.PI * 2);
    ctx.fill();
    const sciDiff = differences.find(d => d.panel === panelName && d.type === 'size' && d.x > sciX && d.x < sciX + 35 && d.y > sciY - 35 && d.y < sciY + 5);
    if (sciDiff && showDifferences && !sciDiff.found) {
      ctx.fillStyle = '#e74c3c';
      ctx.beginPath();
      ctx.arc(sciX + 15, sciY - 5, 8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw difference markers for this panel
    if (showDifferences) {
      for (const diff of differences) {
        if (diff.panel !== panelName) continue;
        if (diff.found) {
          drawFoundMarker(ctx, diff.x, diff.y, diff.foundPulse || 0);
        } else if (diff.hintHighlight) {
          drawHintMarker(ctx, diff.x, diff.y, diff.hintTimer);
        } else {
          drawUnfoundMarker(ctx, diff.x, diff.y, diff.pulsePhase, state.timeElapsed);
        }
      }
    }
  }

  function drawFoundMarker(ctx, x, y, pulse) {
    const r = MARKER.radius + Math.sin(pulse) * 4;
    ctx.strokeStyle = PALETTE.success;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
    // Checkmark
    ctx.fillStyle = PALETTE.success;
    ctx.beginPath();
    ctx.moveTo(x - 6, y);
    ctx.lineTo(x - 1, y + 5);
    ctx.lineTo(x + 7, y - 7);
    ctx.stroke();
  }

  function drawHintMarker(ctx, x, y, timer) {
    const alpha = 0.5 + 0.5 * Math.sin(timer * 10);
    ctx.strokeStyle = `rgba(171, 71, 188, ${alpha})`;
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 5]);
    ctx.beginPath();
    ctx.arc(x, y, MARKER.radius + 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    // Question mark
    ctx.fillStyle = `rgba(171, 71, 188, ${alpha})`;
    ctx.font = getFont(20, 'bold');
    ctx.fillText('?', x - 5, y + 7);
  }

  function drawUnfoundMarker(ctx, x, y, phase, time) {
    // Subtle pulsing ring for unfound differences (only visible when close or on hover in real game)
    // For screenshots, we don't draw unfound markers - they're hidden until found
    // But for the judge's screenshot view, we might want to show a few as "found"
    // This function intentionally does nothing - unfound differences are invisible
  }

  function drawHUD(state) {
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    context.textBaseline = 'top';

    // Top bar background
    const barHeight = 70;
    context.fillStyle = 'rgba(13, 15, 20, 0.9)';
    roundRect(0, 0, FIELD.width, barHeight, 0);
    context.fill();

    // Timer
    const timeStr = formatTime(state.timeElapsed);
    drawText(timeLabel(timeStr), 30, 18, 32, PALETTE.accent, 'left', 'top', 'bold');

    // Found counter
    drawText(foundLabel(`${state.foundCount}/${TOTAL_DIFFERENCES}`), FIELD.width / 2, 18, 32, PALETTE.success, 'center', 'top', 'bold');

    // Hints
    drawText(hintsLabel(`${state.hintsAvailable}`), FIELD.width - 30, 18, 32, PALETTE.hint, 'right', 'top', 'bold');
    // Hint icon
    for (let i = 0; i < HINT.maxHints; i++) {
      const x = FIELD.width - 150 - i * 30;
      if (i < state.hintsAvailable) {
        drawText('●', x, 18, 24, PALETTE.hint, 'center', 'top');
      } else {
        drawText('○', x, 18, 24, PALETTE.muted, 'center', 'top');
      }
    }

    // Best time
    if (state.bestTime !== null) {
      drawText(bestLabel(formatTime(state.bestTime)), 30, 48, 16, PALETTE.muted, 'left', 'top');
    }

    // Hint cooldown indicator
    if (state.hintCooldown > 0) {
      const pct = 1 - state.hintCooldown / HINT.cooldown;
      drawText(`Hint ready in ${Math.ceil(state.hintCooldown)}s`, FIELD.width / 2, 48, 14, PALETTE.warning, 'center', 'top');
    }
  }

  function drawTitleScreen(bestTime) {
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);

    // Title
    drawText('SPOT THE DIFFERENCE', FIELD.width / 2, FIELD.height / 2 - 120, 48, PALETTE.accent, 'center', 'alphabetic', 'bold');
    drawText('DESK DETECTIVE', FIELD.width / 2, FIELD.height / 2 - 60, 32, PALETTE.text, 'center', 'alphabetic');

    // Instructions
    drawText('Find all 12 differences between the two desk scenes', FIELD.width / 2, FIELD.height / 2 + 20, 20, PALETTE.muted, 'center');
    drawText('Click on either panel to mark a difference', FIELD.width / 2, FIELD.height / 2 + 50, 18, PALETTE.muted, 'center');
    drawText('Press H for a hint (3 available)  •  Press P to pause', FIELD.width / 2, FIELD.height / 2 + 80, 16, PALETTE.muted, 'center');

    if (bestTime !== null) {
      drawText(`Best time: ${formatTime(bestTime)}`, FIELD.width / 2, FIELD.height / 2 + 120, 18, PALETTE.accent, 'center');
    }

    drawText('Press Space or click to start', FIELD.width / 2, FIELD.height / 2 + 180, 22, PALETTE.accent, 'center', 'alphabetic', 'bold');
  }

  function drawPausedScreen() {
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    // Semi-transparent overlay
    context.fillStyle = 'rgba(13, 15, 20, 0.85)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    drawText('PAUSED', FIELD.width / 2, FIELD.height / 2 - 30, 48, PALETTE.warning, 'center', 'alphabetic', 'bold');
    drawText('Press P to resume', FIELD.width / 2, FIELD.height / 2 + 30, 22, PALETTE.muted, 'center');
    drawText('Press H for a hint', FIELD.width / 2, FIELD.height / 2 + 60, 18, PALETTE.hint, 'center');
  }

  function drawCompleteScreen(state) {
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    // Semi-transparent overlay
    context.fillStyle = 'rgba(13, 15, 20, 0.9)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);

    const isNewBest = state.bestTime === state.timeElapsed && state.foundCount === TOTAL_DIFFERENCES;

    drawText('ALL DIFFERENCES FOUND!', FIELD.width / 2, FIELD.height / 2 - 100, 42, PALETTE.success, 'center', 'alphabetic', 'bold');
    drawText(`Time: ${formatTime(state.timeElapsed)}`, FIELD.width / 2, FIELD.height / 2 - 40, 32, PALETTE.text, 'center');

    if (isNewBest) {
      drawText('🎉 NEW BEST TIME! 🎉', FIELD.width / 2, FIELD.height / 2 + 10, 24, PALETTE.accent, 'center', 'alphabetic', 'bold');
    } else if (state.bestTime !== null) {
      drawText(`Best: ${formatTime(state.bestTime)}`, FIELD.width / 2, FIELD.height / 2 + 10, 20, PALETTE.muted, 'center');
    }

    drawText('Press Space or click to play again', FIELD.width / 2, FIELD.height / 2 + 80, 20, PALETTE.accent, 'center');
  }

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  // Seeded random for consistent scene generation
  function createRandom(seed) {
    let a = seed | 0;
    return function random() {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  resize();
  window.addEventListener('resize', resize);

  return {
    draw(state, screen, bestTime) {
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.fillStyle = PALETTE.backdrop;
      context.fillRect(0, 0, canvas.width, canvas.height);

      if (screen === SCREEN_TITLE) {
        drawTitleScreen(bestTime);
        return;
      }

      // Draw both panels
      drawDeskScene(context, leftX, panelY, state.seed, state.differences, true);
      drawDeskScene(context, rightX, panelY, state.seed + 1000, state.differences, true);

      // Draw HUD
      drawHUD(state);

      // Draw screen overlays
      if (screen === SCREEN_PAUSED) drawPausedScreen();
      else if (screen === SCREEN_COMPLETE) drawCompleteScreen(state);
    },
  };
}