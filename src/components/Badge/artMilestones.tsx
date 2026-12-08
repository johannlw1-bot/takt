import { PinText, type ArtProps } from './artKit'

/** Erste Fahrt: a ticket, the words on an arc. */
export function FirstTripArt({ c, pin, uid }: ArtProps) {
  return (
    <>
      <path id={`${uid}-arc`} d="M24 60a36 36 0 0 1 72 0" fill="none" />
      <text fontSize={7.5} fontWeight={700} letterSpacing={2} fill={c.ink} opacity={0.7} style={{ fontFamily: 'var(--font-ui)' }}>
        <textPath href={`#${uid}-arc`} startOffset="50%" textAnchor="middle">
          {pin}
        </textPath>
      </text>
      <g transform="rotate(-12 60 66)" fill="none" stroke={c.ink}>
        <path d="M36 54h48v8a5 5 0 0 0 0 10v8H36v-8a5 5 0 0 0 0-10z" strokeWidth={2.4} strokeLinejoin="round" />
        <path d="M70 55v24" strokeWidth={1.6} strokeDasharray="2.5 2.5" />
        <path d="M42 62h20M42 68h14" strokeWidth={2} strokeLinecap="round" />
      </g>
      <circle cx={60} cy={96} r={2} fill={c.accent} />
    </>
  )
}

const LAUREL = [0, 1, 2, 3, 4, 5].map((i) => {
  const a = ((115 + i * 20) * Math.PI) / 180
  return { x: 60 + 34 * Math.cos(a), y: 60 + 34 * Math.sin(a), deg: 115 + i * 20 + 90 }
})

/** 1.000 km: laurel wreath. */
export function Km1000Art({ c, num, pin }: ArtProps) {
  return (
    <>
      {LAUREL.flatMap(({ x, y, deg }, i) => [
        <ellipse key={`l${i}`} cx={x} cy={y} rx={6.5} ry={2.8} transform={`rotate(${deg} ${x} ${y})`} fill={c.ink} opacity={0.85} />,
        <ellipse key={`r${i}`} cx={120 - x} cy={y} rx={6.5} ry={2.8} transform={`rotate(${-deg} ${120 - x} ${y})`} fill={c.ink} opacity={0.85} />,
      ])}
      <PinText x={60} y={66} size={20} spacing={-0.5} fill={c.ink}>
        {num(1000)}
      </PinText>
      <PinText x={60} y={80} size={8} spacing={2} fill={c.ink} opacity={0.7}>
        {pin}
      </PinText>
      <circle cx={60} cy={95} r={2} fill={c.accent} />
    </>
  )
}

/** 3.000 km: rails running to the horizon, on a black face. */
export function Km3000Art({ c, num, pin }: ArtProps) {
  const sleepers = [98, 89, 81, 74, 68]
  return (
    <>
      <PinText x={60} y={42} size={19} spacing={-0.5} fill={c.ink}>
        {num(3000)}
      </PinText>
      <PinText x={60} y={53} size={7} spacing={2} fill={c.ink} opacity={0.7}>
        {pin}
      </PinText>
      <circle cx={60} cy={62} r={2.6} fill={c.accent} />
      <g stroke={c.ink} strokeLinecap="round">
        <path d="M33 100L57 64M87 100L63 64" strokeWidth={2.2} />
        {sleepers.map((y) => {
          const half = 6 + ((y - 64) / 36) * 24
          return <path key={y} d={`M${60 - half} ${y}h${half * 2}`} strokeWidth={1.4} opacity={0.8} />
        })}
      </g>
    </>
  )
}

/** 10.000 km: a number in orbit. */
export function Km10000Art({ c, num, pin }: ArtProps) {
  return (
    <>
      <g transform="rotate(-18 60 60)">
        <ellipse cx={60} cy={60} rx={41} ry={15} fill="none" stroke={c.ink} strokeWidth={1.4} strokeDasharray="1 3.2" strokeLinecap="round" />
        <circle cx={95.5} cy={52.5} r={3.4} fill={c.accent} />
      </g>
      <PinText x={60} y={64} size={17} spacing={-0.5} fill={c.ink}>
        {num(10_000)}
      </PinText>
      <PinText x={60} y={77} size={8} spacing={2} fill={c.ink} opacity={0.7}>
        {pin}
      </PinText>
      <path d="M38 33l1.2 2.6 2.6 1.2-2.6 1.2-1.2 2.6-1.2-2.6-2.6-1.2 2.6-1.2zM84 86l1 2 2 1-2 1-1 2-1-2-2-1 2-1z" fill={c.ink} opacity={0.7} />
    </>
  )
}
