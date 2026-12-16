import { useState } from 'react'
import type { Restaurant, RestaurantUpdate } from '../api/restaurants'
import { getRestaurantDisplayRating, parseCuisines } from '../utils/ratings'
import { EditRestaurantForm } from './EditRestaurantForm'
import { StarDisplay } from './StarRating'

interface RestaurantCardProps {
  restaurant: Restaurant
  busy: boolean
  onToggleFavorite: (restaurant: Restaurant) => void
  onUpdate: (id: number, payload: RestaurantUpdate) => Promise<boolean>
  onDelete: (id: number) => Promise<boolean>
  onValidationError: (message: string) => void
}

export function RestaurantCard({
  restaurant,
  busy,
  onToggleFavorite,
  onUpdate,
  onDelete,
  onValidationError,
}: RestaurantCardProps) {
  const [editing, setEditing] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)

  const rating = getRestaurantDisplayRating(restaurant)
  const cuisines = parseCuisines(restaurant.cuisine)

  const handleConfirmDelete = async () => {
    const ok = await onDelete(restaurant.id)
    if (ok) {
      setConfirmingDelete(false)
      setEditing(false)
    }
  }

  return (
    <article className="form-card" style={{ display: 'grid', gap: '12px' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: '12px',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <h2 style={{ margin: 0, fontSize: '1.15rem' }}>{restaurant.name}</h2>
          {cuisines.map((cuisine) => (
            <span
              key={cuisine.toLowerCase()}
              style={{
                fontSize: '0.8rem',
                padding: '2px 8px',
                borderRadius: '999px',
                border: '1px solid var(--border)',
                color: 'var(--muted)',
              }}
            >
              {cuisine}
            </span>
          ))}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <StarDisplay rating={rating} />
          <button
            type="button"
            className="btn"
            disabled={busy}
            onClick={() => onToggleFavorite(restaurant)}
          >
            {restaurant.is_favorite ? '★ Favorited' : '☆ Favorite'}
          </button>
          <button
            type="button"
            className="btn"
            disabled={busy}
            onClick={() => {
              setConfirmingDelete(false)
              setEditing((prev) => !prev)
            }}
          >
            {editing ? 'Close Edit' : 'Edit'}
          </button>

          {!confirmingDelete ? (
            <button
              type="button"
              className="btn"
              disabled={busy}
              onClick={() => setConfirmingDelete(true)}
            >
              Delete
            </button>
          ) : (
            <>
              <button
                type="button"
                className="btn"
                disabled={busy}
                onClick={handleConfirmDelete}
                style={{ borderColor: '#ef4444', color: '#ef4444' }}
              >
                {busy ? 'Deleting...' : `Delete "${restaurant.name}"?`}
              </button>
              <button
                type="button"
                className="btn"
                disabled={busy}
                onClick={() => setConfirmingDelete(false)}
              >
                Cancel
              </button>
            </>
          )}
        </div>
      </div>

      {editing && (
        <EditRestaurantForm
          restaurant={restaurant}
          busy={busy}
          onCancel={() => setEditing(false)}
          onValidationError={onValidationError}
          onSave={onUpdate}
        />
      )}

      {restaurant.dishes.length > 0 && (
        <div
          style={{
            borderTop: '1px solid var(--border)',
            paddingTop: '10px',
            display: 'grid',
            gap: '8px',
          }}
        >
          <strong style={{ fontSize: '0.875rem', color: 'var(--muted)' }}>Dishes</strong>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: '6px' }}>
            {restaurant.dishes.map((dish) => (
              <li
                key={dish.id ?? dish.name}
                style={{
                  padding: '8px 10px',
                  borderRadius: '8px',
                  border: '1px solid var(--border)',
                  backgroundColor: 'var(--background)',
                  display: 'grid',
                  gap: '4px',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '8px',
                  }}
                >
                  <span style={{ fontWeight: 500 }}>{dish.name}</span>
                  <StarDisplay rating={dish.rating} />
                </div>
                {dish.comment && (
                  <span style={{ fontSize: '0.875rem', color: 'var(--muted)' }}>{dish.comment}</span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </article>
  )
}