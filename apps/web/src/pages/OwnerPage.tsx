import {
  Alert,
  Button,
  Container,
  NativeSelect,
  Paper,
  Stack,
  Text,
  TextInput,
  Textarea,
  Title,
} from '@mantine/core'
import { useEffect, useState, type FormEvent } from 'react'
import {
  adminBookingsList,
  adminMeetingTypesCreate,
  type Booking,
  type MeetingType,
} from '../generated/api'
import { formatMoscowDateTime } from '../lib/moscow-time'

const durationOptions = Array.from({ length: 12 }, (_, index) => String((index + 1) * 15))

function OwnerPage() {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [durationMinutes, setDurationMinutes] = useState('30')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState('')
  const [createdMeetingType, setCreatedMeetingType] = useState<MeetingType | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [bookings, setBookings] = useState<Booking[]>([])
  const [bookingsState, setBookingsState] = useState<'loading' | 'loaded' | 'error'>('loading')
  const [bookingsRequestNumber, setBookingsRequestNumber] = useState(0)

  useEffect(() => {
    let isCurrentRequest = true

    async function loadBookings() {
      setBookingsState('loading')

      try {
        const response = await adminBookingsList()
        if (response.status !== 200) {
          throw new Error('Bookings request failed')
        }

        if (isCurrentRequest) {
          setBookings(response.data)
          setBookingsState('loaded')
        }
      } catch {
        if (isCurrentRequest) {
          setBookingsState('error')
        }
      }
    }

    void loadBookings()

    return () => {
      isCurrentRequest = false
    }
  }, [bookingsRequestNumber])

  function retryBookings() {
    setBookingsState('loading')
    setBookingsRequestNumber((currentRequestNumber) => currentRequestNumber + 1)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (isSubmitting) {
      return
    }

    const trimmedName = name.trim()
    const trimmedDescription = description.trim()
    const clientErrors: Record<string, string> = {}

    if (trimmedName.length < 1 || trimmedName.length > 100) {
      clientErrors.name = 'Название должно содержать от 1 до 100 символов'
    }

    if (trimmedDescription.length > 1000) {
      clientErrors.description = 'Описание не должно превышать 1000 символов'
    }

    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors)
      setFormError('')
      setCreatedMeetingType(null)
      return
    }

    setFieldErrors({})
    setFormError('')
    setCreatedMeetingType(null)
    setIsSubmitting(true)

    try {
      const response = await adminMeetingTypesCreate({
        name,
        ...(description ? { description } : {}),
        durationMinutes: Number(durationMinutes),
      })

      if (response.status === 201) {
        setCreatedMeetingType(response.data)
        setName('')
        setDescription('')
        setDurationMinutes('30')
        return
      }

      const fieldNames = new Set(['name', 'description', 'durationMinutes'])
      const nextFieldErrors: Record<string, string> = {}
      let unexpectedError = ''
      for (const detail of response.data.details) {
        if (fieldNames.has(detail.field)) {
          nextFieldErrors[detail.field] = detail.message
        } else {
          unexpectedError = detail.message
        }
      }
      setFieldErrors(nextFieldErrors)
      setFormError(
        unexpectedError || (response.data.details.length === 0 ? response.data.message : ''),
      )
    } catch {
      setFormError('Не удалось создать Тип встречи. Повторите попытку.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Container size="sm" py="xl">
      <Paper withBorder p="xl" radius="lg">
        <Stack gap="md">
          <Title order={1}>Создание Типа встречи</Title>

          <form noValidate onSubmit={handleSubmit}>
            <Stack gap="md">
              <TextInput
                label="Название"
                value={name}
                onChange={(event) => setName(event.currentTarget.value)}
                error={fieldErrors.name}
              />
              <Textarea
                label="Описание"
                value={description}
                onChange={(event) => setDescription(event.currentTarget.value)}
                error={fieldErrors.description}
              />
              <NativeSelect
                label="Длительность, минут"
                data={durationOptions}
                value={durationMinutes}
                onChange={(event) => setDurationMinutes(event.currentTarget.value)}
                error={fieldErrors.durationMinutes}
              />
              <Button type="submit" loading={isSubmitting}>
                Создать Тип встречи
              </Button>
            </Stack>
          </form>

          {formError && (
            <Alert color="red" role="alert">
              {formError}
            </Alert>
          )}

          {createdMeetingType && (
            <Alert color="green" role="status" title="Тип встречи создан">
              <Text>{createdMeetingType.name}</Text>
              <Text>{createdMeetingType.durationMinutes} минут</Text>
              {createdMeetingType.description && <Text>{createdMeetingType.description}</Text>}
            </Alert>
          )}

          <Stack gap="sm">
            <Title order={2}>Предстоящие Записи</Title>

            {bookingsState === 'loading' && <Text role="status">Загружаем Записи…</Text>}

            {bookingsState === 'error' && (
              <Alert color="red" role="alert" title="Не удалось загрузить Записи">
                <Stack gap="sm" align="flex-start">
                  <Text>Проверьте соединение и попробуйте ещё раз.</Text>
                  <Button onClick={retryBookings}>Повторить загрузку записей</Button>
                </Stack>
              </Alert>
            )}

            {bookingsState === 'loaded' && bookings.length === 0 && (
              <Text role="status">Предстоящих Записей пока нет.</Text>
            )}

            {bookingsState === 'loaded' &&
              bookings.map((booking) => (
                <Paper key={booking.id} withBorder p="md" radius="md">
                  <Stack gap="xs">
                    <Text fw={600}>{booking.meetingTypeName}</Text>
                    <Text>{formatMoscowDateTime(booking.startsAt)}</Text>
                    <Text c="dimmed">
                      {booking.guestName}, {booking.guestEmail}
                    </Text>
                  </Stack>
                </Paper>
              ))}
          </Stack>
        </Stack>
      </Paper>
    </Container>
  )
}

export default OwnerPage
