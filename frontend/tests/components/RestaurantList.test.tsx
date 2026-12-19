import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Restaurant } from '../../src/api/restaurants'
import { RestaurantList } from '../../src/components/RestaurantList'
import { useRestaurants } from '../../src/hooks/useRestaurants'

vi.mock('../../src/hooks/useRestaurants', () => ({
  useRestaurants: vi.fn(),
}))

const restaurants: Restaurant[] = [
  {
    id: 1,
    name: 'Lower rated',
    cuisine: 'Italian',
    rating: 3,
    is_favorite: false,
    dishes: [{ id: 1, name: 'Pasta', rating: 3, comment: 'Good' }],
  },
  {
    id: 2,
    name: 'Top rated',
    cuisine: 'Japanese',
    rating: 5,
    is_favorite: false,
    dishes: [{ id: 2, name: 'Ramen', rating: 5, comment: 'Excellent' }],
  },
]

describe('RestaurantList', () => {
  beforeEach(() => {
    vi.mocked(useRestaurants).mockReturnValue({
      restaurants,
      loading: false,
      error: null,
      setError: vi.fn(),
      busyId: null,
      toggleFavorite: vi.fn(),
      deleteRestaurant: vi.fn(async () => true),
    })
  })

  it('shows restaurant summaries highest-rated first without dish details', () => {
    render(
      <MemoryRouter>
        <RestaurantList onNotice={vi.fn()} />
      </MemoryRouter>
    )

    const cards = screen.getAllByRole('article')
    expect(within(cards[0]).getByRole('link', { name: 'Top rated' })).toBeInTheDocument()
    expect(within(cards[0]).getByRole('link', { name: 'Edit' })).toHaveAttribute(
      'href',
      '/restaurants/2/edit'
    )
    expect(within(cards[1]).getByRole('link', { name: 'Lower rated' })).toBeInTheDocument()
    expect(screen.queryByText('Ramen')).not.toBeInTheDocument()
    expect(screen.queryByText('Excellent')).not.toBeInTheDocument()
  })
})
