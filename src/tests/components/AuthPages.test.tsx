import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, expect, it, vi } from 'vitest';
import Login from '@/pages/Login';
import SignUp from '@/pages/SignUp';
import ForgotPassword from '@/pages/ForgotPassword';
import ResetPassword from '@/pages/ResetPassword';

const auth = {
	signInWithPassword: vi.fn(),
	signUp: vi.fn(),
	resetPasswordForEmail: vi.fn(),
	updateUser: vi.fn(),
};

vi.mock('@/AuthContext', () => ({
	useAuth: () => ({ supabase: { auth } }),
}));

beforeEach(() => Object.values(auth).forEach((fn) => fn.mockReset()));

function renderAt(path: string) {
	return render(
		<MemoryRouter initialEntries={[path]}>
			<Routes>
				<Route path="/" element={<p>Studio</p>} />
				<Route path="/login" element={<Login />} />
				<Route path="/signup" element={<SignUp />} />
				<Route path="/forgot-password" element={<ForgotPassword />} />
				<Route path="/reset-password" element={<ResetPassword />} />
			</Routes>
		</MemoryRouter>,
	);
}

const type = (label: string, value: string) =>
	fireEvent.change(screen.getByLabelText(label), { target: { value } });

it('logs in with email and password and maps invalid credentials', async () => {
	auth.signInWithPassword.mockResolvedValueOnce({
		error: { message: 'Invalid login credentials' },
	});
	renderAt('/login');
	type('Email', 'a@b.dk');
	type('Password', 'secret1');
	fireEvent.click(screen.getByRole('button', { name: 'Log in' }));
	expect(await screen.findByRole('alert')).toHaveTextContent(
		'Incorrect email or password.',
	);
	expect(auth.signInWithPassword).toHaveBeenCalledWith({
		email: 'a@b.dk',
		password: 'secret1',
	});

	auth.signInWithPassword.mockResolvedValueOnce({ error: null });
	fireEvent.click(screen.getByRole('button', { name: 'Log in' }));
	expect(await screen.findByText('Studio')).toBeInTheDocument();
});

it('toggles password visibility', () => {
	renderAt('/login');
	const input = screen.getByLabelText('Password');
	expect(input).toHaveAttribute('type', 'password');
	fireEvent.click(screen.getByRole('button', { name: 'Show password' }));
	expect(input).toHaveAttribute('type', 'text');
});

it('validates signup locally and reports existing accounts', async () => {
	renderAt('/signup');
	type('Email', 'a@b.dk');
	type('Password', 'abc');
	type('Confirm password', 'abd');
	fireEvent.click(screen.getByRole('button', { name: 'Sign up' }));
	expect(await screen.findByRole('alert')).toHaveTextContent('Passwords do not match.');
	type('Confirm password', 'abc');
	fireEvent.click(screen.getByRole('button', { name: 'Sign up' }));
	expect(await screen.findByRole('alert')).toHaveTextContent(
		'Password must be at least 6 characters long.',
	);
	expect(auth.signUp).not.toHaveBeenCalled();

	type('Password', 'abcdef');
	type('Confirm password', 'abcdef');
	auth.signUp.mockResolvedValueOnce({ data: { user: { identities: [] } }, error: null });
	fireEvent.click(screen.getByRole('button', { name: 'Sign up' }));
	expect(await screen.findByRole('alert')).toHaveTextContent(
		'An account with this email already exists.',
	);

	auth.signUp.mockResolvedValueOnce({ data: { user: { identities: [{}] } }, error: null });
	fireEvent.click(screen.getByRole('button', { name: 'Sign up' }));
	expect(await screen.findByText('Check your inbox')).toBeInTheDocument();
});

it('shows a readable message instead of "{}" when Supabase fails on its side', async () => {
	renderAt('/signup');
	type('Email', 'a@b.dk');
	type('Password', 'abcdef');
	type('Confirm password', 'abcdef');
	auth.signUp.mockResolvedValueOnce({ data: { user: null }, error: { message: '{}', status: 500 } });
	fireEvent.click(screen.getByRole('button', { name: 'Sign up' }));
	const alert = await screen.findByRole('alert');
	expect(alert).toHaveTextContent('Something went wrong on our side. Please try again in a moment.');
	expect(alert).not.toHaveTextContent('{}');
});

it('sends the recovery email back to /reset-password', async () => {
	auth.resetPasswordForEmail.mockResolvedValueOnce({ error: null });
	renderAt('/forgot-password');
	type('Email', 'a@b.dk');
	fireEvent.click(screen.getByRole('button', { name: 'Send reset link' }));
	expect(await screen.findByText('Check your inbox')).toBeInTheDocument();
	expect(auth.resetPasswordForEmail).toHaveBeenCalledWith('a@b.dk', {
		redirectTo: `${window.location.origin}/reset-password`,
	});
});

it('updates the password and redirects to login after 2.5 seconds', async () => {
	auth.updateUser.mockResolvedValueOnce({ error: null });
	renderAt('/reset-password');
	type('New password', 'abcdef');
	type('Confirm password', 'abcdef');
	fireEvent.click(screen.getByRole('button', { name: 'Update password' }));
	expect(await screen.findByText('Password updated')).toBeInTheDocument();
	expect(auth.updateUser).toHaveBeenCalledWith({ password: 'abcdef' });

	const shown = Date.now();
	expect(
		await screen.findByRole(
			'heading',
			{ name: 'Welcome back.' },
			{ timeout: 4000 },
		),
	).toBeInTheDocument();
	expect(Date.now() - shown).toBeGreaterThanOrEqual(2400);
}, 8000);
