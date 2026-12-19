import { useCallback, useEffect, useState } from 'react'
import { restaurantsApi, type Restaurant, type RestaurantUpdate } from '../api/restaurants'

interface UseRestaurantsOptions {
  favoritesOnly?: boolean
  search?: string
  refreshKey?: number
  onError: (message: string) => void
}

export function useRestaurants({
  favoritesOnly = false,
  search = '',
  refreshKey = 0,
  onError,
}: UseRestaurantsOptions) {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<number | null>(null)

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
          const message = err instanceof Error ? err.message : 'Failed to load restaurants'
          setError(message)
          onError(message)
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
  }, [favoritesOnly, onError, search, refreshKey])

  const toggleFavorite = useCallback(
    async (restaurant: Restaurant) => {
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
        const message = err instanceof Error ? err.message : 'Failed to update favorite'
        setError(message)
        onError(message)
      } finally {
        setBusyId(null)
      }
    },
    [favoritesOnly, onError]
  )

  const updateRestaurant = useCallback(
    async (id: number, payload: RestaurantUpdate): Promise<boolean> => {
      setBusyId(id)
      setError(null)
      try {
        const updated = await restaurantsApi.update(id, payload)
        setRestaurants((prev) => {
          const next = prev.map((item) => (item.id === updated.id ? updated : item))
          return favoritesOnly ? next.filter((item) => item.is_favorite) : next
        })
        return true
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Failed to update restaurant'
        setError(message)
        onError(message)
        return false
      } finally {
        setBusyId(null)
      }
    },
    [favoritesOnly, onError]
  )

  const deleteRestaurant = useCallback(async (id: number): Promise<boolean> => {
    setBusyId(id)
    setError(null)
    try {
      await restaurantsApi.remove(id)
      setRestaurants((prev) => prev.filter((item) => item.id !== id))
      return true
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to delete restaurant'
      setError(message)
      onError(message)
      return false
    } finally {
      setBusyId(null)
    }
  }, [onError])

  return {
    restaurants,
    loading,
    error,
    setError,
    busyId,
    toggleFavorite,
    updateRestaurant,
    deleteRestaurant,
  }
}