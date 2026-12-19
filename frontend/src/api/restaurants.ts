const API_BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000'

export interface DishItem {
  id?: number
  name: string
  rating: number | null
  comment: string
}

export interface Restaurant {
  id: number
  name: string
  cuisine: string
  rating: number | null
  is_favorite: boolean
  dishes: DishItem[]
}

export interface RestaurantCreate {
  name: string
  cuisine: string
  rating?: number | null
  is_favorite?: boolean
  dishes?: DishItem[]
}

export interface RestaurantUpdate {
  name?: string
  cuisine?: string
  rating?: number | null
  is_favorite?: boolean
  dishes?: DishItem[]
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...init?.headers,
      },
    })
  } catch {
    throw new Error('Unable to connect to the server. Please try again.')
  }

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`
    try {
      const errorBody = await response.json()
      if (typeof errorBody?.detail === 'string') {
        message = errorBody.detail
      } else if (Array.isArray(errorBody?.detail)) {
        message = errorBody.detail
          .map((item: { loc?: unknown[]; msg?: string }) => item.msg ?? 'Invalid value')
          .join('; ')
      }
    } catch {
      // Ignore JSON parse errors on non-JSON error responses
    }
    throw new Error(message)
  }

  if (response.status === 204) {
    return undefined as T
  }

  return response.json() as Promise<T>
}

export const restaurantsApi = {
  health: () => request<{ status: string; app: string }>('/api/health'),

  list: (params?: { favorite?: boolean; search?: string }) => {
    const query = new URLSearchParams()
    if (params?.favorite !== undefined) {
      query.set('favorite', String(params.favorite))
    }
    if (params?.search?.trim()) {
      query.set('search', params.search.trim())
    }
    const qs = query.toString()
    return request<Restaurant[]>(`/api/restaurants${qs ? `?${qs}` : ''}`)
  },

  get: (id: number) => request<Restaurant>(`/api/restaurants/${id}`),

  create: (payload: RestaurantCreate) =>
    request<Restaurant>('/api/restaurants', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  update: (id: number, payload: RestaurantUpdate) =>
    request<Restaurant>(`/api/restaurants/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  remove: (id: number) =>
    request<void>(`/api/restaurants/${id}`, {
      method: 'DELETE',
    }),
}