import { fitTrack, thin } from '../../lib/shareCard'
import { readTokens } from '../../lib/tokens'
import type { Theme } from '../../settings/useTheme'
import type { LonLat, TransportMode } from '../../types/transit'

export const CARD_WIDTH = 1080
export const CARD_HEIGHT = 1350

/** Everything on the card, already translated and formatted. */
export interface ShareCardContent {
  track: LonLat[]
  dashed: boolean
  from: string
  to: string
  lines: { mode: TransportMode; label: string }[]
  when: string
  stats: { label: string; value: string }[]
  brand: string
  attribution: string
}

const PAD = 80
const MAP = { x: PAD, y: 150, width: CARD_WIDTH - 2 * PAD, height: 640 }

/**
 * Draw the share image: the route on a quiet map-colored panel (no tiles: works offline), the
 * lines, "A → B", when, three key figures and the attribution. Colors come from the tokens.
 */
export async function drawShareCard(canvas: HTMLCanvasElement, content: ShareCardContent, theme: Theme) {
  const modes = [...new Set(content.lines.map((l) => `--mode-${l.mode}`))]
  const c = readTokens(['--color-surface', '--color-surface-2', '--color-text', '--color-text-muted', '--map-land', '--font-ui', ...modes], theme)
  const font = c['--font-ui']
  // Canvas only uses a web font once it's loaded.
  await Promise.all([400, 600].map((w) => document.fonts?.load(`${w} 40px ${font}`).catch(() => undefined)))

  canvas.width = CARD_WIDTH
  canvas.height = CARD_HEIGHT
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('no 2d context')
  const set = (weight: number, size: number, color: string) => {
    ctx.font = `${weight} ${size}px ${font}`
    ctx.fillStyle = color
  }

  ctx.fillStyle = c['--color-surface']
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT)

  // Header: brand left, date right.
  ctx.textBaseline = 'alphabetic'
  set(600, 34, c['--color-text'])
  ctx.fillText(content.brand, PAD, 104)
  set(400, 30, c['--color-text-muted'])
  ctx.textAlign = 'right'
  ctx.fillText(fit(ctx, content.when, CARD_WIDTH - 2 * PAD - 260), CARD_WIDTH - PAD, 104)
  ctx.textAlign = 'left'

  // Route panel.
  ctx.fillStyle = c['--map-land']
  roundRect(ctx, MAP.x, MAP.y, MAP.width, MAP.height, 36)
  ctx.fill()
  const inset = 90
  const px = fitTrack(thin(content.track, 3000), { x: MAP.x + inset, y: MAP.y + inset, width: MAP.width - 2 * inset, height: MAP.height - 2 * inset })
  if (px.length > 1) {
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    stroke(ctx, px, c['--map-land'], 18)
    ctx.lineJoin = 'round'
    ctx.setLineDash(content.dashed ? [22, 20] : [])
    stroke(ctx, px, c['--color-text'], 9)
    ctx.setLineDash([])
  }
  const ends = [
    { p: px[0], toward: px[Math.min(Math.floor(px.length / 8), px.length - 1)], name: content.from },
    { p: px.at(-1), toward: px[Math.max(px.length - 1 - Math.floor(px.length / 8), 0)], name: content.to },
  ]
  for (const [i, { p, toward, name }] of ends.entries()) {
    if (!p || (i === 1 && px.length < 2)) continue
    dot(ctx, p, 17, c['--color-text'])
    dot(ctx, p, 8, c['--color-surface'])
    // The name on the side facing away from the route, kept inside the panel.
    set(600, 30, c['--color-text'])
    const label = fit(ctx, name, MAP.width / 2 - 60)
    const w = ctx.measureText(label).width
    const dx = toward[0] - p[0]
    const dy = toward[1] - p[1]
    const lx = clamp(dx > 0 ? p[0] - 32 - w : p[0] + 32, MAP.x + 24, MAP.x + MAP.width - 24 - w)
    const ly = clamp(dy > 0 ? p[1] - 26 : p[1] + 48, MAP.y + 44, MAP.y + MAP.height - 24)
    ctx.lineWidth = 8
    ctx.strokeStyle = c['--map-land']
    ctx.strokeText(label, lx, ly)
    ctx.fillText(label, lx, ly)
  }

  // Line pills.
  let x = PAD
  const pillY = MAP.y + MAP.height + 64
  for (const line of content.lines.slice(0, 4)) {
    set(600, 30, c['--color-text'])
    const label = fit(ctx, line.label, 360)
    const w = ctx.measureText(label).width + 84
    if (x + w > CARD_WIDTH - PAD) break
    ctx.fillStyle = c['--color-surface-2']
    roundRect(ctx, x, pillY, w, 58, 29)
    ctx.fill()
    dot(ctx, [x + 32, pillY + 29], 8, c[`--mode-${line.mode}`] ?? c['--color-text'])
    set(600, 30, c['--color-text'])
    ctx.fillText(label, x + 54, pillY + 40)
    x += w + 14
  }

  // "A → B": as large as fits on one line.
  const title = `${content.from} → ${content.to}`
  let size = 76
  set(600, size, c['--color-text'])
  while (size > 44 && ctx.measureText(title).width > CARD_WIDTH - 2 * PAD) set(600, (size -= 4), c['--color-text'])
  ctx.fillText(fit(ctx, title, CARD_WIDTH - 2 * PAD), PAD, pillY + 58 + 96)

  // Key figures in three columns.
  const colW = (CARD_WIDTH - 2 * PAD) / content.stats.length
  content.stats.forEach((s, i) => {
    set(600, 52, c['--color-text'])
    ctx.fillText(fit(ctx, s.value, colW - 24), PAD + i * colW, 1140)
    set(400, 28, c['--color-text-muted'])
    ctx.fillText(fit(ctx, s.label, colW - 24), PAD + i * colW, 1184)
  })

  set(400, 22, c['--color-text-muted'])
  ctx.fillText(fit(ctx, content.attribution, CARD_WIDTH - 2 * PAD), PAD, CARD_HEIGHT - 48)
}

function stroke(ctx: CanvasRenderingContext2D, px: [number, number][], color: string, width: number) {
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.beginPath()
  px.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
  ctx.stroke()
}

function dot(ctx: CanvasRenderingContext2D, [x, y]: [number, number], r: number, color: string) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fill()
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
}

/** Shorten with "…" until the text fits. */
function fit(ctx: CanvasRenderingContext2D, text: string, max: number): string {
  if (ctx.measureText(text).width <= max) return text
  let t = text
  while (t.length > 1 && ctx.measureText(`${t}…`).width > max) t = t.slice(0, -1)
  return `${t.trimEnd()}…`
}

const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max)
