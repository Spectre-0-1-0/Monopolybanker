import fs from 'fs';
import path from 'path';
import sharp from 'sharp';

const publicDir = path.resolve('public');
if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir, { recursive: true });
}

// Master SVG: An electronic banking unit aesthetic with dark slate background,
// digital LCD screen with teal glow, gold accent bars, and the distinctive "M" currency symbol.
const svgIcon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0b1120"/>
      <stop offset="50%" stop-color="#151e2e"/>
      <stop offset="100%" stop-color="#0f172a"/>
    </linearGradient>
    <linearGradient id="tealGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#2dd4bf"/>
      <stop offset="100%" stop-color="#0d9488"/>
    </linearGradient>
    <linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#facc15"/>
      <stop offset="100%" stop-color="#ca8a04"/>
    </linearGradient>
    <filter id="lcdGlow" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="8" result="blur"/>
      <feComposite in="SourceGraphic" in2="blur" operator="over"/>
    </filter>
  </defs>

  <!-- Background base rounded card -->
  <rect width="512" height="512" rx="104" fill="url(#bgGrad)"/>
  <rect x="16" y="16" width="480" height="480" rx="92" fill="none" stroke="#1e293b" stroke-width="6"/>

  <!-- Gold accent stripe representing unit header -->
  <rect x="72" y="56" width="368" height="12" rx="6" fill="url(#goldGrad)"/>

  <!-- Electronic LCD screen housing -->
  <rect x="64" y="96" width="384" height="230" rx="28" fill="#040d1a" stroke="#0d9488" stroke-width="4" filter="url(#lcdGlow)"/>
  
  <!-- Subtle scanline pattern in LCD -->
  <line x1="84" y1="130" x2="428" y2="130" stroke="#0d9488" stroke-opacity="0.15" stroke-width="2"/>
  <line x1="84" y1="160" x2="428" y2="160" stroke="#0d9488" stroke-opacity="0.15" stroke-width="2"/>
  <line x1="84" y1="190" x2="428" y2="190" stroke="#0d9488" stroke-opacity="0.15" stroke-width="2"/>
  <line x1="84" y1="220" x2="428" y2="220" stroke="#0d9488" stroke-opacity="0.15" stroke-width="2"/>
  <line x1="84" y1="250" x2="428" y2="250" stroke="#0d9488" stroke-opacity="0.15" stroke-width="2"/>
  <line x1="84" y1="280" x2="428" y2="280" stroke="#0d9488" stroke-opacity="0.15" stroke-width="2"/>

  <!-- Bank / Money Symbol "M" stylized in bold digital LCD glyph -->
  <path d="M 148 274 L 148 140 L 196 140 L 256 216 L 316 140 L 364 140 L 364 274 L 320 274 L 320 196 L 272 256 L 240 256 L 192 196 L 192 274 Z" fill="url(#tealGrad)"/>
  
  <!-- Double horizontal stripes across M representing Monopoly currency symbol -->
  <rect x="132" y="180" width="248" height="10" rx="5" fill="#facc15" fill-opacity="0.85"/>
  <rect x="132" y="210" width="248" height="10" rx="5" fill="#facc15" fill-opacity="0.85"/>

  <!-- Tap indicator / contactless waveform -->
  <path d="M 224 374 A 42 42 0 0 1 288 374" fill="none" stroke="#2dd4bf" stroke-width="6" stroke-linecap="round"/>
  <path d="M 204 398 A 72 72 0 0 1 308 398" fill="none" stroke="#2dd4bf" stroke-width="6" stroke-linecap="round"/>
  <path d="M 184 422 A 102 102 0 0 1 328 422" fill="none" stroke="#2dd4bf" stroke-width="6" stroke-linecap="round"/>

  <!-- Unit keypad / touch sensor points -->
  <circle cx="112" cy="385" r="16" fill="#1e293b" stroke="#0d9488" stroke-width="3"/>
  <circle cx="400" cy="385" r="16" fill="#1e293b" stroke="#eab308" stroke-width="3"/>
</svg>`;

// Save SVG
fs.writeFileSync(path.join(publicDir, 'favicon.svg'), svgIcon);

async function generatePngs() {
  const svgBuffer = Buffer.from(svgIcon);

  // 192x192
  await sharp(svgBuffer)
    .resize(192, 192)
    .png()
    .toFile(path.join(publicDir, 'pwa-192x192.png'));

  // 512x512
  await sharp(svgBuffer)
    .resize(512, 512)
    .png()
    .toFile(path.join(publicDir, 'pwa-512x512.png'));

  // Maskable icon (needs safe zone margin)
  await sharp(svgBuffer)
    .resize(410, 410)
    .extend({
      top: 51,
      bottom: 51,
      left: 51,
      right: 51,
      background: '#0b1120'
    })
    .png()
    .toFile(path.join(publicDir, 'maskable-icon-512x512.png'));

  // Apple touch icon (180x180)
  await sharp(svgBuffer)
    .resize(180, 180)
    .png()
    .toFile(path.join(publicDir, 'apple-touch-icon.png'));

  console.log('Successfully generated all PWA icons in public/ directory!');
}

generatePngs().catch(console.error);
