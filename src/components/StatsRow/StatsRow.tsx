import './StatsRow.css'

export interface StatItem {
  label: string
  value: string
}

/** Key figures side by side: large value, small label below. */
export function StatsRow({ items, label, columns }: { items: StatItem[]; label?: string; columns?: number }) {
  return (
    <dl
      className={`stats-row${columns ? ' stats-row--grid' : ''}`}
      style={columns ? ({ '--stats-columns': columns } as React.CSSProperties) : undefined}
      aria-label={label}
    >
      {items.map((item) => (
        <div key={item.label} className="stats-row__item">
          <dt className="stats-row__label">{item.label}</dt>
          <dd className="stats-row__value">{item.value}</dd>
        </div>
      ))}
    </dl>
  )
}
