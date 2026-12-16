import { Link as RouterLink } from 'react-router'
import {
  Button,
  Flex,
  Heading,
  Link,
  Stack,
  Table,
  Text,
} from '@chakra-ui/react'
import { StatusBadge } from '../components/StatusBadge'
import { FIXTURE_SUMMARIES } from '../fixtures/quotes'
import { formatDate, formatMoney } from '../lib/format'

// Écran de départ : affiche des données fictives.
// À faire : charger les devis depuis l'API (GET /quotes), paginer, filtrer.
export const QuoteListPage = () => {
  const quotes = FIXTURE_SUMMARIES

  return (
    <Stack gap="6">
      <Flex justify="space-between" align="center">
        <Heading size="2xl">Devis</Heading>
        <Button asChild>
          <RouterLink to="/quotes/new">Nouveau devis</RouterLink>
        </Button>
      </Flex>

      <Table.Root size="sm" variant="outline">
        <Table.Header>
          <Table.Row>
            <Table.ColumnHeader>Numéro</Table.ColumnHeader>
            <Table.ColumnHeader>Client</Table.ColumnHeader>
            <Table.ColumnHeader>Statut</Table.ColumnHeader>
            <Table.ColumnHeader>Émis le</Table.ColumnHeader>
            <Table.ColumnHeader>Valable jusqu’au</Table.ColumnHeader>
            <Table.ColumnHeader textAlign="end">Montant TTC</Table.ColumnHeader>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {quotes.map((quote) => (
            <Table.Row key={quote.id}>
              <Table.Cell>
                <Link asChild fontWeight="medium">
                  <RouterLink to={`/quotes/${quote.id}`}>
                    {quote.number}
                  </RouterLink>
                </Link>
              </Table.Cell>
              <Table.Cell>
                {quote.customer.first_name} {quote.customer.last_name}
                <Text as="span" color="fg.muted">
                  {' '}
                  · {quote.customer.city}
                </Text>
              </Table.Cell>
              <Table.Cell>
                <StatusBadge status={quote.status} />
              </Table.Cell>
              <Table.Cell>{formatDate(quote.issued_on)}</Table.Cell>
              <Table.Cell>{formatDate(quote.valid_until)}</Table.Cell>
              <Table.Cell textAlign="end">
                {formatMoney(quote.totals.incl_tax)}
              </Table.Cell>
            </Table.Row>
          ))}
        </Table.Body>
      </Table.Root>
    </Stack>
  )
}
