import { Container, MantineProvider, Paper, Stack, Text, Title } from '@mantine/core'

function App() {
  return (
    <MantineProvider>
      <Container size="sm" py="xl">
        <Paper withBorder p="xl" radius="md">
          <Stack gap="sm">
            <Title order={1}>Каркас приложения</Title>
            <Text c="dimmed">
              Frontend на React, Vite и Mantine готов к разработке.
            </Text>
          </Stack>
        </Paper>
      </Container>
    </MantineProvider>
  )
}

export default App
