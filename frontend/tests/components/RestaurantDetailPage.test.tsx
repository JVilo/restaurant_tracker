import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { restaurantsApi, type Restaurant } from '../../src/api/restaurants'
import { RestaurantDetailPage } from '../../src/components/RestaurantDetailPage'

vi.mock('../../src/api/restaurants', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/api/restaurants')>()
  return {
    ...actual,
    restaurantsApi: {
      ...actual.restaurantsApi,
      get: vi.fn(),
      update: vi.fn(),
    },
  }
})

const restaurant: Restaurant = {
  id: 12,
  name: 'Noodle House',
  cuisine: 'Japanese',
  rating: 5,
  is_favorite: false,
  dishes: [{ id: 4, name: 'Miso ramen', rating: 5, comment: 'Rich broth' }],
}

describe('RestaurantDetailPage', () => {
  beforeEach(() => {
    vi.mocked(restaurantsApi.get).mockReset()
    vi.mocked(restaurantsApi.update).mockReset()
  })

  it('loads restaurant dishes and their ratings and comments', async () => {
    vi.mocked(restaurantsApi.get).mockResolvedValue(restaurant)
    render(
      <MemoryRouter initialEntries={['/restaurants/12']}>
        <Routes>
          <Route
            path="/restaurants/:restaurantId"
            element={<RestaurantDetailPage onError={vi.fn()} onSaved={vi.fn()} />}
          />
        </Routes>
      </MemoryRouter>
    )

    expect(await screen.findByRole('heading', { name: 'Noodle House' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Miso ramen' })).toBeInTheDocument()
    expect(screen.getByText('Rich broth')).toBeInTheDocument()
    expect(screen.getAllByLabelText('5 out of 5 stars')).toHaveLength(2)
  })

  it('saves edits and stays on the detail page', async () => {
    const user = userEvent.setup()
    const updatedRestaurant = { ...restaurant, name: 'Updated Noodle House' }
    vi.mocked(restaurantsApi.get).mockResolvedValue(restaurant)
    vi.mocked(restaurantsApi.update).mockResolvedValue(updatedRestaurant)
    const onSaved = vi.fn()

    render(
      <MemoryRouter initialEntries={['/restaurants/12/edit']}>
        <Routes>
          <Route
            path="/restaurants/:restaurantId"
            element={<RestaurantDetailPage onError={vi.fn()} onSaved={onSaved} />}
          />
          <Route
            path="/restaurants/:restaurantId/edit"
            element={<RestaurantDetailPage onError={vi.fn()} onSaved={onSaved} />}
          />
        </Routes>
      </MemoryRouter>
    )

    const nameInput = await screen.findByPlaceholderText('Restaurant name')
    await user.clear(nameInput)
    await user.type(nameInput, 'Updated Noodle House')
    await user.click(screen.getByRole('button', { name: 'Save Changes' }))

    expect(await screen.findByRole('heading', { name: 'Updated Noodle House' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Miso ramen' })).toBeInTheDocument()
    expect(restaurantsApi.update).toHaveBeenCalledWith(
      restaurant.id,
      expect.objectContaining({ name: 'Updated Noodle House' })
    )
    expect(onSaved).toHaveBeenCalledWith('Restaurant updated.')
  })
})
