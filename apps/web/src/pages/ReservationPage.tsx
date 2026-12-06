import { Container, Paper, Stack, Text, Title } from '@mantine/core'

function ReservationPage() {
  return (
    <Container size="sm" py="xl">
      <Paper withBorder p="xl" radius="lg">
        <Stack gap="sm">
          <Title order={1}>Запись на встречу</Title>
          <Text c="dimmed">Страница записи появится на следующем шаге.</Text>
        </Stack>
      </Paper>
    </Container>
  )
}

export default ReservationPage
