import { VIENNA_UBAHN_LINES } from '../../data/viennaUbahn'
import { PinText, type ArtProps } from './artKit'
import { AUSTRIA_PATHS } from './austriaMap'

/** Nachtzug: moon, stars and a sleeper car on a black face. */
export function NightTrainArt({ c }: ArtProps) {
  return (
    <>
      <path d="M74 30a11 11 0 1 0 9 15 9 9 0 0 1-9-15z" fill={c.accent} />
      <g fill={c.ink}>
        <circle cx={40} cy={34} r={1.3} />
        <circle cx={52} cy={26} r={1} />
        <circle cx={34} cy={48} r={1} />
        {[34, 48, 62, 76].map((x) => (
          <rect key={x} x={x} y={64} width={9} height={5} rx={1.5} />
        ))}
      </g>
      <g fill="none" stroke={c.ink}>
        <rect x={28} y={60} width={64} height={26} rx={7} strokeWidth={2.4} />
        <path d="M28 72h64" strokeWidth={1.6} />
        <path d="M22 95h76" strokeWidth={1.6} strokeLinecap="round" />
        <circle cx={40} cy={89} r={3} fill={c.face} strokeWidth={2} />
        <circle cx={80} cy={89} r={3} fill={c.face} strokeWidth={2} />
      </g>
    </>
  )
}

/** Gipfelstürmer: mountains and a cable car cabin. */
export function SummitArt({ c }: ArtProps) {
  return (
    <>
      <path d="M22 86L46 54L56 66L70 46L98 86Z" fill="none" stroke={c.ink} strokeWidth={2.4} strokeLinejoin="round" />
      <path d="M64 54l6-8 6 8" fill={c.ink} opacity={0.9} />
      <path d="M24 36L96 26" stroke={c.ink} strokeWidth={1.4} />
      <path d="M58 31v6" stroke={c.ink} strokeWidth={1.6} />
      <rect x={51} y={37} width={14} height={11} rx={3} fill={c.accent} />
      <path d="M53 41h10" stroke={c.face} strokeWidth={1.4} />
    </>
  )
}

/** Grenzgänger: a globe on a shield. */
export function BorderArt({ c, pin }: ArtProps) {
  return (
    <>
      <g fill="none" stroke={c.ink}>
        <circle cx={60} cy={56} r={23} strokeWidth={2.2} />
        <ellipse cx={60} cy={56} rx={10} ry={23} strokeWidth={1.6} />
        <path d="M37 56h46M41 44h38M41 68h38" strokeWidth={1.4} />
      </g>
      <circle cx={72} cy={45} r={3.2} fill={c.accent} />
      <PinText x={60} y={96} size={8} spacing={2} fill={c.ink}>
        {pin}
      </PinText>
    </>
  )
}

/** Small mode glyphs around the octagon (train, tram, metro, bus, ferry, cable car). */
const GLYPHS = [
  'M-5 -4h10v7h-10z M-3 3l-1 3 M3 3l1 3',
  'M-6 -3h12v6h-12z',
  'M-4 -5h8v9h-8z',
  'M-6 -2l6 -4 6 4v5h-12z',
  'M-6 1q6 4 12 0 M-4 -4h8v5h-8z',
  'M0 -6v4 M-4 -2h8v7h-8z',
]
const SPOTS = [[60, 32], [84.2, 46], [84.2, 74], [60, 88], [35.8, 74], [35.8, 46]]

/** Alle Öffis: the six modes in a ring. */
export function AllModesArt({ c, status }: ArtProps) {
  const { current = 0, total = 6 } = status.progress ?? {}
  return (
    <>
      {SPOTS.map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`} fill="none" stroke={c.ink} strokeLinejoin="round" strokeLinecap="round">
          <circle r={10} strokeWidth={1.8} />
          <path d={GLYPHS[i]} strokeWidth={1.5} />
        </g>
      ))}
      <PinText x={60} y={65} size={15} fill={c.ink}>
        {current}/{total}
      </PinText>
      <circle cx={60} cy={73} r={1.8} fill={c.accent} />
    </>
  )
}

/** Bundesländer: Austria, the states you have been to filled in. */
export function StatesArt({ c, status }: ArtProps) {
  const visited = new Set(status.collected ?? [])
  const { current = 0, total = 9 } = status.progress ?? {}
  return (
    <>
      {AUSTRIA_PATHS.map((s) => (
        <path key={s.name} d={s.d} fill={visited.has(s.name) ? c.fill : 'none'} fillOpacity={0.85} stroke={c.ink} strokeWidth={0.9} strokeLinejoin="round" />
      ))}
      <PinText x={60} y={97} size={9} spacing={1.5} fill={c.ink}>
        {current} / {total}
      </PinText>
      <circle cx={60} cy={30} r={2} fill={c.accent} />
    </>
  )
}

/** U-Bahn Wien: the U and one dot per line, filled once ridden. */
export function UbahnArt({ c, status }: ArtProps) {
  const ridden = new Set(status.collected ?? [])
  const step = 12
  const x0 = 60 - ((VIENNA_UBAHN_LINES.length - 1) * step) / 2
  return (
    <>
      <rect x={45} y={30} width={30} height={30} rx={7} fill="none" stroke={c.ink} strokeWidth={2.4} />
      <PinText x={60} y={53} size={21} fill={c.ink}>
        U
      </PinText>
      <path d={`M${x0} 78h${(VIENNA_UBAHN_LINES.length - 1) * step}`} stroke={c.ink} strokeWidth={1.4} />
      {VIENNA_UBAHN_LINES.map((line, i) => (
        <circle key={line} cx={x0 + i * step} cy={78} r={3.5} fill={ridden.has(line) ? c.fill : c.face} stroke={c.ink} strokeWidth={1.5} />
      ))}
      <circle cx={60} cy={93} r={2} fill={c.accent} />
    </>
  )
}
