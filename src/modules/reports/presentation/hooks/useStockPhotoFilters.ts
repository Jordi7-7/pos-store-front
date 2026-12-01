import { useEffect, useState } from 'react';
import type { StockPhotosQuery } from '../../application/ports/reports.repository';
import { PhotoPresenceFilter, StockPhotoFilter } from '../../domain/enums/stock-photo.enums';

const SEARCH_DELAY_MS = 300;

/** Filtros y página del inventario con fotos. Cambiar cualquier filtro vuelve a la primera página. */
export function useStockPhotoFilters(branchId: string | undefined) {
  const [categoryIds, setCategoryIds] = useState<string[]>([]);
  const [term, setTerm] = useState('');
  const [search, setSearch] = useState('');
  const [stockFilter, setStockFilter] = useState<StockPhotoFilter>(StockPhotoFilter.ALL);
  const [lowStockMax, setLowStockMax] = useState(3);
  const [photoFilter, setPhotoFilter] = useState<PhotoPresenceFilter>(PhotoPresenceFilter.ALL);
  const [limit, setLimit] = useState(25);

  useEffect(() => {
    const timer = setTimeout(() => setSearch(term.trim()), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [term]);

  const filters: StockPhotosQuery = {
    branchId,
    categoryIds,
    search,
    stockFilter,
    lowStockMax: stockFilter === StockPhotoFilter.LOW ? lowStockMax : undefined,
    photoFilter,
  };

  // La página se recuerda junto a los filtros con los que se eligió
  const filtersKey = JSON.stringify(filters);
  const [chosen, setChosen] = useState({ filtersKey, page: 1 });
  const page = chosen.filtersKey === filtersKey ? chosen.page : 1;

  return {
    filters,
    page,
    limit,
    setPage: (next: number) => setChosen({ filtersKey, page: next }),
    setLimit: (next: number) => {
      setLimit(next);
      setChosen({ filtersKey, page: 1 });
    },
    term,
    setTerm,
    categoryIds,
    setCategoryIds,
    stockFilter,
    setStockFilter,
    lowStockMax,
    setLowStockMax,
    photoFilter,
    setPhotoFilter,
  };
}

export type StockPhotoFiltersState = ReturnType<typeof useStockPhotoFilters>;
