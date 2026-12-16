import { Badge } from '@chakra-ui/react'
import type { QuoteStatus } from '../api/types'
import { STATUS_LABELS } from '../lib/format'

const COLORS: Record<QuoteStatus, string> = {
  draft: 'gray',
  sent: 'blue',
  accepted: 'green',
  declined: 'red',
}

export const StatusBadge = ({ status }: { status: QuoteStatus }) => (
  <Badge colorPalette={COLORS[status]} variant="subtle">
    {STATUS_LABELS[status]}
  </Badge>
)
