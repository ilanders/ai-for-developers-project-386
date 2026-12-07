import { Alert, Button, Container, Paper, SimpleGrid, Stack, Text, Title } from '@mantine/core'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { publicMeetingTypesList, type MeetingType } from '../generated/api'

function ReservationPage() {
  const [meetingTypes, setMeetingTypes] = useState<MeetingType[]>([])
  const [loadState, setLoadState] = useState<'loading' | 'loaded' | 'error'>('loading')
  const [requestNumber, setRequestNumber] = useState(0)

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

  function retryLoading() {
    setLoadState('loading')
    setRequestNumber((currentRequestNumber) => currentRequestNumber + 1)
  }

  return (
    <Container size="sm" py="xl">
      <Paper withBorder p="xl" radius="lg">
        <Stack gap="md">
          <Title order={1}>Запись на встречу</Title>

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
            <SimpleGrid cols={{ base: 1, sm: 2 }}>
              {meetingTypes.map((meetingType) => (
                <Paper key={meetingType.id} withBorder p="md" radius="md">
                  <Stack gap="xs">
                    <Title order={2} size="h3">
                      {meetingType.name}
                    </Title>
                    {meetingType.description && <Text>{meetingType.description}</Text>}
                    <Text c="dimmed">{meetingType.durationMinutes} минут</Text>
                  </Stack>
                </Paper>
              ))}
            </SimpleGrid>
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
