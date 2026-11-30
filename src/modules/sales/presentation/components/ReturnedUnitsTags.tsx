import React from 'react';

const TAG = 'inline-flex h-5 items-center whitespace-nowrap rounded-full px-2 text-xs font-medium';

/** De una línea vendida, cuántas unidades se cambiaron y cuántas se devolvieron. */
export const ReturnedUnitsTags: React.FC<{ refundedQty: number; exchangedQty: number }> = ({ refundedQty, exchangedQty }) => {
  const returnedQty = Math.round((refundedQty - exchangedQty) * 100) / 100;
  if (refundedQty <= 0) return null;
  return (
    <span className="inline-flex flex-wrap gap-1">
      {exchangedQty > 0 && (
        <span className={`${TAG} bg-indigo-500/10 text-indigo-700`}>
          {exchangedQty} {exchangedQty === 1 ? 'cambiada' : 'cambiadas'}
        </span>
      )}
      {returnedQty > 0 && (
        <span className={`${TAG} bg-rose-500/10 text-rose-700`}>
          {returnedQty} {returnedQty === 1 ? 'devuelta' : 'devueltas'}
        </span>
      )}
    </span>
  );
};
