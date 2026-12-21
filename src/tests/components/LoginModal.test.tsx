import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeAll, beforeEach, expect, it, vi } from 'vitest';
import LoginModal from '@/components/LoginModal';

const signInWithOAuth = vi.fn(async () => ({}));

vi.mock('@/AuthContext', () => ({
	useAuth: () => ({ supabase: { auth: { signInWithOAuth } } }),
}));

beforeAll(() => {
	// jsdom lacks the modal dialog API.
	HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
		this.setAttribute('open', '');
	};
	HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
		this.removeAttribute('open');
	};
});

beforeEach(() => signInWithOAuth.mockClear());

function Harness() {
	const [open, setOpen] = useState(true);
	return (
		<>
			<button onClick={() => setOpen(true)}>Open</button>
			<LoginModal isOpen={open} onClose={() => setOpen(false)} />
		</>
	);
}

function renderAt() {
	return render(
		<MemoryRouter>
			<Routes>
				<Route path="/" element={<Harness />} />
				<Route path="/login" element={<p>Login page</p>} />
				<Route path="/signup" element={<p>Signup page</p>} />
			</Routes>
		</MemoryRouter>,
	);
}

it('keeps both OAuth providers and their redirect', () => {
	renderAt();
	fireEvent.click(screen.getByRole('button', { name: 'Continue with Google' }));
	fireEvent.click(screen.getByRole('button', { name: 'Continue with Facebook' }));
	const redirectTo = window.location.origin;
	expect(signInWithOAuth).toHaveBeenNthCalledWith(1, {
		provider: 'google',
		options: { redirectTo },
	});
	expect(signInWithOAuth).toHaveBeenNthCalledWith(2, {
		provider: 'facebook',
		options: { redirectTo },
	});
});

it('sends email users to login and new users to signup', () => {
	const { unmount } = renderAt();
	fireEvent.click(screen.getByRole('link', { name: 'Continue with email' }));
	expect(screen.getByText('Login page')).toBeInTheDocument();
	unmount();
	renderAt();
	fireEvent.click(screen.getByRole('link', { name: 'Sign up' }));
	expect(screen.getByText('Signup page')).toBeInTheDocument();
});

it('closes from the button, Escape and the backdrop', () => {
	renderAt();
	fireEvent.click(screen.getByRole('button', { name: 'Close' }));
	expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

	fireEvent.click(screen.getByRole('button', { name: 'Open' }));
	fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }));
	expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

	fireEvent.click(screen.getByRole('button', { name: 'Open' }));
	fireEvent.click(screen.getByRole('dialog'));
	expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

it('returns focus to the button that opened it', () => {
	renderAt();
	fireEvent.click(screen.getByRole('button', { name: 'Close' }));
	const opener = screen.getByRole('button', { name: 'Open' });
	opener.focus();
	fireEvent.click(opener);
	expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();
	fireEvent.click(screen.getByRole('button', { name: 'Close' }));
	expect(opener).toHaveFocus();
});
