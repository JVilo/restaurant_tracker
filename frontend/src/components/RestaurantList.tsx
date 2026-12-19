import { useEffect, useMemo, useState } from 'react'
import type { NoticeType } from './StatusBanner'
import { useRestaurants } from '../hooks/useRestaurants'
import { getRestaurantDisplayRating, parseCuisines } from '../utils/ratings'
import { RestaurantCard } from './RestaurantCard'

interface RestaurantListProps {
  favoritesOnly?: boolean
  refreshKey?: number
  onNotice: (message: string, type?: NoticeType) => void
}

type SortBy = 'default' | 'rating-desc' | 'rating-asc' | 'name-asc'

export function RestaurantList({ favoritesOnly = false, refreshKey = 0, onNotice }: RestaurantListProps) {
  const [search, setSearch] = useState('')
  const [selectedCuisine, setSelectedCuisine] = useState('all')
  const [sortBy, setSortBy] = useState<SortBy>('default')

  const {
    restaurants,
    loading,
    error,
    busyId,
    toggleFavorite,
    updateRestaurant,
    deleteRestaurant,
  } = useRestaurants({ favoritesOnly, search, refreshKey, onError: onNotice })

  const cuisineOptions = useMemo(() => {
    const map = new Map<string, string>()
    for (const r of restaurants) {
      for (const cuisine of parseCuisines(r.cuisine)) {
        const key = cuisine.toLowerCase()
        if (!map.has(key)) {
          map.set(key, cuisine)
        }
      }
    }
    return Array.from(map.entries()).sort((a, b) => a[1].localeCompare(b[1]))
  }, [restaurants])

  useEffect(() => {
    if (selectedCuisine !== 'all' && !cuisineOptions.some(([key]) => key === selectedCuisine)) {
      setSelectedCuisine('all')
    }
  }, [cuisineOptions, selectedCuisine])

  const visibleRestaurants = useMemo(() => {
    const filtered =
      selectedCuisine === 'all'
        ? restaurants
        : restaurants.filter((r) =>
            parseCuisines(r.cuisine).some((c) => c.toLowerCase() === selectedCuisine)
          )

    const sorted = [...filtered]
    if (sortBy === 'rating-desc') {
      sorted.sort((a, b) => (getRestaurantDisplayRating(b) ?? -1) - (getRestaurantDisplayRating(a) ?? -1))
    } else if (sortBy === 'rating-asc') {
      sorted.sort((a, b) => (getRestaurantDisplayRating(a) ?? 99) - (getRestaurantDisplayRating(b) ?? 99))
    } else if (sortBy === 'name-asc') {
      sorted.sort((a, b) => a.name.localeCompare(b.name))
    }
    return sorted
  }, [restaurants, selectedCuisine, sortBy])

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
        {cuisineOptions.map(([key, label]) => (
          <button
            key={key}
            type="button"
            className={`btn ${selectedCuisine === key ? 'btn-primary' : ''}`}
            onClick={() => setSelectedCuisine(key)}
            style={{ padding: '5px 12px', fontSize: '0.85rem' }}
          >
            {label}
          </button>
        ))}
      </div>

      {loading && <p style={{ color: 'var(--muted)' }}>Loading restaurants...</p>}
      {!loading && !error && visibleRestaurants.length === 0 && (
        <div className="form-card" style={{ textAlign: 'center', color: 'var(--muted)' }}>
          No restaurants match this filter.
        </div>
      )}

      <div style={{ display: 'grid', gap: '14px' }}>
        {visibleRestaurants.map((restaurant) => (
          <RestaurantCard
            key={restaurant.id}
            restaurant={restaurant}
            busy={busyId === restaurant.id}
            onToggleFavorite={toggleFavorite}
            onUpdate={updateRestaurant}
            onDelete={deleteRestaurant}
            onValidationError={onNotice}
          />
        ))}
      </div>
    </div>
  )
}