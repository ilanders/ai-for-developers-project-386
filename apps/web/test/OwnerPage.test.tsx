import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../src/App'
import {
  adminBookingsList,
  adminMeetingTypesCreate,
  publicMeetingTypesList,
} from '../src/generated/api'

vi.mock('../src/generated/api', () => ({
  adminBookingsList: vi.fn(),
  adminMeetingTypesCreate: vi.fn(),
  publicMeetingTypesList: vi.fn(),
}))

const createMeetingType = vi.mocked(adminMeetingTypesCreate)
const listBookings = vi.mocked(adminBookingsList)
const listMeetingTypes = vi.mocked(publicMeetingTypesList)

function renderOwnerPage() {
  window.history.replaceState({}, '', '/owner')
  return render(<App />)
}

describe('Owner meeting type creation', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    listMeetingTypes.mockResolvedValue({
      data: [],
      status: 200,
      headers: new Headers(),
    })
    listBookings.mockResolvedValue({
      data: [],
      status: 200,
      headers: new Headers(),
    })
  })

  it('creates a meeting type and shows the returned result', async () => {
    createMeetingType.mockResolvedValue({
      data: {
        id: '550e8400-e29b-41d4-a716-446655440000',
        name: 'Консультация',
        description: 'Обсуждение задачи',
        durationMinutes: 45,
      },
      status: 201,
      headers: new Headers(),
    })

    renderOwnerPage()

    fireEvent.change(screen.getByRole('textbox', { name: 'Название' }), {
      target: { value: '  Консультация  ' },
    })
    fireEvent.change(screen.getByRole('textbox', { name: 'Описание' }), {
      target: { value: '  Обсуждение задачи  ' },
    })
    fireEvent.change(screen.getByRole('combobox', { name: 'Длительность, минут' }), {
      target: { value: '45' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Создать тип встречи' }))

    await waitFor(() => {
      expect(createMeetingType).toHaveBeenCalledWith({
        name: '  Консультация  ',
        description: '  Обсуждение задачи  ',
        durationMinutes: 45,
      })
    })
    expect(await screen.findByRole('heading', { name: 'Типы встреч' })).toBeTruthy()
    expect(await screen.findByText('Консультация')).toBeTruthy()
    expect(screen.getByText('45 минут')).toBeTruthy()
    expect(screen.getByText('Обсуждение задачи')).toBeTruthy()
  })

  it('keeps a created meeting type visible if the initial list request later fails', async () => {
    let rejectListRequest: (error: Error) => void = () => {}
    listMeetingTypes.mockImplementation(
      () =>
        new Promise((_resolve, reject) => {
          rejectListRequest = reject
        }),
    )
    createMeetingType.mockResolvedValue({
      data: {
        id: '550e8400-e29b-41d4-a716-446655440000',
        name: 'Консультация',
        durationMinutes: 45,
      },
      status: 201,
      headers: new Headers(),
    })

    renderOwnerPage()
    fireEvent.change(screen.getByRole('textbox', { name: 'Название' }), {
      target: { value: 'Консультация' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Создать тип встречи' }))

    expect(await screen.findByText('Консультация')).toBeTruthy()
    rejectListRequest(new Error('List request failed'))

    expect(
      await screen.findByRole('alert', { name: 'Не удалось загрузить Типы встреч' }),
    ).toBeTruthy()
    expect(screen.getByText('Консультация')).toBeTruthy()
  })

  it('shows server validation next to the field and retains entered values', async () => {
    createMeetingType.mockResolvedValue({
      data: {
        code: 'VALIDATION_ERROR',
        message: 'Проверьте введённые данные',
        details: [
          {
            field: 'name',
            message: 'Тип встречи с таким названием уже существует',
          },
        ],
      },
      status: 422,
      headers: new Headers(),
    })

    renderOwnerPage()

    const nameInput = screen.getByRole('textbox', { name: 'Название' })
    const descriptionInput = screen.getByRole('textbox', { name: 'Описание' })
    fireEvent.change(nameInput, { target: { value: '  Консультация  ' } })
    fireEvent.change(descriptionInput, { target: { value: '  Новое описание  ' } })
    fireEvent.change(screen.getByRole('combobox', { name: 'Длительность, минут' }), {
      target: { value: '45' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Создать тип встречи' }))

    expect(await screen.findByText('Тип встречи с таким названием уже существует')).toBeTruthy()
    expect(createMeetingType).toHaveBeenCalledWith({
      name: '  Консультация  ',
      description: '  Новое описание  ',
      durationMinutes: 45,
    })
    expect(nameInput).toHaveProperty('value', '  Консультация  ')
    expect(descriptionInput).toHaveProperty('value', '  Новое описание  ')
  })

  it('validates an empty name on the client without calling the API', async () => {
    renderOwnerPage()

    fireEvent.click(screen.getByRole('button', { name: 'Создать тип встречи' }))

    expect(await screen.findByText('Название должно содержать от 1 до 100 символов')).toBeTruthy()
    expect(createMeetingType).not.toHaveBeenCalled()
  })
})

describe('Owner upcoming bookings', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    listMeetingTypes.mockResolvedValue({
      data: [],
      status: 200,
      headers: new Headers(),
    })
  })

  it('shows upcoming booking details with Moscow start and end times', async () => {
    listBookings.mockResolvedValue({
      data: [
        {
          id: '650e8400-e29b-41d4-a716-446655440000',
          meetingTypeId: '550e8400-e29b-41d4-a716-446655440000',
          meetingTypeName: 'Консультация',
          durationMinutes: 45,
          startsAt: '2026-12-11T12:00:00+03:00',
          endsAt: '2026-12-11T12:45:00+03:00',
          guestName: 'Анна',
          guestEmail: 'anna@example.com',
        },
      ],
      status: 200,
      headers: new Headers(),
    })

    renderOwnerPage()

    expect(await screen.findByText('Консультация')).toBeTruthy()
    expect(screen.getByText('45 минут')).toBeTruthy()
    expect(screen.getByText('Начало: 11 декабря 2026 г. в 12:00')).toBeTruthy()
    expect(screen.getByText('Окончание: 11 декабря 2026 г. в 12:45')).toBeTruthy()
    expect(screen.getByText('Анна, anna@example.com')).toBeTruthy()
  })

  it('distinguishes an empty booking list from a load error and retries', async () => {
    listBookings.mockResolvedValueOnce({
      data: [],
      status: 200,
      headers: new Headers(),
    })

    const { unmount } = renderOwnerPage()
    expect(await screen.findByText('Предстоящих записей пока нет.')).toBeTruthy()
    unmount()

    listBookings.mockRejectedValueOnce(new Error('Network unavailable')).mockResolvedValueOnce({
      data: [
        {
          id: '650e8400-e29b-41d4-a716-446655440000',
          meetingTypeId: '550e8400-e29b-41d4-a716-446655440000',
          meetingTypeName: 'Знакомство',
          durationMinutes: 30,
          startsAt: '2026-12-12T10:00:00+03:00',
          endsAt: '2026-12-12T10:30:00+03:00',
          guestName: 'Борис',
          guestEmail: 'boris@example.com',
        },
      ],
      status: 200,
      headers: new Headers(),
    })

    renderOwnerPage()
    expect(await screen.findByText('Не удалось загрузить записи')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Повторить загрузку записей' }))
    expect(await screen.findByText('Знакомство')).toBeTruthy()
    expect(screen.getByText('Борис, boris@example.com')).toBeTruthy()
  })
})
