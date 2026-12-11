import { useEffect, useRef, useState } from 'react'
import { easeInOut } from '../lib/replay'
import { reducedMotion } from '../lib/motion'

/** A number counts up to `target` once when shown (0.9 s), then follows it directly. */
const DURATION_MS = 900

export function useCountUp(target: number): number {
  const [shown, setShown] = useState(() => (reducedMotion() ? target : 0))
  const done = useRef(reducedMotion())

  useEffect(() => {
    if (done.current) {
      setShown(target)
      return
    }
    let frame = 0
    const start = performance.now()
    const step = (now: number) => {
      const t = Math.min((now - start) / DURATION_MS, 1)
      setShown(target * easeInOut(t))
      if (t < 1) frame = requestAnimationFrame(step)
      else done.current = true
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [target])

  return shown
}
