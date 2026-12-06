import { createTheme, MantineProvider } from '@mantine/core'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import BookingPage from './pages/BookingPage.tsx'
import HomePage from './pages/HomePage.tsx'

const theme = createTheme({
  primaryColor: 'indigo',
})

function App() {
  return (
    <MantineProvider theme={theme}>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/booking" element={<BookingPage />} />
        </Routes>
      </BrowserRouter>
    </MantineProvider>
  )
}

export default App
