const demo = document.querySelector('#beam-demo');
const canvas = document.querySelector('#beam-canvas');
const position = document.querySelector('#load-position');
const positionValue = document.querySelector('#load-value');
const leftReaction = document.querySelector('#left-reaction');
const rightReaction = document.querySelector('#right-reaction');
const context = canvas.getContext('2d');

// Downward displacement from a point load on a simply supported, uniform beam.
// All distances are fractions of the span. Multiplying by 48 normalizes the
// displacement to one at midspan under a centered load.
function deflection(distance, load) {
  if (distance > load) {
    return deflection(1 - distance, 1 - load);
  }

  const rightLength = 1 - load;
  return 8 * rightLength * distance * (1 - rightLength ** 2 - distance ** 2);
}

function line(x1, y1, x2, y2) {
  context.beginPath();
  context.moveTo(x1, y1);
  context.lineTo(x2, y2);
  context.stroke();
}

function support(x, y, roller) {
  context.fillStyle = '#f8f8f3';
  context.strokeStyle = '#394236';
  context.lineWidth = 1.2;
  context.beginPath();
  context.moveTo(x, y);
  context.lineTo(x - 10, y + 15);
  context.lineTo(x + 10, y + 15);
  context.closePath();
  context.fill();
  context.stroke();

  if (roller) {
    for (const offset of [-5, 5]) {
      context.beginPath();
      context.arc(x + offset, y + 18.5, 2.5, 0, Math.PI * 2);
      context.fill();
      context.stroke();
    }
  }

  const base = y + (roller ? 22 : 16);
  line(x - 15, base, x + 15, base);
  for (const offset of [-10, -4, 2, 8, 14]) {
    line(x + offset, base + 1, x + offset - 5, base + 6);
  }
}

function drawBeam(load) {
  const { width, height } = canvas.getBoundingClientRect();
  const scale = Math.min(window.devicePixelRatio || 1, 2);
  const pixelWidth = Math.round(width * scale);
  const pixelHeight = Math.round(height * scale);

  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
  }

  context.setTransform(scale, 0, 0, scale, 0, 0);
  context.clearRect(0, 0, width, height);

  const margin = Math.max(32, width * 0.1);
  const span = width - 2 * margin;
  const baseline = height * 0.48;
  const deflectionScale = height * 0.24;
  const loadX = margin + load * span;
  const loadY = baseline + deflection(load, load) * deflectionScale;
  const dimensionY = height - 20;

  context.strokeStyle = '#75806d';
  context.lineWidth = 1;
  context.setLineDash([5, 5]);
  line(margin, baseline, width - margin, baseline);
  context.setLineDash([]);

  support(margin, baseline, false);
  support(width - margin, baseline, true);

  const curve = new Path2D();
  curve.moveTo(margin, baseline);
  for (let step = 1; step <= 100; step++) {
    const distance = step / 100;
    const displacement = deflection(distance, load) * deflectionScale;
    curve.lineTo(margin + distance * span, baseline + displacement);
  }
  context.fillStyle = 'rgba(113, 147, 67, 0.19)';
  context.fill(curve);
  context.strokeStyle = '#47622f';
  context.lineWidth = 2.3;
  context.stroke(curve);

  context.fillStyle = '#344c20';
  context.strokeStyle = '#344c20';
  context.lineWidth = 1.6;
  line(loadX, 36, loadX, loadY - 7);
  context.beginPath();
  context.moveTo(loadX, loadY);
  context.lineTo(loadX - 4.5, loadY - 8);
  context.lineTo(loadX + 4.5, loadY - 8);
  context.closePath();
  context.fill();

  context.font = '12px monospace';
  context.textAlign = 'center';
  context.fillText('LOAD', loadX, 29);

  context.strokeStyle = '#75806d';
  context.lineWidth = 1;
  const middle = width / 2;
  line(margin, dimensionY, middle - 22, dimensionY);
  line(middle + 22, dimensionY, width - margin, dimensionY);
  line(margin, dimensionY - 4, margin, dimensionY + 4);
  line(width - margin, dimensionY - 4, width - margin, dimensionY + 4);
  context.fillStyle = '#525a4c';
  context.fillText('SPAN', middle, dimensionY + 4);
}

function update() {
  const loadedPercent = Number(position.value);
  const percentage = loadedPercent + '%';
  positionValue.value = percentage;
  position.setAttribute('aria-valuetext', percentage + ' of the span from the left support');
  leftReaction.textContent = (100 - loadedPercent) + '%';
  rightReaction.textContent = percentage;
  drawBeam(loadedPercent / 100);
}

if (context) {
  demo.hidden = false;
  position.addEventListener('input', update);
  document.querySelector('#reset-load').addEventListener('click', () => {
    position.value = '50';
    update();
  });

  new ResizeObserver(update).observe(canvas);
  update();
}
