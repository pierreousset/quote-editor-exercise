import { Link as RouterLink, useParams } from 'react-router'
import {
  Box,
  Button,
  Card,
  Flex,
  Heading,
  HStack,
  Stack,
  Table,
  Text,
} from '@chakra-ui/react'
import { StatusBadge } from '../components/StatusBadge'
import { FIXTURE_QUOTES } from '../fixtures/quotes'
import {
  formatDate,
  formatMoney,
  formatQuantity,
  formatVatRate,
} from '../lib/format'
import { NotFoundPage } from './NotFoundPage'

// Écran de départ : affiche des données fictives.
// À faire : charger le devis (GET /quotes/:id) et brancher les actions.
export const QuoteDetailPage = () => {
  const { quoteId } = useParams()
  const quote = FIXTURE_QUOTES.find(
    (candidate) => candidate.id === Number(quoteId)
  )

  if (!quote) return <NotFoundPage />

  return (
    <Stack gap="6">
      <Flex justify="space-between" align="start" gap="4" wrap="wrap">
        <Stack gap="2">
          <HStack gap="3">
            <Heading size="2xl">{quote.number}</Heading>
            <StatusBadge status={quote.status} />
          </HStack>
          <Text color="fg.muted">
            Émis le {formatDate(quote.issued_on)} · valable jusqu’au{' '}
            {formatDate(quote.valid_until)}
          </Text>
        </Stack>

        <HStack gap="2">
          <Button variant="outline" asChild>
            <RouterLink to={`/quotes/${quote.id}/edit`}>Modifier</RouterLink>
          </Button>
          <Button variant="outline" colorPalette="red">
            Supprimer
          </Button>
          <Button>Envoyer au client</Button>
        </HStack>
      </Flex>

      <Card.Root variant="outline" maxWidth="md">
        <Card.Body gap="1">
          <Text fontWeight="semibold">
            {quote.customer.first_name} {quote.customer.last_name}
          </Text>
          <Text>{quote.customer.street}</Text>
          <Text>
            {quote.customer.postal_code} {quote.customer.city}
          </Text>
          <Text color="fg.muted">
            {quote.customer.email} · {quote.customer.phone}
          </Text>
        </Card.Body>
      </Card.Root>

      <Table.Root size="sm" variant="outline">
        <Table.Header>
          <Table.Row>
            <Table.ColumnHeader>Désignation</Table.ColumnHeader>
            <Table.ColumnHeader textAlign="end">Quantité</Table.ColumnHeader>
            <Table.ColumnHeader textAlign="end">
              Prix unitaire HT
            </Table.ColumnHeader>
            <Table.ColumnHeader textAlign="end">TVA</Table.ColumnHeader>
            <Table.ColumnHeader textAlign="end">Total HT</Table.ColumnHeader>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {quote.lines.map((line) => (
            <Table.Row key={line.id}>
              <Table.Cell>{line.label}</Table.Cell>
              <Table.Cell textAlign="end">
                {formatQuantity(line.quantity, line.unit)}
              </Table.Cell>
              <Table.Cell textAlign="end">
                {formatMoney(line.unit_price_excl_tax)}
              </Table.Cell>
              <Table.Cell textAlign="end">
                {formatVatRate(line.vat_rate)}
              </Table.Cell>
              <Table.Cell textAlign="end">
                {formatMoney(line.total_excl_tax)}
              </Table.Cell>
            </Table.Row>
          ))}
        </Table.Body>
      </Table.Root>

      <Box alignSelf="end" minWidth="64">
        <Flex justify="space-between">
          <Text>Total HT</Text>
          <Text>{formatMoney(quote.totals.excl_tax)}</Text>
        </Flex>
        <Flex justify="space-between">
          <Text>TVA</Text>
          <Text>{formatMoney(quote.totals.tax)}</Text>
        </Flex>
        <Flex
          justify="space-between"
          fontWeight="bold"
          borderTopWidth="1px"
          marginTop="2"
          paddingTop="2"
        >
          <Text>Total TTC</Text>
          <Text>{formatMoney(quote.totals.incl_tax)}</Text>
        </Flex>
      </Box>
    </Stack>
  )
}
