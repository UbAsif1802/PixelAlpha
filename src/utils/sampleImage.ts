import { LoadedImageInfo } from '../types/letterpixel';

/**
 * Generates a high-detail studio chiaroscuro portrait locally in the browser
 * (zero external requests) so users can immediately explore LETTERPIXEL before
 * uploading their own photographs.
 */
export async function createSamplePortrait(): Promise<LoadedImageInfo> {
  const width = 900;
  const height = 1125; // 4:5 portrait
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Unable to generate sample portrait');
  }

  // Deep studio backdrop with subtle rim vignette
  ctx.fillStyle = '#040404';
  ctx.fillRect(0, 0, width, height);

  const bgGrad = ctx.createRadialGradient(
    width * 0.44,
    height * 0.36,
    40,
    width * 0.5,
    height * 0.46,
    width * 0.72
  );
  bgGrad.addColorStop(0, '#2a2a2a');
  bgGrad.addColorStop(0.55, '#0c0c0c');
  bgGrad.addColorStop(1, '#000000');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Shoulders / silhouette
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(width * 0.08, height);
  ctx.bezierCurveTo(
    width * 0.14,
    height * 0.77,
    width * 0.32,
    height * 0.72,
    width * 0.5,
    height * 0.72
  );
  ctx.bezierCurveTo(
    width * 0.68,
    height * 0.72,
    width * 0.86,
    height * 0.77,
    width * 0.92,
    height
  );
  ctx.closePath();
  const shoulderGrad = ctx.createLinearGradient(width * 0.2, height * 0.74, width * 0.8, height);
  shoulderGrad.addColorStop(0, '#444444');
  shoulderGrad.addColorStop(0.45, '#1b1b1b');
  shoulderGrad.addColorStop(1, '#070707');
  ctx.fillStyle = shoulderGrad;
  ctx.fill();
  ctx.restore();

  // Neck with directional lighting
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(width * 0.4, height * 0.58);
  ctx.lineTo(width * 0.6, height * 0.58);
  ctx.lineTo(width * 0.63, height * 0.78);
  ctx.quadraticCurveTo(width * 0.5, height * 0.82, width * 0.37, height * 0.78);
  ctx.closePath();
  const neckGrad = ctx.createLinearGradient(width * 0.38, height * 0.6, width * 0.62, height * 0.75);
  neckGrad.addColorStop(0, '#b8b8b8');
  neckGrad.addColorStop(0.45, '#686868');
  neckGrad.addColorStop(1, '#141414');
  ctx.fillStyle = neckGrad;
  ctx.fill();

  // Chin cast shadow on neck
  const chinShadow = ctx.createRadialGradient(
    width * 0.5,
    height * 0.57,
    10,
    width * 0.5,
    height * 0.61,
    150
  );
  chinShadow.addColorStop(0, 'rgba(0,0,0,0.85)');
  chinShadow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = chinShadow;
  ctx.fill();
  ctx.restore();

  // Hair / crown mass behind & around head
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(width * 0.5, height * 0.35, width * 0.26, height * 0.26, 0, 0, Math.PI * 2);
  const hairGrad = ctx.createLinearGradient(width * 0.24, height * 0.14, width * 0.76, height * 0.52);
  hairGrad.addColorStop(0, '#5a5a5a');
  hairGrad.addColorStop(0.35, '#262626');
  hairGrad.addColorStop(1, '#080808');
  ctx.fillStyle = hairGrad;
  ctx.fill();
  ctx.restore();

  // Head / face form
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(width * 0.5, height * 0.16);
  ctx.bezierCurveTo(
    width * 0.72,
    height * 0.16,
    width * 0.73,
    height * 0.42,
    width * 0.66,
    height * 0.52
  );
  ctx.bezierCurveTo(
    width * 0.61,
    height * 0.6,
    width * 0.55,
    height * 0.64,
    width * 0.5,
    height * 0.64
  );
  ctx.bezierCurveTo(
    width * 0.45,
    height * 0.64,
    width * 0.39,
    height * 0.6,
    width * 0.34,
    height * 0.52
  );
  ctx.bezierCurveTo(
    width * 0.27,
    height * 0.42,
    width * 0.28,
    height * 0.16,
    width * 0.5,
    height * 0.16
  );
  ctx.closePath();

  const faceGrad = ctx.createRadialGradient(
    width * 0.4,
    height * 0.33,
    24,
    width * 0.52,
    height * 0.41,
    width * 0.32
  );
  faceGrad.addColorStop(0, '#f3f3f3');
  faceGrad.addColorStop(0.45, '#b6b6b6');
  faceGrad.addColorStop(0.75, '#4c4c4c');
  faceGrad.addColorStop(1, '#121212');
  ctx.fillStyle = faceGrad;
  ctx.fill();
  ctx.clip();

  // Forehead & cheekbone specular planes
  const cheekHighlight = ctx.createRadialGradient(
    width * 0.39,
    height * 0.44,
    8,
    width * 0.4,
    height * 0.45,
    95
  );
  cheekHighlight.addColorStop(0, 'rgba(255,255,255,0.65)');
  cheekHighlight.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = cheekHighlight;
  ctx.fillRect(0, 0, width, height);

  // Right-side cheek hollow shadow
  const hollowShadow = ctx.createRadialGradient(
    width * 0.64,
    height * 0.46,
    10,
    width * 0.62,
    height * 0.48,
    130
  );
  hollowShadow.addColorStop(0, 'rgba(0,0,0,0.75)');
  hollowShadow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = hollowShadow;
  ctx.fillRect(0, 0, width, height);

  // Eye sockets
  for (const side of [-1, 1]) {
    const ex = width * (0.5 + side * 0.095);
    const ey = height * 0.385;
    const socket = ctx.createRadialGradient(ex, ey, 6, ex, ey, 58);
    socket.addColorStop(0, side < 0 ? 'rgba(20,20,20,0.55)' : 'rgba(8,8,8,0.82)');
    socket.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = socket;
    ctx.fillRect(ex - 70, ey - 70, 140, 140);
  }

  // Eyebrows
  ctx.strokeStyle = '#181818';
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(width * (0.5 + side * 0.045), height * 0.345);
    ctx.quadraticCurveTo(
      width * (0.5 + side * 0.1),
      height * 0.326,
      width * (0.5 + side * 0.155),
      height * 0.348
    );
    ctx.stroke();
  }

  // Eyes (sclera, iris, pupil, specular catchlight)
  for (const side of [-1, 1]) {
    const ex = width * (0.5 + side * 0.092);
    const ey = height * 0.386;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(ex - 34, ey);
    ctx.quadraticCurveTo(ex, ey - 18, ex + 34, ey);
    ctx.quadraticCurveTo(ex, ey + 15, ex - 34, ey);
    ctx.closePath();
    ctx.fillStyle = side < 0 ? '#e6e6e6' : '#a8a8a8';
    ctx.fill();
    ctx.clip();

    // Iris
    ctx.beginPath();
    ctx.arc(ex, ey, 14, 0, Math.PI * 2);
    ctx.fillStyle = '#2d2d2d';
    ctx.fill();

    // Pupil
    ctx.beginPath();
    ctx.arc(ex, ey, 6.5, 0, Math.PI * 2);
    ctx.fillStyle = '#000000';
    ctx.fill();

    // Crisp catchlight
    ctx.beginPath();
    ctx.arc(ex - 4.5, ey - 4.5, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.restore();

    // Upper lash line
    ctx.strokeStyle = '#080808';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(ex - 35, ey + 1);
    ctx.quadraticCurveTo(ex, ey - 19, ex + 35, ey + 1);
    ctx.stroke();
  }

  // Nose bridge highlight & shadow
  const noseHighlight = ctx.createLinearGradient(width * 0.47, height * 0.37, width * 0.54, height * 0.49);
  noseHighlight.addColorStop(0, 'rgba(255,255,255,0.75)');
  noseHighlight.addColorStop(0.55, 'rgba(235,235,235,0.55)');
  noseHighlight.addColorStop(1, 'rgba(0,0,0,0.65)');
  ctx.fillStyle = noseHighlight;
  ctx.beginPath();
  ctx.moveTo(width * 0.49, height * 0.37);
  ctx.lineTo(width * 0.475, height * 0.48);
  ctx.quadraticCurveTo(width * 0.5, height * 0.505, width * 0.525, height * 0.48);
  ctx.lineTo(width * 0.515, height * 0.37);
  ctx.closePath();
  ctx.fill();

  // Nose tip specular & nostrils
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.beginPath();
  ctx.ellipse(width * 0.494, height * 0.476, 10, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#111111';
  ctx.beginPath();
  ctx.ellipse(width * 0.472, height * 0.495, 7, 3.8, 0.25, 0, Math.PI * 2);
  ctx.ellipse(width * 0.528, height * 0.495, 7, 3.8, -0.25, 0, Math.PI * 2);
  ctx.fill();

  // Lips
  ctx.beginPath();
  ctx.moveTo(width * 0.425, height * 0.545);
  ctx.quadraticCurveTo(width * 0.475, height * 0.526, width * 0.5, height * 0.534);
  ctx.quadraticCurveTo(width * 0.525, height * 0.526, width * 0.575, height * 0.545);
  ctx.quadraticCurveTo(width * 0.5, height * 0.556, width * 0.425, height * 0.545);
  ctx.fillStyle = '#3a3a3a';
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(width * 0.428, height * 0.546);
  ctx.quadraticCurveTo(width * 0.5, height * 0.58, width * 0.572, height * 0.546);
  ctx.quadraticCurveTo(width * 0.5, height * 0.556, width * 0.428, height * 0.546);
  ctx.fillStyle = '#b4b4b4';
  ctx.fill();

  // Lip parting line
  ctx.strokeStyle = '#090909';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(width * 0.424, height * 0.546);
  ctx.quadraticCurveTo(width * 0.5, height * 0.554, width * 0.576, height * 0.546);
  ctx.stroke();

  // Hair strands framing temples
  ctx.strokeStyle = 'rgba(20,20,20,0.85)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 24; i++) {
    const t = i / 23;
    ctx.beginPath();
    ctx.moveTo(width * (0.3 + t * 0.4), height * 0.16);
    ctx.quadraticCurveTo(
      width * (0.28 + t * 0.44),
      height * 0.24,
      width * (0.29 + t * 0.42),
      height * (0.23 + Math.sin(t * Math.PI) * 0.04)
    );
    ctx.stroke();
  }

  ctx.restore();

  // Hair highlights along left rim
  ctx.save();
  ctx.strokeStyle = 'rgba(235,235,235,0.45)';
  ctx.lineWidth = 2.2;
  for (let i = 0; i < 18; i++) {
    const y0 = height * (0.16 + i * 0.015);
    ctx.beginPath();
    ctx.moveTo(width * 0.27, y0 + 40);
    ctx.quadraticCurveTo(width * 0.29, y0 - 15, width * 0.42, height * 0.14 + i * 2);
    ctx.stroke();
  }
  ctx.restore();

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => {
      if (b) resolve(b);
      else reject(new Error('Failed to encode sample portrait'));
    }, 'image/png');
  });

  const previewUrl = URL.createObjectURL(blob);
  const bitmap = await createImageBitmap(blob);

  return {
    name: 'studio-portrait-sample.png',
    format: 'PNG',
    width,
    height,
    previewUrl,
    bitmap,
  };
}
