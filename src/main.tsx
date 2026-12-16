import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ApiProvider } from './api/ApiProvider'
import { App } from './App'
import { Toaster } from './components/Toaster'

const queryClient = new QueryClient()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ChakraProvider value={defaultSystem}>
      <ApiProvider
        baseUrl={import.meta.env.VITE_API_BASE_URL}
        token={import.meta.env.VITE_API_TOKEN}
      >
        <QueryClientProvider client={queryClient}>
          <BrowserRouter>
            <App />
          </BrowserRouter>
          <Toaster />
        </QueryClientProvider>
      </ApiProvider>
    </ChakraProvider>
  </StrictMode>
)
