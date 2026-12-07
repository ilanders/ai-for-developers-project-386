import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../src/App'
import { publicMeetingTypesGetAvailability, publicMeetingTypesList } from '../src/generated/api'

vi.mock('../src/generated/api', () => ({
  publicMeetingTypesGetAvailability: vi.fn(),
  publicMeetingTypesList: vi.fn(),
}))

const listMeetingTypes = vi.mocked(publicMeetingTypesList)
const getAvailability = vi.mocked(publicMeetingTypesGetAvailability)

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

  it('groups available starts by Moscow date and lets the Guest choose a date and start', async () => {
    listMeetingTypes.mockResolvedValue({
      data: [
        {
          id: '550e8400-e29b-41d4-a716-446655440000',
          name: 'Консультация',
          durationMinutes: 45,
        },
      ],
      status: 200,
      headers: new Headers(),
    })
    getAvailability.mockResolvedValue({
      data: {
        meetingTypeId: '550e8400-e29b-41d4-a716-446655440000',
        availableStarts: [
          '2026-12-07T09:00:00+03:00',
          '2026-12-07T09:45:00+03:00',
          '2026-12-09T10:30:00+03:00',
        ],
      },
      status: 200,
      headers: new Headers(),
    })

    renderReservationPage()

    fireEvent.click(await screen.findByRole('radio', { name: /Консультация/ }))

    const dateSelect = await screen.findByRole('combobox', { name: 'Выберите дату' })
    expect(dateSelect).toHaveProperty('value', '2026-12-07')
    expect(dateSelect.querySelectorAll('option')).toHaveLength(2)
    expect(await screen.findByRole('radio', { name: '09:00' })).toBeTruthy()
    expect(screen.getByRole('radio', { name: '09:45' })).toBeTruthy()

    fireEvent.change(dateSelect, { target: { value: '2026-12-09' } })
    expect(await screen.findByRole('radio', { name: '10:30' })).toBeTruthy()
    expect(screen.queryByRole('radio', { name: '09:00' })).toBeNull()

    fireEvent.click(screen.getByRole('radio', { name: '10:30' }))
    expect(screen.getByRole('radio', { name: '10:30' })).toHaveProperty('checked', true)
    expect(getAvailability).toHaveBeenCalledWith('550e8400-e29b-41d4-a716-446655440000')
  })

  it('reloads availability and clears the chosen start when the Guest changes meeting type', async () => {
    listMeetingTypes.mockResolvedValue({
      data: [
        {
          id: '550e8400-e29b-41d4-a716-446655440000',
          name: 'Консультация',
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
    getAvailability
      .mockResolvedValueOnce({
        data: {
          meetingTypeId: '550e8400-e29b-41d4-a716-446655440000',
          availableStarts: ['2026-12-07T09:00:00+03:00', '2026-12-07T09:45:00+03:00'],
        },
        status: 200,
        headers: new Headers(),
      })
      .mockResolvedValueOnce({
        data: {
          meetingTypeId: '650e8400-e29b-41d4-a716-446655440000',
          availableStarts: ['2026-12-10T11:00:00+03:00'],
        },
        status: 200,
        headers: new Headers(),
      })

    renderReservationPage()

    fireEvent.click(await screen.findByRole('radio', { name: /Консультация/ }))
    fireEvent.click(await screen.findByRole('radio', { name: '09:45' }))
    fireEvent.click(screen.getByRole('radio', { name: /Знакомство/ }))

    const dateSelect = await screen.findByRole('combobox', { name: 'Выберите дату' })
    expect(dateSelect).toHaveProperty('value', '2026-12-10')
    expect(dateSelect.querySelectorAll('option')).toHaveLength(1)
    expect(screen.getByRole('radio', { name: '11:00' })).toHaveProperty('checked', false)
    expect(screen.queryByRole('radio', { name: '09:45' })).toBeNull()
    expect(getAvailability).toHaveBeenNthCalledWith(1, '550e8400-e29b-41d4-a716-446655440000')
    expect(getAvailability).toHaveBeenNthCalledWith(2, '650e8400-e29b-41d4-a716-446655440000')
  })

  it('shows loading, empty, and fetch-error states separately and allows retrying', async () => {
    let rejectAvailability: (error: Error) => void = () => {}
    listMeetingTypes.mockResolvedValue({
      data: [
        {
          id: '550e8400-e29b-41d4-a716-446655440000',
          name: 'Консультация',
          durationMinutes: 45,
        },
      ],
      status: 200,
      headers: new Headers(),
    })
    getAvailability
      .mockReturnValueOnce(
        new Promise((_, reject) => {
          rejectAvailability = reject
        }),
      )
      .mockResolvedValueOnce({
        data: {
          meetingTypeId: '550e8400-e29b-41d4-a716-446655440000',
          availableStarts: [],
        },
        status: 200,
        headers: new Headers(),
      })

    renderReservationPage()

    fireEvent.click(await screen.findByRole('radio', { name: /Консультация/ }))
    expect(screen.getByRole('status').textContent).toContain('Загружаем Доступное время')

    rejectAvailability(new Error('Network unavailable'))
    expect(await screen.findByRole('alert')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Повторить загрузку времени' }))

    expect(await screen.findByText('На ближайшие 14 дней свободного времени нет.')).toBeTruthy()
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.queryByText('Загружаем Доступное время…')).toBeNull()
    expect(getAvailability).toHaveBeenCalledTimes(2)
  })
})
