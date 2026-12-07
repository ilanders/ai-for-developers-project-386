import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { buildApp } from '../src/app.js'

describe('GET /health', () => {
  it('returns an OK status', async () => {
    const app = buildApp()

    try {
      const response = await app.inject({
        method: 'GET',
        url: '/health',
      })

      assert.equal(response.statusCode, 200)
      assert.deepEqual(response.json(), { status: 'ok' })
    } finally {
      await app.close()
    }
  })
})

describe('POST /api/admin/meeting-types', () => {
  it('creates a normalized meeting type and returns it', async () => {
    const app = buildApp()

    try {
      const response = await app.inject({
        method: 'POST',
        url: '/api/admin/meeting-types',
        payload: {
          name: '  Консультация  ',
          description: '  Обсуждение задачи  ',
          durationMinutes: 45,
        },
      })

      assert.equal(response.statusCode, 201)
      const { id, ...meetingType } = response.json()
      assert.match(id, /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i)
      assert.deepEqual(meetingType, {
        name: 'Консультация',
        description: 'Обсуждение задачи',
        durationMinutes: 45,
      })
    } finally {
      await app.close()
    }
  })

  it('omits a blank description after trimming', async () => {
    const app = buildApp()

    try {
      const response = await app.inject({
        method: 'POST',
        url: '/api/admin/meeting-types',
        payload: {
          name: 'Консультация',
          description: '   ',
          durationMinutes: 45,
        },
      })

      assert.equal(response.statusCode, 201)
      const { id, ...meetingType } = response.json()
      assert.match(id, /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i)
      assert.deepEqual(meetingType, {
        name: 'Консультация',
        durationMinutes: 45,
      })
    } finally {
      await app.close()
    }
  })

  it('rejects duplicate names without regard to case', async () => {
    const app = buildApp()

    try {
      await app.inject({
        method: 'POST',
        url: '/api/admin/meeting-types',
        payload: {
          name: 'Консультация',
          durationMinutes: 45,
        },
      })

      const response = await app.inject({
        method: 'POST',
        url: '/api/admin/meeting-types',
        payload: {
          name: '  консультация ',
          durationMinutes: 60,
        },
      })

      assert.equal(response.statusCode, 422)
      assert.deepEqual(response.json(), {
        code: 'VALIDATION_ERROR',
        message: 'Проверьте введённые данные',
        details: [
          {
            field: 'name',
            message: 'Тип встречи с таким названием уже существует',
          },
        ],
      })
    } finally {
      await app.close()
    }
  })

  it('returns field errors for invalid name, description, and duration', async () => {
    const app = buildApp()

    try {
      const response = await app.inject({
        method: 'POST',
        url: '/api/admin/meeting-types',
        payload: {
          name: '   ',
          description: 'x'.repeat(1001),
          durationMinutes: 16,
        },
      })

      assert.equal(response.statusCode, 422)
      assert.deepEqual(response.json(), {
        code: 'VALIDATION_ERROR',
        message: 'Проверьте введённые данные',
        details: [
          {
            field: 'name',
            message: 'Название должно содержать от 1 до 100 символов',
          },
          {
            field: 'description',
            message: 'Описание не должно превышать 1000 символов',
          },
          {
            field: 'durationMinutes',
            message: 'Длительность должна быть от 15 до 180 минут с шагом 15 минут',
          },
        ],
      })
    } finally {
      await app.close()
    }
  })

  it('rejects a name longer than 100 characters after trimming', async () => {
    const app = buildApp()

    try {
      const response = await app.inject({
        method: 'POST',
        url: '/api/admin/meeting-types',
        payload: {
          name: 'x'.repeat(101),
          durationMinutes: 45,
        },
      })

      assert.equal(response.statusCode, 422)
      assert.equal(response.json().details[0].field, 'name')
    } finally {
      await app.close()
    }
  })

  it('returns contract-shaped validation errors for malformed request fields', async () => {
    const app = buildApp()

    try {
      const response = await app.inject({
        method: 'POST',
        url: '/api/admin/meeting-types',
        payload: {
          name: 'Консультация',
          durationMinutes: '45',
        },
      })

      assert.equal(response.statusCode, 422)
      assert.deepEqual(response.json(), {
        code: 'VALIDATION_ERROR',
        message: 'Проверьте введённые данные',
        details: [
          {
            field: 'durationMinutes',
            message: 'Проверьте поле «durationMinutes»',
          },
        ],
      })
    } finally {
      await app.close()
    }
  })

  it('keeps malformed JSON as a client error', async () => {
    const app = buildApp()

    try {
      const response = await app.inject({
        method: 'POST',
        url: '/api/admin/meeting-types',
        headers: {
          'content-type': 'application/json',
        },
        payload: '{',
      })

      assert.equal(response.statusCode, 400)
      assert.deepEqual(response.json(), {
        code: 'INVALID_REQUEST',
        message: 'Некорректный запрос',
      })
    } finally {
      await app.close()
    }
  })
})

describe('GET /api/public/meeting-types', () => {
  it('returns meeting types in creation order, or an empty list when none exist', async () => {
    const app = buildApp()

    try {
      const emptyResponse = await app.inject({
        method: 'GET',
        url: '/api/public/meeting-types',
      })

      assert.equal(emptyResponse.statusCode, 200)
      assert.deepEqual(emptyResponse.json(), [])

      const firstMeetingTypeResponse = await app.inject({
        method: 'POST',
        url: '/api/admin/meeting-types',
        payload: {
          name: 'Консультация',
          description: 'Обсуждение задачи',
          durationMinutes: 45,
        },
      })
      const secondMeetingTypeResponse = await app.inject({
        method: 'POST',
        url: '/api/admin/meeting-types',
        payload: {
          name: 'Знакомство',
          durationMinutes: 30,
        },
      })

      const response = await app.inject({
        method: 'GET',
        url: '/api/public/meeting-types',
      })

      assert.equal(response.statusCode, 200)
      assert.deepEqual(response.json(), [
        firstMeetingTypeResponse.json(),
        secondMeetingTypeResponse.json(),
      ])
    } finally {
      await app.close()
    }
  })
})

describe('GET /api/public/meeting-types/:meetingTypeId/availability', () => {
  it('returns weekday starts in the 14-day Moscow window, excluding elapsed starts', async () => {
    const now = new Date('2026-12-11T10:15:00+03:00')
    const app = buildApp({ now: () => now })

    try {
      const meetingTypeResponse = await app.inject({
        method: 'POST',
        url: '/api/admin/meeting-types',
        payload: {
          name: 'Длинная встреча',
          durationMinutes: 180,
        },
      })
      const meetingTypeId = meetingTypeResponse.json().id

      const response = await app.inject({
        method: 'GET',
        url: `/api/public/meeting-types/${meetingTypeId}/availability`,
      })

      assert.equal(response.statusCode, 200)
      const { meetingTypeId: responseMeetingTypeId, availableStarts } = response.json()
      assert.equal(responseMeetingTypeId, meetingTypeId)
      assert.equal(availableStarts.length, 29)
      assert.deepEqual(availableStarts.slice(0, 2), [
        '2026-12-11T12:00:00+03:00',
        '2026-12-11T15:00:00+03:00',
      ])
      assert.equal(availableStarts.at(-1), '2026-12-24T15:00:00+03:00')
      assert.ok(availableStarts.includes('2026-12-14T09:00:00+03:00'))
      assert.ok(availableStarts.includes('2026-12-14T15:00:00+03:00'))
      assert.ok(!availableStarts.includes('2026-12-14T18:00:00+03:00'))
      assert.ok(!availableStarts.some((startsAt: string) => startsAt.startsWith('2026-12-12')))
      assert.ok(!availableStarts.some((startsAt: string) => startsAt.startsWith('2026-12-13')))
      assert.ok(!availableStarts.some((startsAt: string) => startsAt.startsWith('2026-12-25')))
      assert.ok(availableStarts.every((startsAt: string) => startsAt.endsWith('+03:00')))
    } finally {
      await app.close()
    }
  })

  it('returns a contract error when the meeting type does not exist', async () => {
    const app = buildApp()

    try {
      const response = await app.inject({
        method: 'GET',
        url: '/api/public/meeting-types/550e8400-e29b-41d4-a716-446655440000/availability',
      })

      assert.equal(response.statusCode, 404)
      assert.deepEqual(response.json(), {
        code: 'NOT_FOUND',
        message: 'Тип встречи не найден',
      })
    } finally {
      await app.close()
    }
  })
})
