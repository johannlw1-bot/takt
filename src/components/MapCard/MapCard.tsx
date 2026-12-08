import type { ReactNode } from 'react'
import './MapCard.css'

/** A card holding the overview map. */
export function MapCard({ children }: { children: ReactNode }) {
  return <div className="map-card card">{children}</div>
}
