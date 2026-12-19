import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { restaurantsApi } from '../../src/api/restaurants'
import { AddRestaurantForm } from '../../src/components/AddRestaurantForm'

vi.mock('../../src/api/restaurants', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/api/restaurants')>()
  return {
    ...actual,
    restaurantsApi: {
      ...actual.restaurantsApi,
      create: vi.fn(),
    },
  }
})

describe('AddRestaurantForm', () => {
  beforeEach(() => {
    vi.mocked(restaurantsApi.create).mockReset()
  })

  it('keeps entered values and shows a notice when saving fails', async () => {
    const user = userEvent.setup()
    const onNotice = vi.fn()
    vi.mocked(restaurantsApi.create).mockRejectedValue(new Error('Server unavailable'))
    render(<AddRestaurantForm onNotice={onNotice} />)

    await user.type(screen.getByLabelText('Name *'), 'Noodle House')
    await user.type(screen.getByPlaceholderText('e.g. Italian, or Pizza, Kebab'), 'Italian')
    await user.keyboard('{Enter}')
    await user.click(screen.getByRole('button', { name: '+ Add Dish' }))
    await user.type(
      screen.getByPlaceholderText('Dish #1 name (e.g. Carbonara)'),
      'Mushroom noodles'
    )
    await user.click(screen.getByRole('button', { name: 'Add Restaurant' }))

    expect(await screen.findByDisplayValue('Noodle House')).toBeInTheDocument()
    expect(screen.getByText('Italian')).toBeInTheDocument()
    expect(screen.getByDisplayValue('Mushroom noodles')).toBeInTheDocument()
    expect(onNotice).toHaveBeenCalledWith('Server unavailable')
  })

  it('shows a validation notice without sending an invalid name', async () => {
    const onNotice = vi.fn()
    render(<AddRestaurantForm onNotice={onNotice} />)

    fireEvent.submit(screen.getByRole('button', { name: 'Add Restaurant' }).closest('form')!)

    expect(onNotice).toHaveBeenCalledWith('Restaurant name must contain at least 2 characters.')
    expect(restaurantsApi.create).not.toHaveBeenCalled()
  })
})
