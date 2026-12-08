import type { ReactNode } from 'react'
import './ProgressRing.css'

interface ProgressRingProps {
  /** 0–1 */
  progress: number
  size?: number
  stroke?: number
  label: string
  children: ReactNode
}

/** A thin ring around a value; the filled arc starts at the top and runs clockwise. */
export function ProgressRing({ progress, size = 184, stroke = 6, label, children }: ProgressRingProps) {
  const r = (size - stroke) / 2
  const circumference = 2 * Math.PI * r
  const clamped = Math.min(Math.max(progress, 0), 1)
  return (
    <div className="progress-ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label}>
        <circle className="progress-ring__track" cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} />
        <circle
          className="progress-ring__value"
          cx={size / 2}
          cy={size / 2}
          r={r}
          strokeWidth={stroke}
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - clamped)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <div className="progress-ring__center">{children}</div>
    </div>
  )
}
