import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { useBilling } from '@/components/useBilling';

const invoke = vi.fn();
let checkoutOptions: { fetchClientSecret: () => Promise<string> } | null = null;

vi.mock('@/AuthContext', () => ({
	useAuth: () => ({ supabase: { functions: { invoke } } }),
}));
vi.mock('@stripe/stripe-js', () => ({ loadStripe: () => Promise.resolve(null) }));
vi.mock('@stripe/react-stripe-js', () => ({
	EmbeddedCheckoutProvider: ({
		options,
		children,
	}: {
		options: { fetchClientSecret: () => Promise<string> };
		children: React.ReactNode;
	}) => {
		checkoutOptions = options;
		return children;
	},
	EmbeddedCheckout: () => <div>Stripe checkout</div>,
}));

beforeAll(() => {
	HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
		this.setAttribute('open', '');
	};
	HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
		this.removeAttribute('open');
	};
});

beforeEach(() => {
	invoke.mockReset();
	checkoutOptions = null;
});

function Harness() {
	const { openBilling, billingDialogs } = useBilling();
	return (
		<>
			<button onClick={() => openBilling(false)}>Plans</button>
			<button onClick={() => openBilling(true)}>Portal</button>
			{billingDialogs}
		</>
	);
}

it('lists the three plans and opens checkout for the chosen one', async () => {
	render(<Harness />);
	fireEvent.click(screen.getByRole('button', { name: 'Plans' }));
	expect(screen.getByText('$3.49')).toBeInTheDocument();
	expect(screen.getByText('$4.99')).toBeInTheDocument();
	expect(screen.getByText('$29.99')).toBeInTheDocument();

	fireEvent.click(screen.getByRole('button', { name: 'Choose annual' }));
	expect(screen.getByText('Inkstroke Premium · Annual')).toBeInTheDocument();
	expect(screen.getByText('Stripe checkout')).toBeInTheDocument();

	invoke.mockResolvedValueOnce({ data: { clientSecret: 'cs_test' }, error: null });
	await expect(checkoutOptions!.fetchClientSecret()).resolves.toBe('cs_test');
	expect(invoke).toHaveBeenCalledWith('create-checkout-session', {
		body: { plan: 'annual' },
	});
});

it('shows a checkout error when no session is returned', async () => {
	render(<Harness />);
	fireEvent.click(screen.getByRole('button', { name: 'Plans' }));
	fireEvent.click(screen.getByRole('button', { name: 'Choose weekly' }));
	invoke.mockResolvedValueOnce({ data: null, error: new Error('boom') });
	await expect(checkoutOptions!.fetchClientSecret()).rejects.toThrow('boom');
	expect(await screen.findByRole('alert')).toHaveTextContent('Could not start checkout');
});

it('returns to plans, ignores backdrop clicks during checkout and resets on close', () => {
	render(<Harness />);
	fireEvent.click(screen.getByRole('button', { name: 'Plans' }));
	fireEvent.click(screen.getByRole('button', { name: 'Choose monthly' }));
	fireEvent.click(screen.getByRole('dialog'));
	expect(screen.getByText('Inkstroke Premium · Monthly')).toBeInTheDocument();

	fireEvent.click(screen.getByRole('button', { name: 'All plans' }));
	expect(screen.getByRole('button', { name: 'Choose monthly' })).toBeInTheDocument();

	fireEvent.click(screen.getByRole('button', { name: 'Choose monthly' }));
	fireEvent.click(screen.getByRole('button', { name: 'Close' }));
	expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
	fireEvent.click(screen.getByRole('button', { name: 'Plans' }));
	expect(screen.getByRole('button', { name: 'Choose monthly' })).toBeInTheDocument();

	fireEvent.click(screen.getByRole('dialog'));
	expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

function pageShow(persisted: boolean) {
	const event = new Event('pageshow');
	Object.defineProperty(event, 'persisted', { value: persisted });
	act(() => {
		window.dispatchEvent(event);
	});
}

it('closes the portal redirect when the page is restored with the Back button', () => {
	invoke.mockReturnValueOnce(new Promise(() => {}));
	render(<Harness />);
	fireEvent.click(screen.getByRole('button', { name: 'Portal' }));
	expect(screen.getByRole('status')).toHaveTextContent('Redirecting…');

	// A normal page load keeps it; a restore from the back-forward cache closes it.
	pageShow(false);
	expect(screen.getByRole('dialog')).toBeInTheDocument();
	pageShow(true);
	expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

it('keeps the portal redirect open and lets a failure be dismissed', async () => {
	let fail!: (value: unknown) => void;
	invoke.mockReturnValueOnce(new Promise((resolve) => (fail = resolve)));
	render(<Harness />);
	fireEvent.click(screen.getByRole('button', { name: 'Portal' }));
	expect(invoke).toHaveBeenCalledWith('create-portal-session');
	expect(screen.getByRole('status')).toHaveTextContent('Redirecting…');

	fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }));
	expect(screen.getByRole('dialog')).toBeInTheDocument();

	fail({ data: null, error: new Error('nope') });
	expect(await screen.findByRole('alert')).toHaveTextContent(
		'Failed to redirect to subscriptions page',
	);
	fireEvent.click(screen.getByRole('button', { name: 'Close' }));
	expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});
