import { CircleAlert, Download, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { GeneratedDesign } from '../GenerationContext';
import './GeneratedTattooDisplay.css';
import { openModal } from '@/lib/modal';

type GeneratedTattooDisplayProps = { onClose: () => void } & (
	{ design: GeneratedDesign } | { error: string; onRetry: () => void }
);

export default function GeneratedTattooDisplay(
	props: GeneratedTattooDisplayProps,
) {
	const { onClose } = props;
	const dialogRef = useRef<HTMLDialogElement>(null);

	useEffect(() => {
		const dialog = dialogRef.current;
		if (!dialog) return;
		return openModal(dialog);
	}, []);

	return (
		<dialog
			ref={dialogRef}
			className="generation-dialog"
			data-state={'error' in props ? 'error' : 'result'}
			aria-labelledby="generation-title"
			onCancel={onClose}
			onClick={(event) => {
				if (event.target === event.currentTarget) onClose();
			}}
		>
			<div className="generation-body">
				<button
					type="button"
					className="generation-close"
					onClick={onClose}
					aria-label="Close"
				>
					<X />
				</button>
				{'error' in props ? (
					<>
						<CircleAlert className="generation-alert" />
						<h2 id="generation-title">Couldn’t create your design</h2>
						<p role="alert">
							{props.error === 'Failed to fetch'
								? 'Your prompt is still here. Try again when you’re ready.'
								: props.error}
						</p>
						<button
							type="button"
							className="generation-primary"
							onClick={props.onRetry}
						>
							Try again
						</button>
					</>
				) : (
					<>
						<img
							className="generation-design"
							src={props.design.image}
							alt="Generated tattoo"
						/>
						<section>
							<h2 id="generation-title">Your design</h2>
							<small>{props.design.style}</small>
							<div className="generation-actions">
								<a
									className="generation-primary"
									href={props.design.image}
									download="inkspired-tattoo.png"
								>
									<Download />
									Download design
								</a>
								<button className="generation-gallery" onClick={onClose}>
									My gallery
								</button>
							</div>
						</section>
					</>
				)}
			</div>
		</dialog>
	);
}
