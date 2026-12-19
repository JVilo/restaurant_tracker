import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import type { Restaurant } from '../../src/api/restaurants'
import { RestaurantCard } from '../../src/components/RestaurantCard'

const restaurant: Restaurant = {
  id: 8,
  name: 'Noodle House',
  cuisine: '',
  rating: null,
  is_favorite: false,
  dishes: [],
}

function renderCard(onDelete = vi.fn(async () => true)) {
  render(
    <MemoryRouter>
      <RestaurantCard
        restaurant={restaurant}
        busy={false}
        onToggleFavorite={vi.fn()}
        onDelete={onDelete}
      />
    </MemoryRouter>
  )
  return onDelete
}

describe('RestaurantCard delete confirmation', () => {
  it('does not delete until confirmed and allows cancelling', async () => {
    const user = userEvent.setup()
    const onDelete = renderCard()

    await user.click(screen.getByRole('button', { name: 'Delete' }))
    let dialog = screen.getByRole('dialog', { name: 'Delete restaurant?' })
    expect(dialog).toBeVisible()
    expect(onDelete).not.toHaveBeenCalled()

    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(onDelete).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Delete' }))
    dialog = screen.getByRole('dialog', { name: 'Delete restaurant?' })
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }))

    expect(onDelete).toHaveBeenCalledWith(restaurant.id)
  })

  it('closes the confirmation dialog when Escape is pressed', async () => {
    const user = userEvent.setup()
    renderCard()

    await user.click(screen.getByRole('button', { name: 'Delete' }))
    const dialog = screen.getByRole('dialog', { name: 'Delete restaurant?' })
    fireEvent(dialog, new Event('cancel', { bubbles: true, cancelable: true }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
