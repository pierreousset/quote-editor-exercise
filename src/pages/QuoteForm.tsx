import { Link as RouterLink } from 'react-router'
import {
  Box,
  Button,
  Field,
  Flex,
  Grid,
  Heading,
  HStack,
  Input,
  NumberInput,
  Stack,
  Text,
} from '@chakra-ui/react'
import { CustomerSelect } from '../components/CustomerSelect'
import { ProductSelect } from '../components/ProductSelect'

const LINE_GRID = '3fr 1fr 1fr 1fr 1fr auto'

interface QuoteFormProps {
  title: string
  submitLabel: string
  cancelTo: string
}

// Formulaire partagé par la création et la modification.
// Écran de départ : les champs ne sont reliés à aucun état. À faire : gérer
// le formulaire, ses lignes, la validation et l'enregistrement.
export const QuoteForm = ({ title, submitLabel, cancelTo }: QuoteFormProps) => (
  <Stack as="form" gap="8">
    <Flex justify="space-between" align="center">
      <Heading size="2xl">{title}</Heading>
      <HStack gap="2">
        <Button variant="ghost" asChild>
          <RouterLink to={cancelTo}>Annuler</RouterLink>
        </Button>
        <Button type="submit">{submitLabel}</Button>
      </HStack>
    </Flex>

    <Grid templateColumns={{ base: '1fr', md: '2fr 1fr 1fr' }} gap="4">
      <Field.Root>
        <Field.Label>Client</Field.Label>
        <CustomerSelect value={null} onChange={() => {}} />
      </Field.Root>
      <Field.Root>
        <Field.Label>Date d’émission</Field.Label>
        <Input type="date" />
      </Field.Root>
      <Field.Root>
        <Field.Label>Valable jusqu’au</Field.Label>
        <Input type="date" />
      </Field.Root>
    </Grid>

    <Stack gap="3">
      <Heading size="md">Prestations</Heading>
      <Grid templateColumns={LINE_GRID} gap="3" fontSize="sm" color="fg.muted">
        <Text>Produit</Text>
        <Text>Quantité</Text>
        <Text textAlign="end">Prix unitaire HT</Text>
        <Text textAlign="end">TVA</Text>
        <Text textAlign="end">Total HT</Text>
        <Box width="20" />
      </Grid>
      <Grid templateColumns={LINE_GRID} gap="3" alignItems="center">
        <ProductSelect value={null} onChange={() => {}} />
        <NumberInput.Root min={0} step={1}>
          <NumberInput.Control />
          <NumberInput.Input />
        </NumberInput.Root>
        <Text textAlign="end">—</Text>
        <Text textAlign="end">—</Text>
        <Text textAlign="end">—</Text>
        <Button variant="ghost" colorPalette="red" size="sm" width="20">
          Retirer
        </Button>
      </Grid>
      <Box>
        <Button variant="outline" size="sm">
          Ajouter une prestation
        </Button>
      </Box>
    </Stack>
  </Stack>
)
