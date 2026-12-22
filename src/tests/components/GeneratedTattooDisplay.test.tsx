import { render, screen, fireEvent } from '@testing-library/react';
import {
	describe,
	it,
	expect,
	vi,
	beforeEach,
	beforeAll,
	afterAll,
} from 'vitest';
import GeneratedTattooDisplay from '@/components/GeneratedTattooDisplay';

describe('GeneratedTattooDisplay', () => {
	// Mock HTMLDialogElement methods
	beforeAll(() => {
		HTMLDialogElement.prototype.showModal = vi.fn(function (
			this: HTMLDialogElement,
		) {
			this.setAttribute('open', '');
		});
		HTMLDialogElement.prototype.close = vi.fn(function (
			this: HTMLDialogElement,
		) {
			this.removeAttribute('open');
		});
	});

	afterAll(() => {
		// Clean up mocks to avoid polluting other tests
		// @ts-ignore
		delete HTMLDialogElement.prototype.showModal;
		// @ts-ignore
		delete HTMLDialogElement.prototype.close;
	});

	beforeEach(() => {
		vi.clearAllMocks();
	});

	const design = {
		image: 'data:image/png;base64,example',
		style: 'Neo-Traditional',
	} as const;

	it('opens a named dialog and closes with the button', () => {
		const onClose = vi.fn();
		render(<GeneratedTattooDisplay design={design} onClose={onClose} />);
		expect(
			screen.getByRole('dialog', { name: 'Your design' }),
		).toBeInTheDocument();
		fireEvent.click(screen.getByRole('button', { name: 'Close' }));
		expect(onClose).toHaveBeenCalledTimes(1);
	});

	it('calls onClose when Escape cancels the dialog', () => {
		const onClose = vi.fn();
		render(<GeneratedTattooDisplay design={design} onClose={onClose} />);
		fireEvent(
			screen.getByRole('dialog'),
			new Event('cancel', { bubbles: true, cancelable: true }),
		);
		expect(onClose).toHaveBeenCalledTimes(1);
	});

	it('offers an explicit retry without exposing a previous result on error', () => {
		const onRetry = vi.fn();
		render(
			<GeneratedTattooDisplay
				error="Something went wrong"
				onRetry={onRetry}
				onClose={vi.fn()}
			/>,
		);
		expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong');
		expect(screen.queryByRole('img')).not.toBeInTheDocument();
		expect(onRetry).not.toHaveBeenCalled();
		fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
		expect(onRetry).toHaveBeenCalledTimes(1);
	});

	it('shows the requested design and downloads its original PNG', () => {
		render(<GeneratedTattooDisplay design={design} onClose={vi.fn()} />);
		expect(screen.getByText(design.style)).toBeInTheDocument();
		expect(
			screen.getByRole('img', { name: /Generated tattoo/i }),
		).toHaveAttribute('src', design.image);
		const downloadLink = screen.getByRole('link', { name: /Download design/i });
		expect(downloadLink).toHaveAttribute('href', design.image);
		expect(downloadLink).toHaveAttribute('download', 'inkspired-tattoo.png');
	});
});
