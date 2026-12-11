import { fitTracks, thin } from '../../lib/shareCard'
import { readTokens } from '../../lib/tokens'
import type { Theme } from '../../settings/useTheme'
import { dot, fit, loadFonts, roundRect, stroke, wrapLines } from '../ShareCard/canvas'
import type { Figure, WrappedContent } from './wrappedContent'

export const STORY_WIDTH = 1080
export const STORY_HEIGHT = 1920
export const SLIDES = ['cover', 'map', 'numbers', 'favorites', 'rhythm'] as const
export type Slide = (typeof SLIDES)[number]

const PAD = 96
const INNER = STORY_WIDTH - 2 * PAD
const TOKENS = ['--color-surface', '--color-surface-2', '--color-text', '--color-text-muted', '--color-border', '--map-land', '--font-ui'] as const

type Colors = Record<(typeof TOKENS)[number] | `--mode-${string}`, string>
interface Pen {
  ctx: CanvasRenderingContext2D
  c: Colors
  text: (s: string, x: number, y: number, size: number, opts?: { weight?: number; muted?: boolean; max?: number; align?: CanvasTextAlign }) => void
}

/**
 * Draw one story image (1080×1920) of the year in review: quiet surface, brand and year on top,
 * big type, the route map on a map-colored panel. Offline, colors from the tokens.
 */
export async function drawSlide(canvas: HTMLCanvasElement, slide: Slide, content: WrappedContent, theme: Theme) {
  const mode = content.favorites.line ? [`--mode-${content.favorites.line.mode}`] : []
  const c = readTokens([...TOKENS, ...mode], theme) as Colors
  await loadFonts(c['--font-ui'])
  canvas.width = STORY_WIDTH
  canvas.height = STORY_HEIGHT
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('no 2d context')
  const pen: Pen = {
    ctx,
    c,
    text(s, x, y, size, { weight = 600, muted = false, max = INNER, align = 'left' } = {}) {
      ctx.font = `${weight} ${size}px ${c['--font-ui']}`
      ctx.fillStyle = muted ? c['--color-text-muted'] : c['--color-text']
      ctx.textAlign = align
      ctx.fillText(fit(ctx, s, max), x, y)
      ctx.textAlign = 'left'
    },
  }
  ctx.fillStyle = c['--color-surface']
  ctx.fillRect(0, 0, STORY_WIDTH, STORY_HEIGHT)
  pen.text(content.brand, PAD, 150, 40)
  pen.text(content.year, STORY_WIDTH - PAD, 150, 40, { weight: 400, muted: true, align: 'right' })
  DRAW[slide](pen, content)
}

const DRAW: Record<Slide, (pen: Pen, content: WrappedContent) => void> = {
  cover(pen, { year, cover, map }) {
    const { ctx, c } = pen
    pen.text(year, PAD - 10, 760, 300)
    pen.text(cover.title, PAD, 880, 72)
    pen.text(cover.line, PAD, 970, 48, { weight: 400, muted: true })
    // The year's network as a quiet silhouette below.
    const tracks = fitTracks(
      map.tracks.map((t) => thin(t, 1500)),
      { x: PAD, y: 1120, width: INNER, height: 600 },
    )
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    for (const px of tracks) stroke(ctx, px, c['--color-text-muted'], 6)
    pen.text(map.attribution, PAD, STORY_HEIGHT - 80, 26, { weight: 400, muted: true })
  },

  map(pen, { map }) {
    const { ctx, c } = pen
    pen.text(map.title, PAD, 330, 72)
    const panel = { x: PAD, y: 420, width: INNER, height: 1160 }
    ctx.fillStyle = c['--map-land']
    roundRect(ctx, panel.x, panel.y, panel.width, panel.height, 44)
    ctx.fill()
    const inset = 90
    const tracks = fitTracks(
      map.tracks.map((t) => thin(t, 1500)),
      { x: panel.x + inset, y: panel.y + inset, width: panel.width - 2 * inset, height: panel.height - 2 * inset },
    )
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    for (const px of tracks) stroke(ctx, px, c['--map-land'], 16)
    for (const px of tracks) stroke(ctx, px, c['--color-text'], 7)
    for (const px of tracks) {
      for (const p of [px[0], px[px.length - 1]]) {
        dot(ctx, p, 11, c['--color-text'])
        dot(ctx, p, 5, c['--color-surface'])
      }
    }
    pen.text(map.caption, PAD, 1680, 48, { weight: 400, muted: true })
    pen.text(map.attribution, PAD, STORY_HEIGHT - 80, 26, { weight: 400, muted: true })
  },

  numbers(pen, { numbers }) {
    pen.text(numbers.title, PAD, 330, 72)
    figures(pen, numbers.figures, 620, 300, 128)
  },

  favorites(pen, { favorites }) {
    const { ctx, c } = pen
    pen.text(favorites.title, PAD, 330, 72)
    let y = 560
    if (favorites.line) {
      const { line } = favorites
      pen.text(favorites.lineTitle, PAD, y, 40, { weight: 400, muted: true })
      ctx.font = `600 72px ${c['--font-ui']}`
      const label = fit(ctx, line.label, INNER - 120)
      const w = ctx.measureText(label).width + 150
      ctx.fillStyle = c['--color-surface-2']
      roundRect(ctx, PAD, y + 40, w, 120, 60)
      ctx.fill()
      dot(ctx, [PAD + 60, y + 100], 16, c[`--mode-${line.mode}`] ?? c['--color-text'])
      pen.text(label, PAD + 100, y + 126, 72)
      pen.text(line.caption, PAD, y + 240, 44, { weight: 400, muted: true })
      y += 460
    }
    labelled(pen, favorites.blocks, y, 260, 80)
  },

  rhythm(pen, { rhythm }) {
    const { ctx, c } = pen
    pen.text(rhythm.title, PAD, 330, 96)
    ctx.font = `400 40px ${c['--font-ui']}`
    wrapLines(ctx, rhythm.caption, INNER, 2).forEach((line, i) => pen.text(line, PAD, 410 + i * 54, 40, { weight: 400, muted: true }))
    // The day clock: midnight on top, clockwise; every ride a translucent arc.
    const cx = STORY_WIDTH / 2
    const cy = 980
    const r = 330
    ctx.lineCap = 'butt'
    ctx.strokeStyle = c['--color-surface-2']
    ctx.lineWidth = 44
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.stroke()
    const angle = (minute: number) => (minute / 1440) * Math.PI * 2 - Math.PI / 2
    ctx.strokeStyle = c['--color-text']
    ctx.globalAlpha = 0.28
    for (const arc of rhythm.arcs) {
      ctx.beginPath()
      ctx.arc(cx, cy, r, angle(arc.start), angle(arc.end))
      ctx.stroke()
    }
    ctx.globalAlpha = 1
    for (const [h, label] of [[0, '0'], [6, '6'], [12, '12'], [18, '18']] as const) {
      const a = angle(h * 60)
      pen.text(label, cx + Math.cos(a) * (r - 80), cy + Math.sin(a) * (r - 80) + 14, 40, { weight: 400, muted: true, align: 'center' })
    }
    figures(pen, rhythm.figures, 1560, 0, 80)
  },
}

/** Big figures stacked: value, then label in muted type below. */
function figures(pen: Pen, list: Figure[], top: number, step: number, size: number) {
  list.forEach((f, i) => {
    const y = top + i * step
    pen.text(f.value, PAD, y, size)
    pen.text(f.label, PAD, y + size * 0.55 + 20, 40, { weight: 400, muted: true })
  })
}

/** Label first (muted), the value below it: for things rather than numbers. */
function labelled(pen: Pen, list: Figure[], top: number, step: number, size: number) {
  list.forEach((f, i) => {
    const y = top + i * step
    pen.text(f.label, PAD, y, 40, { weight: 400, muted: true })
    pen.text(f.value, PAD, y + size + 20, size)
  })
}
