const MOSCOW_TIME_ZONE = 'Europe/Moscow'

const moscowDateParts = new Intl.DateTimeFormat('en-CA', {
  timeZone: MOSCOW_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

const moscowDateLabel = new Intl.DateTimeFormat('ru-RU', {
  timeZone: MOSCOW_TIME_ZONE,
  weekday: 'long',
  day: 'numeric',
  month: 'long',
})

const moscowTimeLabel = new Intl.DateTimeFormat('ru-RU', {
  timeZone: MOSCOW_TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

const moscowDateTimeLabel = new Intl.DateTimeFormat('ru-RU', {
  timeZone: MOSCOW_TIME_ZONE,
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

export function getMoscowDateKey(instant: string): string {
  const dateParts = Object.fromEntries(
    moscowDateParts.formatToParts(new Date(instant)).map(({ type, value }) => [type, value]),
  )

  return `${dateParts.year}-${dateParts.month}-${dateParts.day}`
}

export function formatMoscowDate(dateKey: string): string {
  return moscowDateLabel.format(new Date(`${dateKey}T12:00:00+03:00`))
}

export function formatMoscowTime(instant: string): string {
  return moscowTimeLabel.format(new Date(instant))
}

export function formatMoscowDateTime(instant: string): string {
  return moscowDateTimeLabel.format(new Date(instant))
}
