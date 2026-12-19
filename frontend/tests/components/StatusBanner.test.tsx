import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { StatusBanner } from '../../src/components/StatusBanner'

describe('StatusBanner', () => {
  it('announces an error and dismisses it when requested', () => {
    const onDismiss = vi.fn()
    render(<StatusBanner message="Could not save restaurant" type="error" onDismiss={onDismiss} />)

    expect(screen.getByRole('alert')).toHaveTextContent('Could not save restaurant')
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss message' }))

    expect(onDismiss).toHaveBeenCalledOnce()
  })
})
