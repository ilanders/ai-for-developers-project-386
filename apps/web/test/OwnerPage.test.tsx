import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../src/App'
import { adminMeetingTypesCreate } from '../src/generated/api'

vi.mock('../src/generated/api', () => ({
  adminMeetingTypesCreate: vi.fn(),
}))

const createMeetingType = vi.mocked(adminMeetingTypesCreate)

function renderOwnerPage() {
  window.history.replaceState({}, '', '/owner')
  return render(<App />)
}

describe('Owner meeting type creation', () => {
  beforeEach(() => {
    vi.clearAllMocks()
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
    fireEvent.click(screen.getByRole('button', { name: 'Создать Тип встречи' }))

    await waitFor(() => {
      expect(createMeetingType).toHaveBeenCalledWith({
        name: '  Консультация  ',
        description: '  Обсуждение задачи  ',
        durationMinutes: 45,
      })
    })
    expect((await screen.findByRole('status')).textContent).toContain('Тип встречи создан')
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
    fireEvent.click(screen.getByRole('button', { name: 'Создать Тип встречи' }))

    expect(await screen.findByText('Тип встречи с таким названием уже существует')).toBeTruthy()
    expect(createMeetingType).toHaveBeenCalledWith({
      name: '  Консультация  ',
      description: '  Новое описание  ',
      durationMinutes: 45,
    })
    expect(nameInput).toHaveProperty('value', '  Консультация  ')
    expect(descriptionInput).toHaveProperty('value', '  Новое описание  ')
  })

  it('shows a server validation error inline for an empty name', async () => {
    createMeetingType.mockResolvedValue({
      data: {
        code: 'VALIDATION_ERROR',
        message: 'Проверьте введённые данные',
        details: [
          {
            field: 'name',
            message: 'Название должно содержать от 1 до 100 символов',
          },
        ],
      },
      status: 422,
      headers: new Headers(),
    })

    renderOwnerPage()

    fireEvent.click(screen.getByRole('button', { name: 'Создать Тип встречи' }))

    expect(await screen.findByText('Название должно содержать от 1 до 100 символов')).toBeTruthy()
    expect(createMeetingType).toHaveBeenCalledWith({
      name: '',
      durationMinutes: 30,
    })
  })
})
