import React from 'react';
import { ImageOff } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { useFormatters } from '@/modules/auth/presentation/hooks/useFormatters';
import type { StockPhotoBranch } from '../../../domain/entities/stock-photo.entity';
import { branchTotals, stockMatrix, stockTable, type StockCard, type StockTable } from '../../../domain/rules/stock-cards';
import { cardOptionsText, cardSubtitle, priceText, variantText } from '../../view-models/stock-photos.view-model';

const Quantity: React.FC<{ value: number }> = ({ value }) => <span className={`font-mono font-semibold ${value <= 0 ? 'text-destructive' : 'text-secondary'}`}>{value}</span>;

/** Tres o más atributos: una columna por cada uno, con su nombre. */
const AttributeTable: React.FC<{ table: StockTable }> = ({ table }) => {
  const cellClass = `border border-border-card py-1 align-middle ${table.columns.length > 3 ? 'px-1 text-xs' : 'px-1.5 text-[13px]'}`;
  // La cantidad se queda a la vista aunque la tabla no quepa (en el móvil se desplaza de lado)
  const quantityClass = `${cellClass} sticky right-0 bg-bg-card text-center`;
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse">
        <thead>
          <tr>
            {table.columns.map((column) => (
              <th key={column} className={`${cellClass} text-left text-xs font-semibold`}>{column}</th>
            ))}
            <th className={`${quantityClass} text-xs font-semibold`}>Cant.</th>
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row) => (
            <tr key={row.variantId}>
              {row.values.map((value, index) => (
                <td key={table.columns[index]} className={cellClass}>{value || <span className="text-muted-foreground">–</span>}</td>
              ))}
              <td className={quantityClass}>
                <Quantity value={row.quantity} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

const Quantities: React.FC<{ card: StockCard }> = ({ card }) => {
  const table = stockTable(card.variants);
  if (table) return <AttributeTable table={table} />;
  const matrix = stockMatrix(card.variants);
  if (matrix) {
    // Con muchas columnas (tallas) se aprieta la tabla para que entre en la tarjeta
    const cellClass = matrix.columns.length > 5 ? 'border border-border-card px-0.5 py-1 text-xs' : 'border border-border-card px-1.5 py-1 text-[13px]';
    return (
      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className={cellClass} aria-label={matrix.rowName} />
              {matrix.columns.map((column) => (
                <th key={column} className={`${cellClass} font-semibold`}>{column}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {matrix.rows.map((row) => (
              <tr key={row.label}>
                <th scope="row" className={`${cellClass} text-left font-medium`}>{row.label}</th>
                {row.cells.map((cell, index) => (
                  <td key={matrix.columns[index]} className={`${cellClass} text-center`}>
                    {cell === null ? <span className="text-muted-foreground">–</span> : <Quantity value={cell} />}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  if (card.variants.length === 1) return null;
  return (
    <ul className="flex flex-wrap gap-1.5 text-[13px]">
      {card.variants.map((variant) => (
        <li key={variant.variantId} className="rounded-lg border border-border-card px-2 py-0.5">
          {variantText(variant) || variant.sku}: <Quantity value={variant.quantity} />
        </li>
      ))}
    </ul>
  );
};

interface StockPhotoCardProps {
  card: StockCard;
  branches: StockPhotoBranch[];
  showPrice: boolean;
}

export const StockPhotoCard: React.FC<StockPhotoCardProps> = ({ card, branches, showPrice }) => {
  const fmt = useFormatters();
  const perBranch = branchTotals(card.variants, branches);
  const options = cardOptionsText(card);
  // Con cuatro o más atributos la tabla necesita el doble de ancho
  const wide = (stockTable(card.variants)?.columns.length ?? 0) > 3;

  return (
    <Card className={`flex flex-col gap-3 overflow-hidden p-3 ${wide ? 'sm:col-span-2' : ''}`} data-testid="stock-photo-card">
      <div className={`${wide ? 'mx-auto w-full max-w-sm' : ''} flex aspect-square items-center justify-center overflow-hidden rounded-lg bg-muted/30`}>
        {card.photo ? (
          <a href={card.photo.url} target="_blank" rel="noreferrer" title="Abrir la foto original" className="size-full">
            <img src={card.photo.url} alt={card.productName} loading="lazy" className="size-full object-contain" />
          </a>
        ) : (
          <span className="flex flex-col items-center gap-2 text-xs text-muted-foreground">
            <ImageOff className="size-8" />
            Sin foto
          </span>
        )}
      </div>
      <div>
        <h2 className="text-base font-semibold text-secondary">{card.productName}</h2>
        {options && <p className="text-sm font-medium text-secondary">{options}</p>}
        <p className="font-mono text-xs text-muted-foreground">{cardSubtitle(card)}</p>
      </div>
      <Quantities card={card} />
      <div className="mt-auto">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-sm text-secondary">
            Total: <span className={`font-mono text-2xl font-bold ${card.totalQuantity <= 0 ? 'text-destructive' : ''}`}>{card.totalQuantity}</span>
          </p>
          {showPrice && <p className="font-mono text-sm font-semibold text-secondary">{priceText(card, fmt)}</p>}
        </div>
        {perBranch.length > 0 && <p className="text-xs text-muted-foreground">{perBranch.map((branch) => `${branch.name}: ${branch.quantity}`).join(' · ')}</p>}
      </div>
    </Card>
  );
};
