import { StrictMode } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, expect, it, vi } from 'vitest';
import { Contact, NotFound, PrivacyPolicy, TermsOfService } from '@/pages/Legal';
import { operator } from '@/legal/operator';
import SiteFooter from '@/components/SiteFooter';

// Recent Chrome versions return a Promise from scroll methods; jsdom returns
// nothing. Mimic Chrome so an effect that returns scrollTo's result fails here.
beforeEach(() => {
	vi.spyOn(window, 'scrollTo').mockImplementation(
		(() => Promise.resolve()) as unknown as typeof window.scrollTo,
	);
});

// StrictMode runs effects twice (mount, cleanup, mount) like the dev server,
// so a broken effect cleanup fails here instead of blanking the app.
const renderAt = (path: string) =>
	render(
		<StrictMode>
			<MemoryRouter initialEntries={[path]}>
				<Routes>
					<Route path="/" element={<p>Home page</p>} />
					<Route path="/privacy" element={<PrivacyPolicy />} />
					<Route path="/terms" element={<TermsOfService />} />
					<Route path="/contact" element={<Contact />} />
					<Route path="*" element={<NotFound />} />
				</Routes>
				<SiteFooter />
			</MemoryRouter>
		</StrictMode>,
	);

it('shows the privacy policy with contact, rights and providers', () => {
	renderAt('/privacy');
	expect(screen.getByRole('heading', { level: 1, name: 'Privacy policy.' })).toBeInTheDocument();
	expect(screen.getAllByRole('link', { name: operator.email }).length).toBeGreaterThan(0);
	for (const heading of ['Who is responsible', 'Your rights', 'Transfers outside the EU', 'How long we keep data'])
		expect(screen.getByRole('heading', { name: heading })).toBeInTheDocument();
	expect(screen.getAllByText(/WaveSpeedAI/).length).toBeGreaterThan(0);
});

it('highlights every missing operator detail instead of hiding it', () => {
	renderAt('/privacy');
	const missing = [...document.querySelectorAll('.legal-missing')].map((m) => m.textContent);
	if (!operator.name) expect(missing).toContain('[full name]');
	if (!operator.address) expect(missing).toContain('[address]');
	if (!operator.regions.supabase) expect(missing).toContain('[Supabase region]');
});

it('shows the terms with subscription and deletion rules', () => {
	renderAt('/terms');
	expect(screen.getByRole('heading', { level: 1, name: 'Terms of service.' })).toBeInTheDocument();
	expect(screen.getByText(/renew automatically/)).toBeInTheDocument();
	expect(screen.getByText(/no refund for the remaining period/)).toBeInTheDocument();
	expect(screen.getByText(new RegExp(`at least ${operator.minimumAge}`))).toBeInTheDocument();
});

it('shows the contact page with the contact address, reachable from the footer', async () => {
	renderAt('/');
	fireEvent.click(screen.getByRole('link', { name: 'Contact' }));
	expect(await screen.findByRole('heading', { level: 1, name: 'Get in touch.' })).toBeInTheDocument();
	expect(screen.getByRole('link', { name: operator.contactEmail })).toHaveAttribute(
		'href',
		`mailto:${operator.contactEmail}`,
	);
	expect(screen.queryByText(/Last updated/)).not.toBeInTheDocument();
});

it('shows a not-found page for unknown routes', () => {
	renderAt('/does-not-exist');
	expect(screen.getByRole('heading', { name: 'Page not found.' })).toBeInTheDocument();
	expect(screen.getByRole('link', { name: 'Back to the studio' })).toHaveAttribute('href', '/');
});

it('can move between the legal pages and leave them without crashing', async () => {
	renderAt('/privacy');
	fireEvent.click(screen.getByRole('link', { name: 'Terms of service' }));
	expect(
		await screen.findByRole('heading', { level: 1, name: 'Terms of service.' }),
	).toBeInTheDocument();
	fireEvent.click(screen.getByRole('link', { name: 'Back to studio' }));
	expect(await screen.findByText('Home page')).toBeInTheDocument();
});
