import { Link as RouterLink } from 'react-router'
import { Button, EmptyState, VStack } from '@chakra-ui/react'

export const NotFoundPage = () => (
  <EmptyState.Root>
    <EmptyState.Content>
      <VStack textAlign="center">
        <EmptyState.Title>Page introuvable</EmptyState.Title>
        <EmptyState.Description>
          Ce devis n’existe pas ou a été supprimé.
        </EmptyState.Description>
      </VStack>
      <Button variant="outline" asChild>
        <RouterLink to="/">Retour aux devis</RouterLink>
      </Button>
    </EmptyState.Content>
  </EmptyState.Root>
)
