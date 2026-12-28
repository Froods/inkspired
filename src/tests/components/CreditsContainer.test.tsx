import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import CreditsContainer from '@/components/CreditsContainer';

it('shows Premium as a plain label that does nothing when clicked', () => {
	const onBilling = vi.fn();
	render(<CreditsContainer credits={0} premium onBilling={onBilling} />);
	expect(screen.queryByRole('button')).not.toBeInTheDocument();
	fireEvent.click(screen.getByText('Premium'));
	expect(onBilling).not.toHaveBeenCalled();
});

it('opens the plans from the drops balance without Premium', () => {
	const onBilling = vi.fn();
	render(<CreditsContainer credits={1} premium={false} onBilling={onBilling} />);
	fireEvent.click(screen.getByRole('button', { name: '1 drop' }));
	expect(onBilling).toHaveBeenCalledWith(false);
});
