import { useState, type KeyboardEvent } from 'react'
import { parseCuisines } from '../utils/ratings'

interface CuisineInputProps {
  cuisines: string[]
  onChange: (next: string[]) => void
  id?: string
  placeholder?: string
}

export function CuisineInput({
  cuisines,
  onChange,
  id,
  placeholder = 'e.g. Italian, or Pizza, Kebab',
}: CuisineInputProps) {
  const [draft, setDraft] = useState('')

  const addFromDraft = () => {
    const added = parseCuisines(draft)
    if (added.length === 0) return
    onChange(parseCuisines([...cuisines, ...added]))
    setDraft('')
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      addFromDraft()
    }
  }

  const removeCuisine = (target: string) => {
    onChange(cuisines.filter((c) => c.toLowerCase() !== target.toLowerCase()))
  }

  return (
    <div style={{ display: 'grid', gap: '8px' }}>
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        <input
          id={id}
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          style={{ flex: '1 1 200px' }}
        />
        <button type="button" className="btn" onClick={addFromDraft}>
          + Add Cuisine
        </button>
      </div>

      {cuisines.length > 0 && (
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          {cuisines.map((item) => (
            <span
              key={item.toLowerCase()}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '0.82rem',
                padding: '3px 9px',
                borderRadius: '999px',
                border: '1px solid var(--border)',
                backgroundColor: 'var(--background)',
              }}
            >
              {item}
              <button
                type="button"
                onClick={() => removeCuisine(item)}
                aria-label={`Remove ${item}`}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--muted)',
                  cursor: 'pointer',
                  padding: 0,
                  lineHeight: 1,
                }}
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  )
}