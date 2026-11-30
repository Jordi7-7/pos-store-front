import { useCallback } from 'react';
import { skipToken, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTenantId } from '@/modules/auth/presentation/hooks/useSession';
import type { ExchangeContentInput } from '../../../application/ports/sales.repository';
import { salesRepository } from '../../../infrastructure/dependencies';

const QUOTE_KEY = 'exchange-quote';

/** Los importes del cambio según el servidor, que se vuelven a pedir cada vez que cambia lo que se devuelve o se lleva. */
export function useExchangeQuote(content: ExchangeContentInput | null) {
  const tenantId = useTenantId();
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: [QUOTE_KEY, tenantId, content],
    queryFn: content ? () => salesRepository.quoteExchange(content) : skipToken,
    retry: false,
    gcTime: 0,
  });
  /** Descarta lo calculado: los importes cambiaron en el servidor. */
  const refreshQuote = useCallback(() => queryClient.invalidateQueries({ queryKey: [QUOTE_KEY] }), [queryClient]);

  return { quote: content ? query.data : undefined, isQuoting: query.isFetching, quoteError: content ? query.error : null, refreshQuote };
}
