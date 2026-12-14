import { useState, type FormEvent } from 'react'
import { restaurantsApi, type DishItem, type Restaurant } from '../api/restaurants'

interface AddRestaurantFormProps {
  onAdded?: (restaurant: Restaurant) => void
}

interface StarRatingProps {
  value: number | null
  onChange: (value: number | null) => void
  label: string
}

function StarRating({ value, onChange, label }: StarRatingProps) {
  const [hover, setHover] = useState<number | null>(null)
  const activeValue = hover ?? value ?? 0

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap' }}>
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= activeValue
        return (
          <button
            key={star}
            type="button"
            onClick={() => onChange(star)}
            onMouseEnter={() => setHover(star)}
            onMouseLeave={() => setHover(null)}
            aria-label={`${label}: ${star} out of 5 stars`}
            style={{
              background: 'none',
              border: 'none',
              padding: '2px',
              cursor: 'pointer',
              fontSize: '1.4rem',
              lineHeight: 1,
              color: filled ? '#f59e0b' : 'var(--muted)',
            }}
          >
            {filled ? '★' : '☆'}
          </button>
        )
      })}

      {value !== null && (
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

export function AddRestaurantForm({ onAdded }: AddRestaurantFormProps) {
  const [name, setName] = useState('')
  const [cuisine, setCuisine] = useState('')
  const [location, setLocation] = useState('')
  const [rating, setRating] = useState<number | null>(null)
  const [notes, setNotes] = useState('')
  const [isFavorite, setIsFavorite] = useState(false)
  const [dishes, setDishes] = useState<DishItem[]>([])

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const handleAddDish = () => {
    setDishes((prev) => [...prev, { name: '', rating: null, comment: '' }])
  }

  const handleDishChange = <K extends keyof DishItem>(
    index: number,
    field: K,
    value: DishItem[K]
  ) => {
    setDishes((prev) =>
      prev.map((dish, i) => (i === index ? { ...dish, [field]: value } : dish))
    )
  }

  const handleRemoveDish = (index: number) => {
    setDishes((prev) => prev.filter((_, i) => i !== index))
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    setSuccess(false)

    const cleanedDishes = dishes
      .map((d) => ({
        name: d.name.trim(),
        rating: d.rating,
        comment: d.comment.trim(),
      }))
      .filter((d) => d.name.length > 0)

    try {
      const created = await restaurantsApi.create({
        name: name.trim(),
        cuisine: cuisine.trim(),
        location: location.trim(),
        rating,
        notes: notes.trim(),
        is_favorite: isFavorite,
        dishes: cleanedDishes,
      })

      setName('')
      setCuisine('')
      setLocation('')
      setRating(null)
      setNotes('')
      setIsFavorite(false)
      setDishes([])
      setSuccess(true)
      onAdded?.(created)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to add restaurant')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form className="form-card" onSubmit={handleSubmit}>
      <div style={{ display: 'grid', gap: '14px' }}>
        <div>
          <label htmlFor="name">Name *</label>
          <input
            id="name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Pasta Corner"
          />
        </div>

        <div>
          <label htmlFor="cuisine">Cuisine *</label>
          <input
            id="cuisine"
            type="text"
            required
            value={cuisine}
            onChange={(e) => setCuisine(e.target.value)}
            placeholder="e.g. Italian"
          />
        </div>

        <div>
          <label htmlFor="location">Location</label>
          <input
            id="location"
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="e.g. City Center"
          />
        </div>

        <div>
          <label>Overall Rating</label>
          <StarRating
            value={rating}
            onChange={setRating}
            label="Overall restaurant rating"
          />
        </div>

        <div
          style={{
            borderTop: '1px solid var(--border)',
            paddingTop: '14px',
            display: 'grid',
            gap: '10px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <label style={{ margin: 0 }}>Dishes You Ate</label>
            <button type="button" className="btn" onClick={handleAddDish}>
              + Add Dish
            </button>
          </div>

          {dishes.map((dish, index) => (
            <div
              key={index}
              style={{
                display: 'grid',
                gap: '8px',
                padding: '12px',
                borderRadius: '8px',
                border: '1px solid var(--border)',
                backgroundColor: 'var(--background)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  gap: '10px',
                }}
              >
                <input
                  type="text"
                  value={dish.name}
                  onChange={(e) => handleDishChange(index, 'name', e.target.value)}
                  placeholder={`Dish #${index + 1} name (e.g. Carbonara)`}
                  style={{ flex: '1 1 180px' }}
                />
                <StarRating
                  value={dish.rating}
                  onChange={(newRating) => handleDishChange(index, 'rating', newRating)}
                  label={`Dish ${index + 1} rating`}
                />
                <button
                  type="button"
                  className="btn"
                  onClick={() => handleRemoveDish(index)}
                  aria-label={`Remove dish ${index + 1}`}
                >
                  Remove
                </button>
              </div>

              <input
                type="text"
                value={dish.comment}
                onChange={(e) => handleDishChange(index, 'comment', e.target.value)}
                placeholder="Comment on this dish (e.g. Crispy crust, very fresh)"
              />
            </div>
          ))}
        </div>

        <div>
          <label htmlFor="notes">General Notes</label>
          <textarea
            id="notes"
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Atmosphere, service, would you return, etc."
          />
        </div>

        <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <input
            type="checkbox"
            checked={isFavorite}
            onChange={(e) => setIsFavorite(e.target.checked)}
          />
          Mark as favorite
        </label>

        {error && <p style={{ color: '#ef4444' }}>{error}</p>}
        {success && <p style={{ color: '#22c55e' }}>Restaurant added!</p>}

        <div>
          <button className="btn btn-primary" type="submit" disabled={submitting}>
            {submitting ? 'Saving...' : 'Add Restaurant'}
          </button>
        </div>
      </div>
    </form>
  )
}