import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import type { Restaurant } from '../api/restaurants'
import { getRestaurantDisplayRating, parseCuisines } from '../utils/ratings'
import { StarDisplay } from './StarRating'

interface RestaurantCardProps {
  restaurant: Restaurant
  busy: boolean
  onToggleFavorite: (restaurant: Restaurant) => void
  onDelete: (id: number) => Promise<boolean>
}

export function RestaurantCard({
  restaurant,
  busy,
  onToggleFavorite,
  onDelete,
}: RestaurantCardProps) {
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const deleteDialog = useRef<HTMLDialogElement>(null)

  const rating = getRestaurantDisplayRating(restaurant)
  const cuisines = parseCuisines(restaurant.cuisine)

  useEffect(() => {
    const dialog = deleteDialog.current
    if (!confirmingDelete || !dialog) return

    dialog.showModal()
    return () => {
      if (dialog.open) dialog.close()
    }
  }, [confirmingDelete])

  const handleConfirmDelete = async () => {
    await onDelete(restaurant.id)
    setConfirmingDelete(false)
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
          <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
            <Link className="restaurant-title-link" to={`/restaurants/${restaurant.id}`}>
              {restaurant.name}
            </Link>
          </h2>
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
          <Link className="btn" to={`/restaurants/${restaurant.id}/edit`}>
            Edit
          </Link>

          <button
            type="button"
            className="btn"
            disabled={busy}
            onClick={() => setConfirmingDelete(true)}
          >
            Delete
          </button>
        </div>
      </div>

      <dialog
        ref={deleteDialog}
        className="confirmation-dialog"
        aria-labelledby={`delete-title-${restaurant.id}`}
        onCancel={(event) => {
          event.preventDefault()
          setConfirmingDelete(false)
        }}
      >
        <h2 id={`delete-title-${restaurant.id}`}>Delete restaurant?</h2>
        <p>
          Are you sure you want to delete <strong>{restaurant.name}</strong>? This action cannot be
          undone.
        </p>
        <div className="confirmation-dialog-actions">
          <button
            type="button"
            className="btn"
            disabled={busy}
            onClick={() => setConfirmingDelete(false)}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-danger"
            disabled={busy}
            onClick={handleConfirmDelete}
          >
            {busy ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </dialog>
    </article>
  )
}