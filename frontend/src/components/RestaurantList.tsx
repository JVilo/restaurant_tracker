import { useEffect, useMemo, useState } from 'react'
import { restaurantsApi, type Restaurant } from '../api/restaurants'

interface RestaurantListProps {
  favoritesOnly?: boolean
  refreshKey?: number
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

function formatCuisineLabel(value: string) {
  const trimmed = value.trim()
  if (!trimmed) return ''
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1)
}

function getDishBasedRating(restaurant: Restaurant): number | null {
  const dishRatings = restaurant.dishes
    .map((d) => d.rating)
    .filter((r): r is number => r !== null)

  if (dishRatings.length > 0) {
    const avg = dishRatings.reduce((sum, r) => sum + r, 0) / dishRatings.length
    return Math.round(avg)
  }

  return restaurant.rating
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
        (a, b) => (getDishBasedRating(b) ?? -1) - (getDishBasedRating(a) ?? -1)
      )
    } else if (sortBy === 'rating-asc') {
      sorted.sort(
        (a, b) => (getDishBasedRating(a) ?? 99) - (getDishBasedRating(b) ?? 99)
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
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to delete restaurant')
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
          const dishRating = getDishBasedRating(restaurant)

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