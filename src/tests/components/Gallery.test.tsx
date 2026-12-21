import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { useState } from 'react';
import { MemoryRouter } from 'react-router';
import { beforeEach, expect, it, vi } from 'vitest';
import Gallery from '@/pages/Gallery';
import { GalleryProvider } from '@/GalleryContext';

const rows = [
	{
		id: '1',
		user_id: 'u1',
		storage_path: 'u1/a.jpg',
		prompt: 'A swallow with roses',
		style: 'Traditional',
		created_at: '2026-12-01T10:00:00Z',
		delete_at: new Date(Date.now() + 5 * 86400000).toISOString(),
	},
	{
		id: '2',
		user_id: 'u1',
		storage_path: 'u1/b.jpg',
		prompt: 'A koi fish',
		style: 'Blackwork',
		created_at: '2026-11-30T10:00:00Z',
		delete_at: null,
	},
];

const state = vi.hoisted(() => ({
	claims: { sub: 'u1' } as { sub: string } | null,
	listResult: { data: [] as unknown[], error: null as unknown },
}));
const { order, createSignedUrls, createSignedUrl, getPublicUrl } = vi.hoisted(() => ({
	order: vi.fn(),
	createSignedUrls: vi.fn(),
	createSignedUrl: vi.fn(),
	getPublicUrl: vi.fn(),
}));

vi.mock('@/AuthContext', () => {
	const query = { select: () => query, eq: () => query, order };
	const supabase = {
		from: () => query,
		storage: { from: () => ({ createSignedUrls, createSignedUrl, getPublicUrl }) },
		functions: { invoke: vi.fn() },
		auth: {},
	};
	return { useAuth: () => ({ claims: state.claims, supabase }) };
});
vi.mock('@/components/Sidebar', () => ({ default: () => null }));
vi.mock('@/GenerationContext', () => ({
	useGeneration: () => ({ revision: 0, requestedDesign: null, setRequestedDesign: vi.fn() }),
}));

const signedFor = (paths: string[]) => ({
	data: paths.map((path) => ({ path, signedUrl: `https://signed/${path}`, error: null })),
	error: null,
});

beforeEach(() => {
	state.claims = { sub: 'u1' };
	state.listResult = { data: rows, error: null };
	order.mockReset();
	order.mockImplementation(async () => state.listResult);
	createSignedUrls.mockReset();
	createSignedUrls.mockImplementation(async (paths: string[]) => signedFor(paths));
	getPublicUrl.mockReset();
});

// The toggle unmounts and remounts the page, like navigating away and back.
function Harness() {
	const [shown, setShown] = useState(true);
	return (
		<>
			<button onClick={() => setShown((value) => !value)}>Toggle gallery</button>
			{shown && <Gallery />}
		</>
	);
}

const app = () => (
	<MemoryRouter>
		<GalleryProvider>
			<Harness />
		</GalleryProvider>
	</MemoryRouter>
);
const renderGallery = () => render(app());
const toggle = () =>
	fireEvent.click(screen.getByRole('button', { name: 'Toggle gallery' }));

it('locks the gallery for guests', () => {
	state.claims = null;
	renderGallery();
	expect(screen.getByRole('heading', { name: 'Unlock your gallery' })).toBeInTheDocument();
	expect(screen.getByRole('button', { name: 'Log in or sign up' })).toBeInTheDocument();
});

it('shows the empty state', async () => {
	state.listResult = { data: [], error: null };
	renderGallery();
	expect(await screen.findByRole('heading', { name: 'No designs yet' })).toBeInTheDocument();
	expect(screen.getByRole('link', { name: 'Create a design' })).toHaveAttribute('href', '/');
});

it('retries a failed load without reloading the page', async () => {
	state.listResult = { data: [], error: new Error('db down') };
	renderGallery();
	expect(await screen.findByRole('heading', { name: 'Gallery unavailable' })).toBeInTheDocument();
	state.listResult = { data: rows, error: null };
	fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
	expect(await screen.findByText('2 designs')).toBeInTheDocument();
	expect(order).toHaveBeenCalledTimes(2);
});

it('lists designs newest first with signed URLs only', async () => {
	renderGallery();
	expect(await screen.findByText('2 designs')).toBeInTheDocument();
	// Days left show on the card; designs without an expiry show only the style.
	expect(screen.getByText('Traditional · Deletes in 5 days')).toBeInTheDocument();
	expect(screen.getByText('Blackwork')).toBeInTheDocument();
	const images = await screen.findAllByRole('img');
	expect(images.map((img) => img.getAttribute('src'))).toEqual([
		'https://signed/u1/a.jpg',
		'https://signed/u1/b.jpg',
	]);
	expect(createSignedUrls).toHaveBeenCalledWith(['u1/a.jpg', 'u1/b.jpg'], 86400);
	expect(getPublicUrl).not.toHaveBeenCalled();
});

it('opens details with dates and closes on Escape', async () => {
	renderGallery();
	fireEvent.click(
		await screen.findByRole('button', { name: 'Enlarge design: A swallow with roses' }),
	);
	const dialog = screen.getByRole('dialog');
	expect(within(dialog).getByRole('heading', { name: 'Style: Traditional' })).toBeInTheDocument();
	expect(dialog).toHaveTextContent(/Created .*2026 · Deletes in 5 days/);
	expect(dialog).toHaveTextContent('A swallow with roses');
	expect(within(dialog).getByRole('button', { name: 'Download design' })).toBeInTheDocument();
	// The page behind is inert; the generation notice (outside it) stays usable.
	expect(document.querySelector('.gallery-page')).toHaveAttribute('inert');
	fireEvent.keyDown(document, { key: 'Escape' });
	expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
	expect(document.querySelector('.gallery-page')).not.toHaveAttribute('inert');
});

it('re-signs once when an image fails, then offers a retry', async () => {
	renderGallery();
	const [first] = await screen.findAllByRole('img');
	await waitFor(() => expect(createSignedUrls).toHaveBeenCalledTimes(1));

	// A failure right after signing is not retried immediately; it is marked unavailable.
	fireEvent.error(first);
	expect(await screen.findByText('Image unavailable')).toBeInTheDocument();
	fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
	await waitFor(() => expect(createSignedUrls).toHaveBeenCalledTimes(2));
	await waitFor(() => expect(screen.queryByText('Image unavailable')).not.toBeInTheDocument());
});

it('marks images unavailable when signing fails', async () => {
	createSignedUrls.mockResolvedValue({ data: null, error: new Error('denied') });
	renderGallery();
	expect(await screen.findAllByText('Image unavailable')).toHaveLength(2);
});

it('reuses cached rows and signed URLs when returning to the gallery', async () => {
	renderGallery();
	await screen.findAllByRole('img');
	expect(createSignedUrls).toHaveBeenCalledTimes(1);

	toggle();
	toggle();
	// Shown at once from the cache: no loading placeholders, same URLs.
	expect(screen.getByText('2 designs')).toBeInTheDocument();
	expect(screen.getAllByRole('img').map((img) => img.getAttribute('src'))).toEqual([
		'https://signed/u1/a.jpg',
		'https://signed/u1/b.jpg',
	]);
	// The list is re-checked quietly; nothing is re-signed.
	await waitFor(() => expect(order).toHaveBeenCalledTimes(2));
	expect(createSignedUrls).toHaveBeenCalledTimes(1);
});

it('signs only new designs found on a later visit', async () => {
	renderGallery();
	await screen.findAllByRole('img');
	toggle();
	const added = { ...rows[0], id: '3', storage_path: 'u1/c.jpg', prompt: 'A moth' };
	state.listResult = { data: [added, ...rows], error: null };
	toggle();
	expect(await screen.findByText('3 designs')).toBeInTheDocument();
	await waitFor(() => expect(createSignedUrls).toHaveBeenCalledTimes(2));
	expect(createSignedUrls).toHaveBeenLastCalledWith(['u1/c.jpg'], 86400);
});

it('keeps the cached gallery when a background re-check fails', async () => {
	renderGallery();
	await screen.findAllByRole('img');
	toggle();
	state.listResult = { data: [], error: new Error('offline') };
	toggle();
	await waitFor(() => expect(order).toHaveBeenCalledTimes(2));
	expect(screen.getByText('2 designs')).toBeInTheDocument();
	expect(screen.queryByRole('heading', { name: 'Gallery unavailable' })).not.toBeInTheDocument();
});

it('clears the cache when the account changes', async () => {
	const { rerender } = renderGallery();
	await screen.findAllByRole('img');
	state.claims = { sub: 'u2' };
	state.listResult = { data: [], error: null };
	rerender(app());
	expect(await screen.findByRole('heading', { name: 'No designs yet' })).toBeInTheDocument();
	expect(screen.queryByText('2 designs')).not.toBeInTheDocument();
});
