/** Shown when Supabase fails on its side, e.g. when a confirmation email can't be sent. */
export const SERVER_ERROR_MESSAGE =
	'Something went wrong on our side. Please try again in a moment.';

/**
 * Turns a Supabase auth error into text for the user. Server errors (5xx)
 * often carry an empty or meaningless message such as "{}", so they get a
 * readable fallback instead.
 */
export function authErrorMessage(
	error: { message?: string; status?: number } | null | undefined,
	fallback = SERVER_ERROR_MESSAGE,
): string {
	const message = error?.message?.trim() ?? '';
	if (!message || message === '{}' || (error?.status ?? 0) >= 500) return fallback;
	return message;
}
