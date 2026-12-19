import type { DishItem, Restaurant } from '../api/restaurants'

export function formatCuisineLabel(value: string): string {
  const trimmed = value.trim().replace(/\s+/g, ' ')
  if (!trimmed) return ''
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1)
}

export function parseCuisines(raw: string | string[] | null | undefined): string[] {
  if (!raw) return []
  const parts = Array.isArray(raw) ? raw : raw.split(',')
  const seen = new Set<string>()
  const result: string[] = []

  for (const part of parts) {
    const formatted = formatCuisineLabel(part)
    if (!formatted) continue
    const key = formatted.toLowerCase()
    if (!seen.has(key)) {
      seen.add(key)
      result.push(formatted)
    }
  }

  return result
}

export function serializeCuisines(cuisines: string[]): string {
  return parseCuisines(cuisines).join(', ')
}

export function validateRestaurantName(value: string): string | null {
  const name = value.trim()
  if (name.length < 2) {
    return 'Restaurant name must contain at least 2 characters.'
  }
  if (!/[^\W_]/u.test(name) && !/\d/u.test(name)) {
    return 'Restaurant name must contain at least one letter or number.'
  }
  return null
}

export function computeRatingFromDishes(
  dishes: DishItem[],
  fallback: number | null = null
): number | null {
  const dishRatings = dishes
    .map((d) => d.rating)
    .filter((r): r is number => r !== null)

  if (dishRatings.length > 0) {
    const avg = dishRatings.reduce((sum, r) => sum + r, 0) / dishRatings.length
    return Math.round(avg)
  }

  return fallback
}

export function getRestaurantDisplayRating(restaurant: Restaurant): number | null {
  return computeRatingFromDishes(restaurant.dishes, restaurant.rating)
}