import { Link as RouterLink, Route, Routes } from 'react-router'
import { Box, Container, Flex, Text } from '@chakra-ui/react'
import { NotFoundPage } from './pages/NotFoundPage'
import { QuoteCreatePage } from './pages/QuoteCreatePage'
import { QuoteDetailPage } from './pages/QuoteDetailPage'
import { QuoteEditPage } from './pages/QuoteEditPage'
import { QuoteListPage } from './pages/QuoteListPage'

export const App = () => (
  <Box minHeight="100vh" bg="bg.subtle">
    <Box as="header" bg="bg" borderBottomWidth="1px">
      <Container maxWidth="6xl">
        <Flex height="14" align="center">
          <RouterLink to="/">
            <Text fontWeight="bold" letterSpacing="tight">
              Devis
            </Text>
          </RouterLink>
        </Flex>
      </Container>
    </Box>

    <Container as="main" maxWidth="6xl" paddingY="8">
      <Routes>
        <Route index element={<QuoteListPage />} />
        <Route path="quotes/new" element={<QuoteCreatePage />} />
        <Route path="quotes/:quoteId" element={<QuoteDetailPage />} />
        <Route path="quotes/:quoteId/edit" element={<QuoteEditPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Container>
  </Box>
)
