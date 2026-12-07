import Fastify, { type FastifySchemaValidationError } from 'fastify'
import {
  createMeetingType,
  type MeetingType,
  type MeetingTypeInput,
  type ValidationErrorDetail,
} from './meeting-types/meeting-type-service.js'
import { getAvailableStarts } from './meeting-types/availability-service.js'

type RequestError = Error & {
  validation?: FastifySchemaValidationError[]
  statusCode?: number
}

function validationErrorResponse(details: ValidationErrorDetail[]) {
  return {
    code: 'VALIDATION_ERROR',
    message: 'Проверьте введённые данные',
    details,
  }
}

export function buildApp(options: { now?: () => Date } = {}) {
  const app = Fastify({
    logger: true,
    ajv: {
      customOptions: {
        coerceTypes: false,
      },
    },
  })
  const meetingTypes: MeetingType[] = []

  app.setErrorHandler<RequestError>((error, _request, reply) => {
    if (error.validation) {
      const details: ValidationErrorDetail[] = error.validation.map((validationError) => {
        const path = validationError.instancePath.split('/').filter(Boolean).at(-1)
        const field =
          path ??
          ('missingProperty' in validationError.params
            ? String(validationError.params.missingProperty)
            : 'body')

        return {
          field,
          message: `Проверьте поле «${field}»`,
        }
      })

      return reply.code(422).send(validationErrorResponse(details))
    }

    if (error.statusCode && error.statusCode < 500) {
      return reply.code(error.statusCode).send({
        code: 'INVALID_REQUEST',
        message: 'Некорректный запрос',
      })
    }

    app.log.error(error)
    return reply.code(500).send({
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Внутренняя ошибка сервера',
    })
  })

  app.get('/health', async () => ({ status: 'ok' }))

  app.post<{ Body: MeetingTypeInput }>(
    '/api/admin/meeting-types',
    {
      schema: {
        body: {
          type: 'object',
          additionalProperties: false,
          required: ['name', 'durationMinutes'],
          properties: {
            name: { type: 'string' },
            description: { type: 'string' },
            durationMinutes: { type: 'integer' },
          },
        },
      },
    },
    async (request, reply) => {
      const result = createMeetingType(meetingTypes, request.body)

      if (result.errors) {
        return reply.code(422).send(validationErrorResponse(result.errors))
      }

      return reply.code(201).send(result.meetingType)
    },
  )

  app.get('/api/public/meeting-types', async () => meetingTypes)

  app.get<{ Params: { meetingTypeId: string } }>(
    '/api/public/meeting-types/:meetingTypeId/availability',
    {
      schema: {
        params: {
          type: 'object',
          additionalProperties: false,
          required: ['meetingTypeId'],
          properties: {
            meetingTypeId: { type: 'string', format: 'uuid' },
          },
        },
      },
    },
    async (request, reply) => {
      const meetingType = meetingTypes.find(({ id }) => id === request.params.meetingTypeId)

      if (!meetingType) {
        return reply.code(404).send({
          code: 'NOT_FOUND',
          message: 'Тип встречи не найден',
        })
      }

      return {
        meetingTypeId: meetingType.id,
        availableStarts: getAvailableStarts(meetingType, options.now?.() ?? new Date()),
      }
    },
  )

  return app
}
