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
import { useState, type FormEvent } from 'react'
import { adminMeetingTypesCreate, type MeetingType } from '../generated/api'

const durationOptions = Array.from({ length: 12 }, (_, index) => String((index + 1) * 15))

function OwnerPage() {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [durationMinutes, setDurationMinutes] = useState('30')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState('')
  const [createdMeetingType, setCreatedMeetingType] = useState<MeetingType | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (isSubmitting) {
      return
    }

    setFieldErrors({})
    setFormError('')
    setCreatedMeetingType(null)

    const trimmedName = name.trim()
    if (!trimmedName) {
      setFieldErrors({ name: 'Укажите название Типа встречи' })
      return
    }

    setIsSubmitting(true)

    try {
      const trimmedDescription = description.trim()
      const response = await adminMeetingTypesCreate({
        name: trimmedName,
        ...(trimmedDescription ? { description: trimmedDescription } : {}),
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
        </Stack>
      </Paper>
    </Container>
  )
}

export default OwnerPage
