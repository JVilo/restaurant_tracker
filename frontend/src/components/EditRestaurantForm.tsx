import { useState } from 'react'
import type { DishItem, Restaurant, RestaurantUpdate } from '../api/restaurants'
import { computeRatingFromDishes, parseCuisines, serializeCuisines, validateRestaurantName } from '../utils/ratings'
import { CuisineInput } from './CuisineInput'
import { StarRatingInput } from './StarRating'

interface EditRestaurantFormProps {
  restaurant: Restaurant
  busy: boolean
  onCancel: () => void
  onValidationError: (message: string) => void
  onSave: (id: number, payload: RestaurantUpdate) => Promise<boolean>
}

export function EditRestaurantForm({
  restaurant,
  busy,
  onCancel,
  onValidationError,
  onSave,
}: EditRestaurantFormProps) {
  const [name, setName] = useState(restaurant.name)
  const [cuisines, setCuisines] = useState<string[]>(() => parseCuisines(restaurant.cuisine))
  const [dishes, setDishes] = useState<DishItem[]>(() =>
    restaurant.dishes.map((d) => ({
      id: d.id,
      name: d.name,
      rating: d.rating,
      comment: d.comment,
    }))
  )

  const handleDishChange = <K extends keyof DishItem>(
    index: number,
    field: K,
    value: DishItem[K]
  ) => {
    setDishes((prev) => prev.map((d, i) => (i === index ? { ...d, [field]: value } : d)))
  }

  const handleSubmit = async () => {
    const trimmedName = name.trim()
    const serializedCuisine = serializeCuisines(cuisines)

    const nameError = validateRestaurantName(trimmedName)
    if (nameError) {
      onValidationError(nameError)
      return
    }

    const cleanedDishes = dishes
      .map((d) => ({
        name: d.name.trim(),
        rating: d.rating,
        comment: d.comment.trim(),
      }))
      .filter((d) => d.name.length > 0)

    const ok = await onSave(restaurant.id, {
      name: trimmedName,
      cuisine: serializedCuisine,
      rating: computeRatingFromDishes(cleanedDishes, null),
      dishes: cleanedDishes,
    })

    if (ok) {
      onCancel()
    }
  }

  return (
    <div style={{ borderTop: '1px solid var(--border)', paddingTop: '12px', display: 'grid', gap: '10px' }}>
      <div style={{ display: 'grid', gap: '8px' }}>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Restaurant name"
        />
        <CuisineInput
          cuisines={cuisines}
          onChange={setCuisines}
          placeholder="Add cuisine (e.g. Italian, Pizza, Kebab)"
        />
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <strong style={{ fontSize: '0.875rem', color: 'var(--muted)' }}>Dishes</strong>
        <button
          type="button"
          className="btn"
          onClick={() => setDishes((prev) => [...prev, { name: '', rating: null, comment: '' }])}
        >
          + Add Dish
        </button>
      </div>

      {dishes.map((dish, index) => (
        <div
          key={dish.id ?? `draft-${index}`}
          style={{
            display: 'grid',
            gap: '8px',
            padding: '10px',
            borderRadius: '8px',
            border: '1px solid var(--border)',
            backgroundColor: 'var(--background)',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
            <input
              type="text"
              value={dish.name}
              onChange={(e) => handleDishChange(index, 'name', e.target.value)}
              placeholder={`Dish #${index + 1} name`}
              style={{ flex: '1 1 160px' }}
            />
            <StarRatingInput
              value={dish.rating}
              onChange={(val) => handleDishChange(index, 'rating', val)}
              label={`Edit dish ${index + 1} rating`}
              size="sm"
            />
            <button
              type="button"
              className="btn"
              onClick={() => setDishes((prev) => prev.filter((_, i) => i !== index))}
            >
              Remove
            </button>
          </div>
          <input
            type="text"
            value={dish.comment}
            onChange={(e) => handleDishChange(index, 'comment', e.target.value)}
            placeholder="Dish comment"
          />
        </div>
      ))}

      <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
        <button type="button" className="btn" onClick={onCancel}>
          Cancel
        </button>
        <button type="button" className="btn btn-primary" disabled={busy} onClick={handleSubmit}>
          {busy ? 'Saving...' : 'Save Changes'}
        </button>
      </div>
    </div>
  )
}