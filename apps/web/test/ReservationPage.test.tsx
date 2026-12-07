import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../src/App'
import { publicMeetingTypesList } from '../src/generated/api'

vi.mock('../src/generated/api', () => ({
  publicMeetingTypesList: vi.fn(),
}))

const listMeetingTypes = vi.mocked(publicMeetingTypesList)

function renderReservationPage() {
  window.history.replaceState({}, '', '/booking')
  return render(<App />)
}

describe('Guest meeting type list', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('shows loading before listing meeting details and links to the Owner interface', async () => {
    let resolveList: (
      response: Awaited<ReturnType<typeof publicMeetingTypesList>>,
    ) => void = () => {}
    listMeetingTypes.mockReturnValue(
      new Promise((resolve) => {
        resolveList = resolve
      }),
    )

    renderReservationPage()

    expect(screen.getByRole('status').textContent).toContain('Загружаем Типы встреч')

    resolveList({
      data: [
        {
          id: '550e8400-e29b-41d4-a716-446655440000',
          name: 'Консультация',
          description: 'Обсуждение задачи',
          durationMinutes: 45,
        },
        {
          id: '650e8400-e29b-41d4-a716-446655440000',
          name: 'Знакомство',
          durationMinutes: 30,
        },
      ],
      status: 200,
      headers: new Headers(),
    })

    expect(await screen.findByText('Обсуждение задачи')).toBeTruthy()
    expect(screen.getByText('Консультация')).toBeTruthy()
    expect(screen.getByText('45 минут')).toBeTruthy()
    expect(screen.getByText('Знакомство')).toBeTruthy()
    expect(screen.getByText('30 минут')).toBeTruthy()
    expect(
      screen.getByRole('link', { name: 'Перейти к интерфейсу Владельца календаря' }),
    ).toHaveProperty('pathname', '/owner')
  })

  it('explains when there are no meeting types', async () => {
    listMeetingTypes.mockResolvedValue({
      data: [],
      status: 200,
      headers: new Headers(),
    })

    renderReservationPage()

    expect(
      await screen.findByText('Пока нет доступных Типов встречи. Загляните позже.'),
    ).toBeTruthy()
    expect(screen.queryByText('Загружаем Типы встреч…')).toBeNull()
    expect(
      screen.getByRole('link', { name: 'Перейти к интерфейсу Владельца календаря' }),
    ).toBeTruthy()
  })

  it('offers retry after a load error and displays the fetched meeting types', async () => {
    listMeetingTypes.mockRejectedValueOnce(new Error('Network unavailable')).mockResolvedValueOnce({
      data: [
        {
          id: '550e8400-e29b-41d4-a716-446655440000',
          name: 'Знакомство',
          durationMinutes: 30,
        },
      ],
      status: 200,
      headers: new Headers(),
    })

    renderReservationPage()

    expect((await screen.findByRole('alert')).textContent).toContain(
      'Проверьте соединение и попробуйте ещё раз.',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Повторить загрузку' }))

    expect(await screen.findByText('Знакомство')).toBeTruthy()
    expect(listMeetingTypes).toHaveBeenCalledTimes(2)
    expect(screen.queryByRole('alert')).toBeNull()
  })
})
