// Generates MapLibre SDF glyph PBFs for Geist into public/fonts/{fontstack}/{range}.pbf.
// OpenFreeMap's glyph server has no Geist, and bundling glyphs locally keeps labels working offline.
// Parameters mirror MapLibre's own local TinySDF rendering (fontSize 24, buffer 3, radius 8).
//
// Usage: npm run glyphs
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import TinySDF from '@mapbox/tiny-sdf'
import { createCanvas, GlobalFonts } from '@napi-rs/canvas'

const FONT_DIR = 'node_modules/@fontsource/geist/files'
const OUT_DIR = 'public/fonts'
const STACKS = [
  { name: 'Geist Regular', weight: 400 },
  { name: 'Geist Medium', weight: 500 },
]
// Latin, Latin-1, Latin Extended A/B, Latin Extended Additional, general punctuation.
const RANGES = [0, 256, 512, 7680, 8192]
const BUFFER = 3

for (const { weight } of STACKS) {
  for (const subset of ['latin', 'latin-ext']) {
    const file = `geist-${subset}-${weight}-normal.woff2`
    if (readdirSync(FONT_DIR).includes(file)) {
      GlobalFonts.registerFromPath(join(FONT_DIR, file), `GeistGlyphs${weight}`)
    }
  }
}

class NodeTinySDF extends TinySDF {
  _createCanvas(size) {
    return createCanvas(size, size)
  }
}

// --- Minimal protobuf writer for the glyphs.proto format --------------------------------------
const varint = (n) => {
  const out = []
  while (n > 127) {
    out.push((n & 127) | 128)
    n >>>= 7
  }
  out.push(n)
  return out
}
const zigzag = (n) => (n << 1) ^ (n >> 31)
const tag = (field, wire) => varint((field << 3) | wire)
const bytesField = (field, bytes) => [...tag(field, 2), ...varint(bytes.length), ...bytes]
const uintField = (field, n) => [...tag(field, 0), ...varint(n)]
const sintField = (field, n) => [...tag(field, 0), ...varint(zigzag(n) >>> 0)]
const utf8 = (s) => [...new TextEncoder().encode(s)]

function encodeGlyph(g) {
  return [
    ...uintField(1, g.id),
    ...(g.bitmap.length ? bytesField(2, g.bitmap) : []),
    ...uintField(3, g.width),
    ...uintField(4, g.height),
    ...sintField(5, g.left),
    ...sintField(6, g.top),
    ...uintField(7, g.advance),
  ]
}

for (const { name, weight } of STACKS) {
  const sdf = new NodeTinySDF({
    fontSize: 24,
    buffer: BUFFER,
    radius: 8,
    cutoff: 0.25,
    fontFamily: `GeistGlyphs${weight}`,
    fontWeight: String(weight),
  })
  const dir = join(OUT_DIR, name)
  mkdirSync(dir, { recursive: true })

  for (const start of RANGES) {
    const end = start + 255
    const glyphs = []
    for (let id = start; id <= end; id++) {
      if (id < 32 || (id >= 127 && id < 160)) continue // control characters
      const c = sdf.draw(String.fromCodePoint(id))
      const hasBitmap = c.glyphWidth > 0 && c.glyphHeight > 0
      glyphs.push({
        id,
        bitmap: hasBitmap ? Array.from(c.data) : [],
        width: hasBitmap ? c.glyphWidth : 0,
        height: hasBitmap ? c.glyphHeight : 0,
        left: Math.round(c.glyphLeft),
        top: Math.round(c.glyphTop - 27.5),
        advance: Math.round(c.glyphAdvance),
      })
    }
    const stack = [
      ...bytesField(1, utf8(name)),
      ...bytesField(2, utf8(`${start}-${end}`)),
      ...glyphs.flatMap((g) => bytesField(3, encodeGlyph(g))),
    ]
    writeFileSync(join(dir, `${start}-${end}.pbf`), Uint8Array.from(bytesField(1, stack)))
  }
  console.log(`✓ ${name}: ${RANGES.length} ranges`)
}
