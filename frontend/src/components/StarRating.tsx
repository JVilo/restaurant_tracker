import { useState } from 'react'

export function StarDisplay({ rating }: { rating: number | null }) {
  if (rating === null) {
    return <span style={{ color: 'var(--muted)', fontSize: '0.875rem' }}>No rating</span>
  }

  return (
    <span aria-label={`${rating} out of 5 stars`} style={{ color: '#f59e0b', letterSpacing: '1px' }}>
      {'★'.repeat(rating)}
      <span style={{ color: 'var(--muted)' }}>{'☆'.repeat(5 - rating)}</span>
    </span>
  )
}

interface StarRatingInputProps {
  value: number | null
  onChange: (value: number | null) => void
  label: string
  size?: 'sm' | 'md'
  showClear?: boolean
}

export function StarRatingInput({
  value,
  onChange,
  label,
  size = 'md',
  showClear = false,
}: StarRatingInputProps) {
  const [hover, setHover] = useState<number | null>(null)
  const activeValue = hover ?? value ?? 0
  const fontSize = size === 'sm' ? '1.15rem' : '1.4rem'

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap' }}>
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= activeValue
        return (
          <button
            key={star}
            type="button"
            onClick={() => onChange(showClear ? star : value === star ? null : star)}
            onMouseEnter={() => setHover(star)}
            onMouseLeave={() => setHover(null)}
            aria-label={`${label}: ${star} out of 5 stars`}
            style={{
              background: 'none',
              border: 'none',
              padding: '2px',
              cursor: 'pointer',
              fontSize,
              lineHeight: 1,
              color: filled ? '#f59e0b' : 'var(--muted)',
            }}
          >
            {filled ? '★' : '☆'}
          </button>
        )
      })}

      {showClear && value !== null && (
        <button
          type="button"
          className="btn"
          style={{ padding: '4px 10px', fontSize: '0.8rem', marginLeft: '6px' }}
          onClick={() => {
            onChange(null)
            setHover(null)
          }}
        >
          Clear
        </button>
      )}
    </div>
  )
}