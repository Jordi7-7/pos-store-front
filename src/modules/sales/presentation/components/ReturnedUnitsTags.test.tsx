import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ReturnedUnitsTags } from './ReturnedUnitsTags';

const textOf = (refundedQty: number, exchangedQty: number) => render(<ReturnedUnitsTags refundedQty={refundedQty} exchangedQty={exchangedQty} />).container.textContent;

describe('unidades que volvieron de una línea', () => {
  it('dice cuántas se cambiaron y cuántas se devolvieron', () => {
    expect(textOf(2, 1)).toBe('1 cambiada1 devuelta');
    expect(textOf(3, 3)).toBe('3 cambiadas');
    expect(textOf(2, 0)).toBe('2 devueltas');
    expect(textOf(0, 0)).toBe('');
  });
});
