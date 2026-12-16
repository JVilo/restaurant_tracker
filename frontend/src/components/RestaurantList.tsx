import { useEffect, useMemo, useState } from 'react'
import { restaurantsApi, type DishItem, type Restaurant } from '../api/restaurants'

interface RestaurantListProps {
  favoritesOnly?: boolean
  refreshKey?: number
}

interface EditDraft {
  name: string
  cuisine: string
  is_favorite: boolean
  dishes: DishItem[]
}

type SortBy = 'default' | 'rating-desc' | 'rating-asc' | 'name-asc'

function renderStars(rating: number | null) {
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

function StarPicker({
  value,
  onChange,
  label,
}: {
  value: number | null
  onChange: (value: number | null) => void
  label: string
}) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = value !== null && star <= value
        return (
          <button
            key={star}
            type="button"
            onClick={() => onChange(value === star ? null : star)}
            aria-label={`${label}: ${star} out of 5 stars`}
            style={{
              background: 'none',
              border: 'none',
              padding: '2px',
              cursor: 'pointer',
              fontSize: '1.15rem',
              lineHeight: 1,
              color: filled ? '#f59e0b' : 'var(--muted)',
            }}
          >
            {filled ? '★' : '☆'}
          </button>
        )
      })}
    </div>
  )
}

function formatCuisineLabel(value: string) {
  const trimmed = value.trim()
  if (!trimmed) return ''
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1)
}

function computeRatingFromDishes(dishes: DishItem[], fallback: number | null = null): number | null {
  const dishRatings = dishes
    .map((d) => d.rating)
    .filter((r): r is number => r !== null)

  if (dishRatings.length > 0) {
    const avg = dishRatings.reduce((sum, r) => sum + r, 0) / dishRatings.length
    return Math.round(avg)
  }

  return fallback
}

export function RestaurantList({ favoritesOnly = false, refreshKey = 0 }: RestaurantListProps) {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([])
  const [search, setSearch] = useState('')
  const [selectedCuisine, setSelectedCuisine] = useState<string>('all')
  const [sortBy, setSortBy] = useState<SortBy>('default')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<number | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null)

  const [editingId, setEditingId] = useState<number | null>(null)
  const [editDraft, setEditDraft] = useState<EditDraft | null>(null)

  useEffect(() => {
    let active = true

    async function load() {
      setLoading(true)
      setError(null)
      try {
        const data = await restaurantsApi.list({
          favorite: favoritesOnly ? true : undefined,
          search,
        })
        if (active) {
          setRestaurants(data)
        }
      } catch (err: unknown) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Failed to load restaurants')
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    load()
    return () => {
      active = false
    }
  }, [favoritesOnly, search, refreshKey])

  const cuisineOptions = useMemo(() => {
    const map = new Map<string, string>()
    for (const r of restaurants) {
      const cleaned = r.cuisine.trim()
      if (!cleaned) continue
      const key = cleaned.toLowerCase()
      if (!map.has(key)) {
        map.set(key, formatCuisineLabel(cleaned))
      }
    }
    return Array.from(map.entries()).sort((a, b) => a[1].localeCompare(b[1]))
  }, [restaurants])

  useEffect(() => {
    if (
      selectedCuisine !== 'all' &&
      !cuisineOptions.some(([key]) => key === selectedCuisine)
    ) {
      setSelectedCuisine('all')
    }
  }, [cuisineOptions, selectedCuisine])

  const visibleRestaurants = useMemo(() => {
    const filtered =
      selectedCuisine === 'all'
        ? restaurants
        : restaurants.filter((r) => r.cuisine.trim().toLowerCase() === selectedCuisine)

    const sorted = [...filtered]
    if (sortBy === 'rating-desc') {
      sorted.sort(
        (a, b) =>
          (computeRatingFromDishes(b.dishes, b.rating) ?? -1) -
          (computeRatingFromDishes(a.dishes, a.rating) ?? -1)
      )
    } else if (sortBy === 'rating-asc') {
      sorted.sort(
        (a, b) =>
          (computeRatingFromDishes(a.dishes, a.rating) ?? 99) -
          (computeRatingFromDishes(b.dishes, b.rating) ?? 99)
      )
    } else if (sortBy === 'name-asc') {
      sorted.sort((a, b) => a.name.localeCompare(b.name))
    }
    return sorted
  }, [restaurants, selectedCuisine, sortBy])

  const handleToggleFavorite = async (restaurant: Restaurant) => {
    setBusyId(restaurant.id)
    setError(null)
    try {
      const updated = await restaurantsApi.update(restaurant.id, {
        is_favorite: !restaurant.is_favorite,
      })
      setRestaurants((prev) => {
        const next = prev.map((item) => (item.id === updated.id ? updated : item))
        return favoritesOnly ? next.filter((item) => item.is_favorite) : next
      })
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to update favorite')
    } finally {
      setBusyId(null)
    }
  }

  const handleDelete = async (id: number) => {
    setBusyId(id)
    setError(null)
    try {
      await restaurantsApi.remove(id)
      setRestaurants((prev) => prev.filter((item) => item.id !== id))
      setConfirmDeleteId((current) => (current === id ? null : current))
      if (editingId === id) {
        setEditingId(null)
        setEditDraft(null)
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to delete restaurant')
    } finally {
      setBusyId(null)
    }
  }

  const startEditing = (restaurant: Restaurant) => {
    setConfirmDeleteId(null)
    setEditingId(restaurant.id)
    setEditDraft({
      name: restaurant.name,
      cuisine: restaurant.cuisine,
      is_favorite: restaurant.is_favorite,
      dishes: restaurant.dishes.map((d) => ({
        id: d.id,
        name: d.name,
        rating: d.rating,
        comment: d.comment,
      })),
    })
  }

  const cancelEditing = () => {
    setEditingId(null)
    setEditDraft(null)
  }

  const handleAddDraftDish = () => {
    setEditDraft((prev) =>
      prev
        ? {
            ...prev,
            dishes: [...prev.dishes, { name: '', rating: null, comment: '' }],
          }
        : prev
    )
  }

  const handleDraftDishChange = <K extends keyof DishItem>(
    index: number,
    field: K,
    value: DishItem[K]
  ) => {
    setEditDraft((prev) => {
      if (!prev) return prev
      return {
        ...prev,
        dishes: prev.dishes.map((dish, i) => (i === index ? { ...dish, [field]: value } : dish)),
      }
    })
  }

  const handleRemoveDraftDish = (index: number) => {
    setEditDraft((prev) => {
      if (!prev) return prev
      return {
        ...prev,
        dishes: prev.dishes.filter((_, i) => i !== index),
      }
    })
  }

  const handleSaveEdit = async (id: number) => {
    if (!editDraft) return
    const trimmedName = editDraft.name.trim()
    const trimmedCuisine = editDraft.cuisine.trim()

    if (!trimmedName || !trimmedCuisine) {
      setError('Name and cuisine are required.')
      return
    }

    const cleanedDishes = editDraft.dishes
      .map((d) => ({
        name: d.name.trim(),
        rating: d.rating,
        comment: d.comment.trim(),
      }))
      .filter((d) => d.name.length > 0)

    const nextRating = computeRatingFromDishes(cleanedDishes, null)

    setBusyId(id)
    setError(null)
    try {
      const updated = await restaurantsApi.update(id, {
        name: trimmedName,
        cuisine: trimmedCuisine,
        is_favorite: editDraft.is_favorite,
        rating: nextRating,
        dishes: cleanedDishes,
      })

      setRestaurants((prev) => {
        const next = prev.map((item) => (item.id === updated.id ? updated : item))
        return favoritesOnly ? next.filter((item) => item.is_favorite) : next
      })
      setEditingId(null)
      setEditDraft(null)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to update restaurant')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div style={{ display: 'grid', gap: '16px' }}>
      <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name or cuisine..."
          aria-label="Search restaurants"
          style={{
            flex: '1 1 240px',
            padding: '9px 12px',
            borderRadius: '8px',
            border: '1px solid var(--border)',
            backgroundColor: 'var(--background)',
            color: 'var(--foreground)',
            fontFamily: 'inherit',
            fontSize: '0.95rem',
          }}
        />

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as SortBy)}
          aria-label="Sort restaurants"
          style={{
            padding: '9px 12px',
            borderRadius: '8px',
            border: '1px solid var(--border)',
            backgroundColor: 'var(--background)',
            color: 'var(--foreground)',
            fontFamily: 'inherit',
            fontSize: '0.9rem',
          }}
        >
          <option value="default">Sort: Default</option>
          <option value="rating-desc">Rating: High to Low</option>
          <option value="rating-asc">Rating: Low to High</option>
          <option value="name-asc">Name: A–Z</option>
        </select>

        {search && (
          <button type="button" className="btn" onClick={() => setSearch('')}>
            Clear
          </button>
        )}
      </div>

      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
        <button
          type="button"
          className={`btn ${selectedCuisine === 'all' ? 'btn-primary' : ''}`}
          onClick={() => setSelectedCuisine('all')}
          style={{ padding: '5px 12px', fontSize: '0.85rem' }}
        >
          All
        </button>

        {cuisineOptions.map(([key, label]) => {
          const active = selectedCuisine === key
          return (
            <button
              key={key}
              type="button"
              className={`btn ${active ? 'btn-primary' : ''}`}
              onClick={() => setSelectedCuisine(key)}
              style={{ padding: '5px 12px', fontSize: '0.85rem' }}
            >
              {label}
            </button>
          )
        })}
      </div>

      {loading && <p style={{ color: 'var(--muted)' }}>Loading restaurants...</p>}
      {error && <p style={{ color: '#ef4444' }}>{error}</p>}

      {!loading && !error && visibleRestaurants.length === 0 && (
        <div className="form-card" style={{ textAlign: 'center', color: 'var(--muted)' }}>
          {favoritesOnly
            ? 'No favorite restaurants match this filter.'
            : 'No restaurants match this filter.'}
        </div>
      )}

      <div style={{ display: 'grid', gap: '14px' }}>
        {visibleRestaurants.map((restaurant) => {
          const isConfirming = confirmDeleteId === restaurant.id
          const isEditing = editingId === restaurant.id && editDraft !== null
          const dishRating = computeRatingFromDishes(restaurant.dishes, restaurant.rating)

          return (
            <article
              key={restaurant.id}
              className="form-card"
              style={{ display: 'grid', gap: '12px' }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  gap: '12px',
                  flexWrap: 'wrap',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <h2 style={{ margin: 0, fontSize: '1.15rem' }}>{restaurant.name}</h2>
                    <span
                      style={{
                        fontSize: '0.8rem',
                        padding: '2px 8px',
                        borderRadius: '999px',
                        border: '1px solid var(--border)',
                        color: 'var(--muted)',
                      }}
                    >
                      {restaurant.cuisine}
                    </span>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  {renderStars(dishRating)}
                  <button
                    type="button"
                    className="btn"
                    disabled={busyId === restaurant.id}
                    onClick={() => handleToggleFavorite(restaurant)}
                  >
                    {restaurant.is_favorite ? '★ Favorited' : '☆ Favorite'}
                  </button>

                  <button
                    type="button"
                    className="btn"
                    disabled={busyId === restaurant.id}
                    onClick={() => (isEditing ? cancelEditing() : startEditing(restaurant))}
                  >
                    {isEditing ? 'Close Edit' : 'Edit'}
                  </button>

                  {!isConfirming ? (
                    <button
                      type="button"
                      className="btn"
                      disabled={busyId === restaurant.id}
                      onClick={() => setConfirmDeleteId(restaurant.id)}
                    >
                      Delete
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="btn"
                        disabled={busyId === restaurant.id}
                        onClick={() => handleDelete(restaurant.id)}
                        style={{
                          borderColor: '#ef4444',
                          color: '#ef4444',
                        }}
                      >
                        {busyId === restaurant.id ? 'Deleting...' : `Delete "${restaurant.name}"?`}
                      </button>
                      <button
                        type="button"
                        className="btn"
                        disabled={busyId === restaurant.id}
                        onClick={() => setConfirmDeleteId(null)}
                      >
                        Cancel
                      </button>
                    </>
                  )}
                </div>
              </div>

              {isEditing && (
                <div
                  style={{
                    borderTop: '1px solid var(--border)',
                    paddingTop: '12px',
                    display: 'grid',
                    gap: '12px',
                  }}
                >
                  <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                    <input
                      type="text"
                      value={editDraft.name}
                      onChange={(e) =>
                        setEditDraft((prev) => (prev ? { ...prev, name: e.target.value } : prev))
                      }
                      placeholder="Restaurant name"
                      aria-label="Edit restaurant name"
                      style={{
                        flex: '1 1 180px',
                        padding: '8px 10px',
                        borderRadius: '8px',
                        border: '1px solid var(--border)',
                        backgroundColor: 'var(--background)',
                        color: 'var(--foreground)',
                      }}
                    />
                    <input
                      type="text"
                      value={editDraft.cuisine}
                      onChange={(e) =>
                        setEditDraft((prev) => (prev ? { ...prev, cuisine: e.target.value } : prev))
                      }
                      placeholder="Cuisine"
                      aria-label="Edit restaurant cuisine"
                      style={{
                        flex: '1 1 140px',
                        padding: '8px 10px',
                        borderRadius: '8px',
                        border: '1px solid var(--border)',
                        backgroundColor: 'var(--background)',
                        color: 'var(--foreground)',
                      }}
                    />
                  </div>

                  <div style={{ display: 'grid', gap: '8px' }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <strong style={{ fontSize: '0.875rem', color: 'var(--muted)' }}>
                        Dishes
                      </strong>
                      <button
                        type="button"
                        className="btn"
                        onClick={handleAddDraftDish}
                        style={{ padding: '4px 10px', fontSize: '0.85rem' }}
                      >
                        + Add Dish
                      </button>
                    </div>

                    {editDraft.dishes.map((dish, index) => (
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
                        <div
                          style={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            alignItems: 'center',
                            gap: '8px',
                          }}
                        >
                          <input
                            type="text"
                            value={dish.name}
                            onChange={(e) => handleDraftDishChange(index, 'name', e.target.value)}
                            placeholder={`Dish #${index + 1} name`}
                            style={{
                              flex: '1 1 160px',
                              padding: '7px 10px',
                              borderRadius: '8px',
                              border: '1px solid var(--border)',
                              backgroundColor: 'var(--card, var(--background))',
                              color: 'var(--foreground)',
                            }}
                          />
                          <StarPicker
                            value={dish.rating}
                            onChange={(val) => handleDraftDishChange(index, 'rating', val)}
                            label={`Edit dish ${index + 1} rating`}
                          />
                          <button
                            type="button"
                            className="btn"
                            onClick={() => handleRemoveDraftDish(index)}
                            style={{ padding: '4px 10px', fontSize: '0.8rem' }}
                          >
                            Remove
                          </button>
                        </div>

                        <input
                          type="text"
                          value={dish.comment}
                          onChange={(e) => handleDraftDishChange(index, 'comment', e.target.value)}
                          placeholder="Dish comment"
                          style={{
                            padding: '7px 10px',
                            borderRadius: '8px',
                            border: '1px solid var(--border)',
                            backgroundColor: 'var(--card, var(--background))',
                            color: 'var(--foreground)',
                          }}
                        />
                      </div>
                    ))}
                  </div>

                  <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                    <button
                      type="button"
                      className="btn"
                      disabled={busyId === restaurant.id}
                      onClick={cancelEditing}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={busyId === restaurant.id}
                      onClick={() => handleSaveEdit(restaurant.id)}
                    >
                      {busyId === restaurant.id ? 'Saving...' : 'Save Changes'}
                    </button>
                  </div>
                </div>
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
                          {renderStars(dish.rating)}
                        </div>
                        {dish.comment && (
                          <span style={{ fontSize: '0.875rem', color: 'var(--muted)' }}>
                            {dish.comment}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </article>
          )
        })}
      </div>
    </div>
  )
}