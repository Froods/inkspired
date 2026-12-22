import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { expect, it } from 'vitest';
import SiteFooter from '@/components/SiteFooter';
import { operator } from '@/legal/operator';

it('links to the studio, the about pages and support', () => {
	render(
		<MemoryRouter>
			<SiteFooter />
		</MemoryRouter>,
	);
	const footer = screen.getByRole('contentinfo');
	const studio = within(footer).getByRole('navigation', { name: 'Studio pages' });
	expect(within(studio).getByRole('link', { name: 'Create a design' })).toHaveAttribute('href', '/');
	expect(within(studio).getByRole('link', { name: 'My gallery' })).toHaveAttribute('href', '/gallery');
	const legal = within(footer).getByRole('navigation', { name: 'About pages' });
	expect(within(legal).getByRole('heading', { name: 'About' })).toBeInTheDocument();
	expect(within(legal).getByRole('link', { name: 'Contact' })).toHaveAttribute('href', '/contact');
	expect(within(legal).getByRole('link', { name: 'Privacy policy' })).toHaveAttribute('href', '/privacy');
	expect(within(legal).getByRole('link', { name: 'Terms of service' })).toHaveAttribute('href', '/terms');
	expect(within(footer).getByRole('link', { name: operator.supportEmail })).toHaveAttribute(
		'href',
		`mailto:${operator.supportEmail}`,
	);
	expect(footer).toHaveTextContent(`© ${new Date().getFullYear()} Inkspired`);
});
