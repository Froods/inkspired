import { act, fireEvent, render, screen } from '@testing-library/react';
import { Link, MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, expect, it, vi } from 'vitest';
import { GenerationProvider, useGeneration } from '@/GenerationContext';
import PromptInput from '@/components/PromptInput';

vi.mock('@/AuthContext', () => {
	const profile = {
		select: () => profile,
		eq: () => profile,
		setHeader: () => profile,
		maybeSingle: async () => ({ data: { credits: 1, has_access: false } }),
	};
	const supabase = {
		from: () => profile,
		auth: {
			getUser: async () => ({ data: { user: { id: 'local' } } }),
			getSession: async () => ({ data: { session: null } }),
		},
	};
	return { useAuth: () => ({ claims: { sub: 'local' }, supabase }) };
});

afterEach(() => {
	vi.unstubAllGlobals();
});

function Studio() {
	const { generate } = useGeneration();
	return (
		<>
			<PromptInput onSend={generate} />
			<Link to="/gallery">Gallery</Link>
		</>
	);
}

function GalleryView() {
	const { requestedDesign } = useGeneration();
	return <p>{requestedDesign?.image ?? 'Existing image'}</p>;
}

async function start() {
	let finish!: (response: Response) => void;
	const response = new Promise<Response>((resolve) => {
		finish = resolve;
	});
	vi.stubGlobal(
		'fetch',
		vi.fn(() => response),
	);
	render(
		<MemoryRouter>
			<GenerationProvider>
				<Routes>
					<Route path="/" element={<Studio />} />
					<Route path="/gallery" element={<GalleryView />} />
				</Routes>
			</GenerationProvider>
		</MemoryRouter>,
	);
	fireEvent.change(screen.getByRole('textbox'), {
		target: { value: 'Two swallows' },
	});
	fireEvent.click(screen.getByRole('combobox'));
	fireEvent.click(screen.getByRole('option', { name: 'Blackwork' }));
	fireEvent.click(screen.getByRole('button', { name: 'Generate' }));
	expect(await screen.findByRole('status')).toHaveTextContent(
		'Drawing your design…',
	);
	expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
	return (result: Response) =>
		act(async () => {
			finish(result);
		});
}

const success = () =>
	Response.json({ success: true, imageBase64: 'New image' });

it('keeps the open gallery image until the user requests the completed one', async () => {
	const finish = await start();
	fireEvent.click(screen.getByText('Gallery'));
	await finish(success());
	expect(screen.getByText('Existing image')).toBeInTheDocument();
	fireEvent.click(screen.getByText('View in gallery'));
	expect(screen.getByText('New image')).toBeInTheDocument();
	expect(screen.queryByText('Generation complete')).not.toBeInTheDocument();
});

it('dismisses without leaving the studio and clears the successful draft', async () => {
	const finish = await start();
	await finish(success());
	fireEvent.click(screen.getByRole('button', { name: 'Dismiss notification' }));
	expect(screen.queryByText('Generation complete')).not.toBeInTheDocument();
	expect(screen.getByRole('textbox')).toHaveValue('');
});

it('restores both draft and style after a failure away from home', async () => {
	const finish = await start();
	fireEvent.click(screen.getByText('Gallery'));
	await finish(Response.json({ detail: 'Offline' }, { status: 500 }));
	fireEvent.click(screen.getByText('Return to prompt'));
	expect(screen.getByRole('textbox')).toHaveValue('Two swallows');
	expect(screen.getByRole('combobox')).toHaveTextContent('Blackwork');
});
