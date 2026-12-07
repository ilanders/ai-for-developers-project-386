import {
  Alert,
  Button,
  Container,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  Title,
} from '@mantine/core'
import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  publicBookingsCreate,
  publicMeetingTypesGetAvailability,
  publicMeetingTypesList,
  type Booking,
  type MeetingType,
} from '../generated/api'

const moscowDateParts = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Moscow',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

const moscowDateLabel = new Intl.DateTimeFormat('ru-RU', {
  timeZone: 'Europe/Moscow',
  weekday: 'long',
  day: 'numeric',
  month: 'long',
})

const moscowTimeLabel = new Intl.DateTimeFormat('ru-RU', {
  timeZone: 'Europe/Moscow',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

const moscowConfirmationDateLabel = new Intl.DateTimeFormat('ru-RU', {
  timeZone: 'Europe/Moscow',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

function getMoscowDateKey(startsAt: string): string {
  const dateParts = Object.fromEntries(
    moscowDateParts.formatToParts(new Date(startsAt)).map(({ type, value }) => [type, value]),
  )

  return `${dateParts.year}-${dateParts.month}-${dateParts.day}`
}

function formatMoscowDate(dateKey: string): string {
  return moscowDateLabel.format(new Date(`${dateKey}T12:00:00+03:00`))
}

function formatMoscowTime(startsAt: string): string {
  return moscowTimeLabel.format(new Date(startsAt))
}

function formatMoscowDateTime(startsAt: string): string {
  const date = new Date(startsAt)

  return `${moscowConfirmationDateLabel.format(date)}, ${formatMoscowTime(startsAt)}`
}

function ReservationPage() {
  const [meetingTypes, setMeetingTypes] = useState<MeetingType[]>([])
  const [loadState, setLoadState] = useState<'loading' | 'loaded' | 'error'>('loading')
  const [requestNumber, setRequestNumber] = useState(0)
  const [selectedMeetingTypeId, setSelectedMeetingTypeId] = useState('')
  const [availabilityState, setAvailabilityState] = useState<
    'idle' | 'loading' | 'loaded' | 'error'
  >('idle')
  const [availableStarts, setAvailableStarts] = useState<string[]>([])
  const [selectedDate, setSelectedDate] = useState('')
  const [selectedStart, setSelectedStart] = useState('')
  const [availabilityRequestNumber, setAvailabilityRequestNumber] = useState(0)
  const [guestName, setGuestName] = useState('')
  const [guestEmail, setGuestEmail] = useState('')
  const [fieldErrors, setFieldErrors] = useState<{ guestName?: string; guestEmail?: string }>({})
  const [bookingError, setBookingError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [booking, setBooking] = useState<Booking | null>(null)

  useEffect(() => {
    let isCurrentRequest = true

    async function loadMeetingTypes() {
      setLoadState('loading')

      try {
        const response = await publicMeetingTypesList()
        if (Number(response.status) !== 200) {
          throw new Error('Meeting type list request failed')
        }

        if (isCurrentRequest) {
          setMeetingTypes(response.data)
          setLoadState('loaded')
        }
      } catch {
        if (isCurrentRequest) {
          setLoadState('error')
        }
      }
    }

    void loadMeetingTypes()

    return () => {
      isCurrentRequest = false
    }
  }, [requestNumber])

  useEffect(() => {
    if (!selectedMeetingTypeId) {
      return
    }

    let isCurrentRequest = true

    async function loadAvailability() {
      setAvailabilityState('loading')

      try {
        const response = await publicMeetingTypesGetAvailability(selectedMeetingTypeId)
        if (response.status !== 200 || !('availableStarts' in response.data)) {
          throw new Error('Meeting type availability request failed')
        }

        if (isCurrentRequest) {
          const starts = response.data.availableStarts
          const dates = starts.map(getMoscowDateKey).sort()
          setAvailableStarts(starts)
          setSelectedDate(dates[0] ?? '')
          setSelectedStart('')
          setAvailabilityState('loaded')
        }
      } catch {
        if (isCurrentRequest) {
          setAvailableStarts([])
          setSelectedDate('')
          setSelectedStart('')
          setAvailabilityState('error')
        }
      }
    }

    void loadAvailability()

    return () => {
      isCurrentRequest = false
    }
  }, [selectedMeetingTypeId, availabilityRequestNumber])

  function retryLoading() {
    setLoadState('loading')
    setRequestNumber((currentRequestNumber) => currentRequestNumber + 1)
  }

  function selectMeetingType(meetingTypeId: string) {
    setSelectedMeetingTypeId(meetingTypeId)
    setAvailabilityState('loading')
    setAvailableStarts([])
    setSelectedDate('')
    setSelectedStart('')
    setFieldErrors({})
    setBookingError('')
  }

  function retryAvailability() {
    setAvailabilityState('loading')
    setAvailabilityRequestNumber((currentRequestNumber) => currentRequestNumber + 1)
  }

  async function submitBooking(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selectedMeetingTypeId || !selectedStart || isSubmitting) {
      return
    }

    setIsSubmitting(true)
    setFieldErrors({})
    setBookingError('')

    try {
      const response = await publicBookingsCreate({
        meetingTypeId: selectedMeetingTypeId,
        startsAt: selectedStart,
        guestName,
        guestEmail,
      })

      if (response.status === 201) {
        setBooking(response.data)
        return
      }

      if (response.status === 422) {
        const errors: { guestName?: string; guestEmail?: string } = {}
        for (const detail of response.data.details) {
          if (detail.field === 'guestName' || detail.field === 'guestEmail') {
            errors[detail.field] = detail.message
          }
        }
        setFieldErrors(errors)
        return
      }

      if (response.status === 409) {
        setBookingError(response.data.message)
        setSelectedStart('')
        setAvailabilityRequestNumber((currentRequestNumber) => currentRequestNumber + 1)
        return
      }

      setBookingError('Не удалось создать Запись. Попробуйте ещё раз.')
    } catch {
      setBookingError('Не удалось создать Запись. Проверьте соединение и попробуйте ещё раз.')
    } finally {
      setIsSubmitting(false)
    }
  }

  function restartBooking() {
    setBooking(null)
    setSelectedMeetingTypeId('')
    setAvailabilityState('idle')
    setAvailableStarts([])
    setSelectedDate('')
    setSelectedStart('')
    setGuestName('')
    setGuestEmail('')
    setFieldErrors({})
    setBookingError('')
  }

  const startsByDate = new Map<string, string[]>()
  for (const startsAt of availableStarts) {
    const date = getMoscowDateKey(startsAt)
    const startsForDate = startsByDate.get(date) ?? []
    startsForDate.push(startsAt)
    startsByDate.set(date, startsForDate)
  }

  const selectedDateStarts = startsByDate.get(selectedDate) ?? []

  return (
    <Container size="sm" py="xl">
      <Paper withBorder p="xl" radius="lg">
        <Stack gap="md">
          <Title order={1}>Запись на встречу</Title>

          {booking && (
            <Stack gap="sm" role="status">
              <Title order={2}>Запись подтверждена</Title>
              <Text>{booking.meetingTypeName}</Text>
              <Text>{formatMoscowDateTime(booking.startsAt)}</Text>
              <Text>{booking.guestName}</Text>
              <Text>{booking.guestEmail}</Text>
              <Button onClick={restartBooking}>Записаться ещё раз</Button>
            </Stack>
          )}

          {!booking && (
            <>
              {loadState === 'loading' && <Text role="status">Загружаем Типы встреч…</Text>}

              {loadState === 'error' && (
                <Alert color="red" role="alert" title="Не удалось загрузить Типы встреч">
                  <Stack gap="sm" align="flex-start">
                    <Text>Проверьте соединение и попробуйте ещё раз.</Text>
                    <Button onClick={retryLoading}>Повторить загрузку</Button>
                  </Stack>
                </Alert>
              )}

              {loadState === 'loaded' && meetingTypes.length === 0 && (
                <Text role="status">Пока нет доступных Типов встречи. Загляните позже.</Text>
              )}

              {loadState === 'loaded' && meetingTypes.length > 0 && (
                <>
                  <fieldset>
                    <legend>Выберите Тип встречи</legend>
                    <SimpleGrid cols={{ base: 1, sm: 2 }}>
                      {meetingTypes.map((meetingType) => (
                        <Paper key={meetingType.id} withBorder p="md" radius="md">
                          <label>
                            <input
                              type="radio"
                              name="meetingType"
                              value={meetingType.id}
                              checked={selectedMeetingTypeId === meetingType.id}
                              onChange={() => selectMeetingType(meetingType.id)}
                            />
                            <Stack gap="xs">
                              <Title order={2} size="h3">
                                {meetingType.name}
                              </Title>
                              {meetingType.description && <Text>{meetingType.description}</Text>}
                              <Text c="dimmed">{meetingType.durationMinutes} минут</Text>
                            </Stack>
                          </label>
                        </Paper>
                      ))}
                    </SimpleGrid>
                  </fieldset>

                  {availabilityState === 'loading' && (
                    <Text role="status">Загружаем Доступное время…</Text>
                  )}

                  {availabilityState === 'error' && (
                    <Alert color="red" role="alert" title="Не удалось загрузить Доступное время">
                      <Stack gap="sm" align="flex-start">
                        <Text>Проверьте соединение и попробуйте ещё раз.</Text>
                        <Button onClick={retryAvailability}>Повторить загрузку времени</Button>
                      </Stack>
                    </Alert>
                  )}

                  {availabilityState === 'loaded' && availableStarts.length === 0 && (
                    <Text role="status">На ближайшие 14 дней свободного времени нет.</Text>
                  )}

                  {availabilityState === 'loaded' && availableStarts.length > 0 && (
                    <Stack gap="sm">
                      <label htmlFor="availability-date">Выберите дату</label>
                      <select
                        id="availability-date"
                        value={selectedDate}
                        onChange={(event) => {
                          setSelectedDate(event.currentTarget.value)
                          setSelectedStart('')
                        }}
                      >
                        {[...startsByDate.keys()].sort().map((date) => (
                          <option key={date} value={date}>
                            {formatMoscowDate(date)}
                          </option>
                        ))}
                      </select>

                      <fieldset>
                        <legend>Выберите время</legend>
                        <SimpleGrid cols={{ base: 2, sm: 4 }}>
                          {selectedDateStarts.map((startsAt) => {
                            const time = formatMoscowTime(startsAt)

                            return (
                              <label key={startsAt}>
                                <input
                                  type="radio"
                                  name="availableStart"
                                  value={startsAt}
                                  checked={selectedStart === startsAt}
                                  onChange={() => {
                                    setSelectedStart(startsAt)
                                    setBookingError('')
                                  }}
                                />
                                {time}
                              </label>
                            )
                          })}
                        </SimpleGrid>
                      </fieldset>
                    </Stack>
                  )}
                </>
              )}

              {bookingError && (
                <Alert color="red" role="alert" title="Не удалось создать Запись">
                  {bookingError}
                </Alert>
              )}

              {!booking && selectedStart && (
                <form onSubmit={submitBooking}>
                  <Stack gap="sm">
                    <Title order={2}>Ваши контакты</Title>
                    <TextInput
                      label="Имя"
                      value={guestName}
                      maxLength={100}
                      required
                      disabled={isSubmitting}
                      error={fieldErrors.guestName}
                      onChange={(event) => {
                        setGuestName(event.currentTarget.value)
                        setFieldErrors((current) => ({ ...current, guestName: undefined }))
                      }}
                    />
                    <TextInput
                      label="Email"
                      type="email"
                      value={guestEmail}
                      maxLength={254}
                      required
                      disabled={isSubmitting}
                      error={fieldErrors.guestEmail}
                      onChange={(event) => {
                        setGuestEmail(event.currentTarget.value)
                        setFieldErrors((current) => ({ ...current, guestEmail: undefined }))
                      }}
                    />
                    <Button type="submit" disabled={isSubmitting || !selectedMeetingTypeId}>
                      {isSubmitting ? 'Отправляем Запись…' : 'Подтвердить запись'}
                    </Button>
                  </Stack>
                </form>
              )}
            </>
          )}

          <Button component={Link} to="/owner" variant="subtle">
            Перейти к интерфейсу Владельца календаря
          </Button>
        </Stack>
      </Paper>
    </Container>
  )
}

export default ReservationPage
