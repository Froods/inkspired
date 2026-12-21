import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeAll, beforeEach, expect, it, vi } from 'vitest';
import MyProfile from '@/pages/MyProfile';

const state = vi.hoisted(() => ({
	claims: { sub: 'u1' } as { sub: string } | null,
	profile: { has_access: false, credits: 2 } as Record<string, unknown>,
}));
const auth = vi.hoisted(() => ({
	getUser: vi.fn(),
	updateUser: vi.fn(),
	refreshSession: vi.fn(),
	signOut: vi.fn(),
}));
const invoke = vi.hoisted(() => vi.fn());

vi.mock('@/AuthContext', () => {
	const query = {
		select: () => query,
		eq: () => query,
		single: async () => ({ data: state.profile }),
	};
	const supabase = { auth, from: () => query, functions: { invoke } };
	return { useAuth: () => ({ claims: state.claims, supabase }) };
});
vi.mock('@/components/Sidebar', () => ({ default: () => null }));

beforeAll(() => {
	HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
		this.setAttribute('open', '');
	};
	HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
		this.removeAttribute('open');
	};
});

beforeEach(() => {
	state.claims = { sub: 'u1' };
	state.profile = { has_access: false, credits: 2 };
	Object.values(auth).forEach((fn) => fn.mockReset());
	invoke.mockReset();
	auth.getUser.mockResolvedValue({
		data: { user: { id: 'u1', email: 'f@example.com', user_metadata: { display_name: 'Frederik' } } },
		error: null,
	});
	auth.updateUser.mockResolvedValue({ data: { user: { id: 'u1' } }, error: null });
	auth.refreshSession.mockResolvedValue({});
	auth.signOut.mockResolvedValue({});
});

const renderProfile = () =>
	render(
		<MemoryRouter initialEntries={['/profile']}>
			<Routes>
				<Route path="/" element={<p>Studio</p>} />
				<Route path="/profile" element={<MyProfile />} />
			</Routes>
		</MemoryRouter>,
	);

const type = (label: string, value: string) =>
	fireEvent.change(screen.getByLabelText(label), { target: { value } });

it('restricts the page for guests', () => {
	state.claims = null;
	renderProfile();
	expect(screen.getByRole('heading', { name: 'Access restricted' })).toBeInTheDocument();
	expect(screen.getByRole('button', { name: 'Log in or sign up' })).toBeInTheDocument();
});

it('shows account details and the plan', async () => {
	renderProfile();
	expect(await screen.findByLabelText('Email address')).toHaveValue('f@example.com');
	expect(screen.getByLabelText('Email address')).toBeDisabled();
	expect(screen.getByLabelText('Display name')).toHaveValue('Frederik');
	expect(screen.getByText('Free trial · 2 drops remaining')).toBeInTheDocument();
	expect(screen.getByRole('button', { name: 'View plans' })).toBeInTheDocument();
});

it('shows Premium and its billing action', async () => {
	state.profile = { has_access: true, credits: 0 };
	renderProfile();
	expect(await screen.findByText('Premium · Unlimited designs')).toBeInTheDocument();
	expect(screen.getByRole('button', { name: 'Manage subscription' })).toBeInTheDocument();
});

it('saves the display name and refreshes the session', async () => {
	renderProfile();
	await screen.findByLabelText('Display name');
	type('Display name', '  ');
	fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
	expect(await screen.findByRole('alert')).toHaveTextContent('Display name cannot be empty.');
	expect(auth.updateUser).not.toHaveBeenCalled();

	type('Display name', ' Fred ');
	expect(screen.queryByRole('alert')).not.toBeInTheDocument();
	fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
	expect(await screen.findByText('Display name updated successfully!')).toBeInTheDocument();
	expect(auth.updateUser).toHaveBeenCalledWith({ data: { display_name: 'Fred' } });
	expect(auth.refreshSession).toHaveBeenCalled();
});

it('validates and updates the password', async () => {
	renderProfile();
	await screen.findByLabelText('New password');
	const submit = screen.getByRole('button', { name: 'Update password' });
	expect(submit).toBeDisabled();
	type('New password', 'abc');
	type('Confirm password', 'abd');
	fireEvent.click(submit);
	expect(await screen.findByRole('alert')).toHaveTextContent('Passwords do not match.');
	type('Confirm password', 'abc');
	fireEvent.click(submit);
	expect(await screen.findByRole('alert')).toHaveTextContent(
		'Password must be at least 6 characters long.',
	);
	type('New password', 'abcdef');
	type('Confirm password', 'abcdef');
	fireEvent.click(submit);
	expect(await screen.findByText('Password updated successfully!')).toBeInTheDocument();
	expect(auth.updateUser).toHaveBeenCalledWith({ password: 'abcdef' });
	expect(screen.getByLabelText('New password')).toHaveValue('');
});

it('requires typing delete, then deletes, signs out and goes home', async () => {
	renderProfile();
	fireEvent.click(await screen.findByRole('button', { name: 'Delete account' }));
	const dialog = screen.getByRole('dialog');
	expect(dialog).toHaveTextContent('canceled immediately, with no refund');
	const confirm = within(dialog).getByRole('button', { name: 'Delete account' });
	expect(confirm).toBeDisabled();

	fireEvent.change(within(dialog).getByLabelText('Type delete to confirm'), {
		target: { value: 'DELETE' },
	});
	invoke.mockResolvedValueOnce({ error: new Error('Function failed') });
	fireEvent.click(confirm);
	expect(await within(dialog).findByRole('alert')).toHaveTextContent('Function failed');
	expect(auth.signOut).not.toHaveBeenCalled();

	invoke.mockResolvedValueOnce({ error: null });
	fireEvent.click(confirm);
	expect(await screen.findByText('Studio')).toBeInTheDocument();
	expect(invoke).toHaveBeenCalledWith('delete-account');
	expect(auth.signOut).toHaveBeenCalled();
});

it('cancels deletion with Escape', async () => {
	renderProfile();
	fireEvent.click(await screen.findByRole('button', { name: 'Delete account' }));
	fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }));
	await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
	expect(invoke).not.toHaveBeenCalled();
});

it('shows a loading card until the account has loaded', async () => {
	let finish!: (value: unknown) => void;
	auth.getUser.mockReturnValueOnce(new Promise((resolve) => (finish = resolve)));
	renderProfile();
	expect(screen.getByRole('status')).toHaveTextContent('Loading your profile…');
	expect(screen.queryByLabelText('Email address')).not.toBeInTheDocument();
	finish({
		data: { user: { id: 'u1', email: 'f@example.com', user_metadata: {} } },
		error: null,
	});
	expect(await screen.findByLabelText('Email address')).toHaveValue('f@example.com');
	expect(screen.queryByText('Loading your profile…')).not.toBeInTheDocument();
});
