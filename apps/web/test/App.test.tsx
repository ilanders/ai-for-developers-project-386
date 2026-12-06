import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from '../src/App'

describe('App', () => {
  it('renders the scaffold heading and description', () => {
    render(<App />)

    expect(screen.getByRole('heading', { name: 'Каркас приложения' })).toBeTruthy()
    expect(
      screen.getByText('Frontend на React, Vite и Mantine готов к разработке.'),
    ).toBeTruthy()
  })
})
