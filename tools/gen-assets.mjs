// gen-assets.mjs — generates the game's texture assets from a seed, with no
// downloaded pixels: a terraced-field grain texture and a tile atlas. Run:
//   node tools/gen-assets.mjs
// Both files land in game/assets/ and are drawn by the game itself.

import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'game', 'assets');
mkdirSync(outDir, { recursive: true });

function makeSeededRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function nextRandom() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 4294967296;
  };
}

const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c;
  }
  return table;
})();

function crc32(buffer) {
  let c = 0xffffffff;
  for (let i = 0; i < buffer.length; i++) c = CRC_TABLE[(c ^ buffer[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([length, typeBuf, data, crc]);
}

function writePng(filePath, width, height, rgb) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8; // bit depth
  header[9] = 2; // colour type RGB
  header[10] = 0;
  header[11] = 0;
  header[12] = 0;
  const raw = Buffer.alloc((width * 3 + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (width * 3 + 1)] = 0;
    rgb.copy(raw, y * (width * 3 + 1) + 1, y * width * 3, (y + 1) * width * 3);
  }
  const png = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk('IHDR', header),
    pngChunk('IDAT', deflateSync(raw, { level: 6 })),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
  writeFileSync(filePath, png);
  return png.length;
}

// Terrain grain: horizontal terrace bands with per-pixel green variation,
// so the painted mountain gets a photographic grain when overlaid.
function buildTerrainTexture() {
  const width = 1600;
  const height = 1000;
  const random = makeSeededRandom(20261202);
  const rgb = Buffer.alloc(width * height * 3);
  const bandNoise = [];
  for (let i = 0; i < 240; i++) bandNoise.push(random());
  for (let y = 0; y < height; y++) {
    const band = bandNoise[Math.floor(y / height * 240)] * 0.5 + 0.5;
    for (let x = 0; x < width; x++) {
      const wobble = Math.sin((x * 0.011 + y * 0.004) * 3.1) * 0.5 + 0.5;
      const grain = random();
      const green = 110 + band * 60 + wobble * 30 + (grain - 0.5) * 46;
      const red = 96 + band * 34 + (grain - 0.5) * 40;
      const blue = 52 + band * 22 + (grain - 0.5) * 26;
      const i = (y * width + x) * 3;
      rgb[i] = Math.max(0, Math.min(255, Math.round(red)));
      rgb[i + 1] = Math.max(0, Math.min(255, Math.round(green)));
      rgb[i + 2] = Math.max(0, Math.min(255, Math.round(blue)));
    }
  }
  return { width, height, rgb };
}

// Tile atlas: 8 x 8 tiles of mottled greens, browns and stone, used by the
// game as a detail overlay for fields, dirt and the village plaza.
function buildTileAtlas() {
  const width = 1024;
  const height = 1024;
  const tile = 128;
  const random = makeSeededRandom(770031);
  const rgb = Buffer.alloc(width * height * 3);
  const palettes = [
    [143, 191, 87], [109, 163, 68], [181, 217, 119], [93, 143, 58],
    [169, 128, 90], [141, 133, 120], [127, 174, 78], [196, 160, 108],
  ];
  for (let ty = 0; ty < 8; ty++) {
    for (let tx = 0; tx < 8; tx++) {
      const base = palettes[(ty * 8 + tx) % palettes.length];
      for (let y = 0; y < tile; y++) {
        for (let x = 0; x < tile; x++) {
          const grain = random();
          const px = tx * tile + x;
          const py = ty * tile + y;
          const i = (py * width + px) * 3;
          rgb[i] = Math.max(0, Math.min(255, Math.round(base[0] + (grain - 0.5) * 52)));
          rgb[i + 1] = Math.max(0, Math.min(255, Math.round(base[1] + (grain - 0.5) * 52)));
          rgb[i + 2] = Math.max(0, Math.min(255, Math.round(base[2] + (grain - 0.5) * 44)));
        }
      }
    }
  }
  return { width, height, rgb };
}

const terrain = buildTerrainTexture();
const terrainBytes = writePng(join(outDir, 'terrain.png'), terrain.width, terrain.height, terrain.rgb);
const atlas = buildTileAtlas();
const atlasBytes = writePng(join(outDir, 'atlas.png'), atlas.width, atlas.height, atlas.rgb);
console.log(JSON.stringify({ terrainBytes, atlasBytes, totalBytes: terrainBytes + atlasBytes }));
