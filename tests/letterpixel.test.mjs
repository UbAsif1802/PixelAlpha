import test from 'node:test';
import assert from 'node:assert/strict';
import {
  sanitizeEnglishLetters,
  resolveAlphabetPool,
  UPPERCASE_ALPHABET,
  LOWERCASE_ALPHABET,
} from '../src/utils/alphabet.ts';
import { validateImageFile } from '../src/utils/imageLoader.ts';
import { processImageToTypography } from '../src/engine/imageProcessor.ts';
import { exportArtworkToText } from '../src/engine/canvasRenderer.ts';
import { DEFAULT_SETTINGS } from '../src/types/letterpixel.ts';

// Minimal OffscreenCanvas / ImageData mock for Node unit verification of imageProcessor
function installCanvasMock(pixelGenerator) {
  globalThis.OffscreenCanvas = class MockOffscreenCanvas {
    width;
    height;
    constructor(w, h) {
      this.width = w;
      this.height = h;
    }
    getContext() {
      const w = this.width;
      const h = this.height;
      return {
        imageSmoothingEnabled: true,
        imageSmoothingQuality: 'high',
        fillStyle: '#000000',
        font: '500 28px monospace',
        textBaseline: 'middle',
        textAlign: 'center',
        clearRect() {},
        fillRect() {},
        drawImage() {},
        measureText() {
          return { width: 5.4 };
        },
        fillText(ch) {
          // Give realistic synthetic ink weight per character for ranking
          this._lastChar = ch;
        },
        getImageData(x, y, gw, gh) {
          if (gw === 40 && gh === 40 && this._lastChar) {
            const weights = {
              I: 20, l: 18, i: 22, J: 32, L: 34, T: 36, C: 48, O: 62,
              A: 64, H: 74, N: 76, B: 88, M: 98, W: 105,
            };
            const code = this._lastChar.charCodeAt(0);
            const wVal = weights[this._lastChar] ?? (30 + (code % 55));
            const data = new Uint8ClampedArray(40 * 40 * 4);
            for (let k = 0; k < wVal * 4; k += 4) {
              data[k] = 255;
              data[k + 1] = 255;
              data[k + 2] = 255;
              data[k + 3] = 255;
            }
            return { data };
          }
          return { data: pixelGenerator(gw, gh) };
        },
      };
    }
  };
}

test('sanitizeEnglishLetters strips digits, punctuation, symbols, and emojis', () => {
  assert.equal(sanitizeEnglishLetters('ABC123!@#$%*&^()_+-=[]{}😀xyz'), 'ABCxyz');
  assert.equal(sanitizeEnglishLetters('   999   '), '');
  assert.equal(sanitizeEnglishLetters('LetterPixel'), 'LetterPixel');
});

test('resolveAlphabetPool handles modes and empty custom fallback', () => {
  assert.equal(resolveAlphabetPool('uppercase', ''), UPPERCASE_ALPHABET);
  assert.equal(resolveAlphabetPool('lowercase', ''), LOWERCASE_ALPHABET);
  assert.equal(resolveAlphabetPool('mixed', ''), UPPERCASE_ALPHABET + LOWERCASE_ALPHABET);
  assert.equal(resolveAlphabetPool('custom', 'AAB12!c'), 'ABc');
  assert.equal(resolveAlphabetPool('custom', '12345@#$'), UPPERCASE_ALPHABET);
});

test('validateImageFile accepts JPG, JPEG, PNG, WEBP and rejects invalid formats', () => {
  const makeFile = (name, type, size = 1024) => ({ name, type, size });

  assert.equal(validateImageFile(makeFile('photo.jpg', 'image/jpeg')).valid, true);
  assert.equal(validateImageFile(makeFile('photo.JPEG', 'image/jpeg')).valid, true);
  assert.equal(validateImageFile(makeFile('art.png', 'image/png')).valid, true);
  assert.equal(validateImageFile(makeFile('scene.webp', 'image/webp')).valid, true);

  const badTxt = validateImageFile(makeFile('notes.txt', 'text/plain'));
  assert.equal(badTxt.valid, false);
  assert.match(badTxt.error, /Unsupported format/);

  const badGif = validateImageFile(makeFile('anim.gif', 'image/gif'));
  assert.equal(badGif.valid, false);

  const emptyPng = validateImageFile(makeFile('empty.png', 'image/png', 0));
  assert.equal(emptyPng.valid, false);
});

test('processImageToTypography preserves aspect ratio, uses only A-Z/space, and maps brightness to density', () => {
  // Left half dark (0), right half bright (255)
  installCanvasMock((cols, rows) => {
    const data = new Uint8ClampedArray(cols * rows * 4);
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const idx = (y * cols + x) * 4;
        const val = x < cols / 2 ? 0 : 255;
        data[idx] = val;
        data[idx + 1] = val;
        data[idx + 2] = val;
        data[idx + 3] = 255;
      }
    }
    return data;
  });

  // Portrait 600x800 (0.75)
  const portrait = processImageToTypography(
    { name: 'p.jpg', format: 'JPEG', width: 600, height: 800, previewUrl: '', bitmap: {} },
    { ...DEFAULT_SETTINGS, resolution: 100 }
  );
  const portraitRatio = portrait.logicalWidth / portrait.logicalHeight;
  assert.ok(Math.abs(portraitRatio - 0.75) < 0.04, `Expected ~0.75, got ${portraitRatio}`);

  // Landscape 1920x1080 (1.777)
  const landscape = processImageToTypography(
    { name: 'l.png', format: 'PNG', width: 1920, height: 1080, previewUrl: '', bitmap: {} },
    { ...DEFAULT_SETTINGS, resolution: 140 }
  );
  const landscapeRatio = landscape.logicalWidth / landscape.logicalHeight;
  assert.ok(Math.abs(landscapeRatio - 16 / 9) < 0.05, `Expected ~1.777, got ${landscapeRatio}`);

  // Strict A-Z or space check + bright half denser than dark half
  let leftLetters = 0;
  let rightLetters = 0;
  for (let r = 0; r < portrait.rows; r++) {
    for (let c = 0; c < portrait.cols; c++) {
      const ch = portrait.grid[r][c];
      assert.match(ch, /^[A-Z ]$/, `Illegal character "${ch}"`);
      if (ch !== ' ') {
        if (c < portrait.cols / 2) leftLetters++;
        else rightLetters++;
      }
    }
  }
  assert.ok(rightLetters > leftLetters * 5, 'Bright area must contain far more letters than dark area');

  // TXT export preserves exact dimensions
  const txt = exportArtworkToText(portrait);
  const lines = txt.split('\n');
  assert.equal(lines.length, portrait.rows);
  assert.equal(lines[0].length, portrait.cols);
});

test('density, lowercase, custom alphabet, randomized distribution, and large image performance', () => {
  installCanvasMock((cols, rows) => {
    const data = new Uint8ClampedArray(cols * rows * 4);
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const idx = (y * cols + x) * 4;
        const val = Math.round(((x + y) / (cols + rows)) * 255);
        data[idx] = val;
        data[idx + 1] = val;
        data[idx + 2] = val;
        data[idx + 3] = 255;
      }
    }
    return data;
  });

  const baseImg = { name: 'big.webp', format: 'WEBP', width: 6000, height: 4000, previewUrl: '', bitmap: {} };

  const lowDensity = processImageToTypography(baseImg, { ...DEFAULT_SETTINGS, density: 0.25, resolution: 120 });
  const highDensity = processImageToTypography(baseImg, { ...DEFAULT_SETTINGS, density: 0.95, resolution: 120 });
  assert.ok(highDensity.letterCount > lowDensity.letterCount, 'Higher density must emit more letters');

  const lowerArt = processImageToTypography(baseImg, { ...DEFAULT_SETTINGS, caseMode: 'lowercase', resolution: 80 });
  for (const row of lowerArt.grid) {
    for (const ch of row) {
      assert.match(ch, /^[a-z ]$/);
    }
  }

  const customArt = processImageToTypography(baseImg, {
    ...DEFAULT_SETTINGS,
    caseMode: 'custom',
    customAlphabet: 'PX123!@',
    resolution: 80,
  });
  for (const row of customArt.grid) {
    for (const ch of row) {
      assert.match(ch, /^[PX ]$/);
    }
  }

  const rand1 = processImageToTypography(baseImg, {
    ...DEFAULT_SETTINGS,
    distribution: 'randomized',
    randomSeed: 77,
    resolution: 220,
  });
  const rand2 = processImageToTypography(baseImg, {
    ...DEFAULT_SETTINGS,
    distribution: 'randomized',
    randomSeed: 77,
    resolution: 220,
  });
  assert.deepEqual(rand1.grid, rand2.grid, 'Seeded randomized distribution must be deterministic');
  assert.ok(rand1.processingMs < 2000, `Large image processing took ${rand1.processingMs}ms`);
});

