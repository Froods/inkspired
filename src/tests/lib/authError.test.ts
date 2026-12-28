import { expect, it } from 'vitest';
import { authErrorMessage, SERVER_ERROR_MESSAGE } from '@/lib/authError';

it('keeps meaningful client errors', () => {
	expect(authErrorMessage({ message: 'Email rate limit exceeded', status: 429 })).toBe(
		'Email rate limit exceeded',
	);
});

it('replaces empty, "{}" and server-side messages', () => {
	expect(authErrorMessage({ message: '{}', status: 500 })).toBe(SERVER_ERROR_MESSAGE);
	expect(authErrorMessage({ message: '' })).toBe(SERVER_ERROR_MESSAGE);
	expect(authErrorMessage({ message: 'Error sending confirmation email', status: 500 })).toBe(
		SERVER_ERROR_MESSAGE,
	);
	expect(authErrorMessage({ message: '{}' }, 'Could not update.')).toBe('Could not update.');
});
