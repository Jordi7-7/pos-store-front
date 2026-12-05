import React, { useState } from 'react';
import { useProductList } from '../../hooks/useProductList';
import { useCategories } from '../../hooks/useCategories';
import { ProductListTab } from '../ProductListTab';
import { DEFAULT_PRODUCT_LIST_FILTERS, type ProductListFilters } from '../../../domain/rules/product-list-filters';
import { PageHeader } from '@/shared/presentation/components/PageHeader';

export interface ProductsListViewProps {
  selectedBranchId: string;
}

export const ProductsListView: React.FC<ProductsListViewProps> = ({
  selectedBranchId,
}) => {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<ProductListFilters>(DEFAULT_PRODUCT_LIST_FILTERS);

  const { products, meta, isLoading: isLoadingProducts } = useProductList({
    page,
    limit,
    search,
    searchField: filters.searchField,
    searchMatch: filters.searchMatch,
    categoryId: filters.categoryId,
    type: filters.productType,
    branchId: selectedBranchId || undefined,
    stockStatus: filters.stockStatus,
  });
  const { categories } = useCategories();

  return (
    <div className="space-y-6">
      <PageHeader title="Productos" description="Gestiona tus artículos, precios, existencias y capas de costo por sucursal." />

      <ProductListTab
        products={products}
        isLoading={isLoadingProducts}
        categories={categories}
        selectedBranchId={selectedBranchId}
        meta={meta}
        onPageChange={setPage}
        onLimitChange={(nextLimit) => { setLimit(nextLimit); setPage(1); }}
        search={search}
        onSearchChange={setSearch}
        filters={filters}
        onFiltersChange={(next) => {
          setFilters(next);
          setPage(1);
        }}
      />
    </div>
  );
};

export default ProductsListView;
