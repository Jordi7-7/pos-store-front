import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { PrintInterruptedNotice } from './PrintInterruptedNotice';

const setup = (props: Partial<React.ComponentProps<typeof PrintInterruptedNotice>> = {}) => {
  const onContinue = vi.fn();
  const onDismiss = vi.fn();
  render(<PrintInterruptedNotice sent={48} total={163} alreadyPrinted={0} onContinue={onContinue} onDismiss={onDismiss} {...props} />);
  return { onContinue, onDismiss, input: screen.getByLabelText('Etiquetas que ya salieron') };
};

describe('aviso de un envío detenido', () => {
  it('cuenta lo que se mandó y de dónde arranca el contador', () => {
    setup({ alreadyPrinted: 20 });
    expect(screen.getByText(/mandó 48 de 163/)).toBeInTheDocument();
    expect(screen.getByLabelText('Etiquetas que ya salieron')).toHaveValue(20);
    expect(screen.getByRole('button', { name: 'Imprimir las 143 que faltan' })).toBeEnabled();
  });

  it('al escribir cuántas salieron, calcula lo que falta y continúa desde ahí', async () => {
    const { onContinue, input } = setup();
    await userEvent.clear(input);
    await userEvent.type(input, '20');
    await userEvent.click(screen.getByRole('button', { name: 'Imprimir las 143 que faltan' }));
    expect(onContinue).toHaveBeenCalledWith(20);
  });

  it('los botones − y + ajustan la cuenta sin salirse de 0 ni del total', async () => {
    const { input } = setup({ total: 3 });
    await userEvent.click(screen.getByRole('button', { name: 'Una etiqueta menos' }));
    expect(input).toHaveValue(0);
    for (let i = 0; i < 5; i++) await userEvent.click(screen.getByRole('button', { name: 'Una etiqueta más' }));
    expect(input).toHaveValue(2);
  });

  it('un número fuera de rango o vacío bloquea el botón y avisa', async () => {
    const { onContinue, input } = setup();
    await userEvent.clear(input);
    expect(screen.getByRole('button', { name: 'Continuar' })).toBeDisabled();
    await userEvent.type(input, '163');
    expect(screen.getByText(/entre 0 y 162/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Continuar' })).toBeDisabled();
    expect(onContinue).not.toHaveBeenCalled();
  });

  it('Enter continúa y cerrar el aviso lo descarta', async () => {
    const { onContinue, onDismiss, input } = setup();
    await userEvent.clear(input);
    await userEvent.type(input, '7{Enter}');
    expect(onContinue).toHaveBeenCalledWith(7);
    await userEvent.click(screen.getByRole('button', { name: 'Cerrar aviso' }));
    expect(onDismiss).toHaveBeenCalled();
  });

  it('mientras imprime, no deja tocar nada', () => {
    setup({ disabled: true });
    expect(screen.getByRole('button', { name: 'Imprimir las 163 que faltan' })).toBeDisabled();
    expect(screen.getByLabelText('Etiquetas que ya salieron')).toBeDisabled();
  });
});
