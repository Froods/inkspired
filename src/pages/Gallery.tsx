import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
	ArrowRight,
	ArrowUpRight,
	CircleAlert,
	Download,
	Expand,
	ImageOff,
	Images,
	Lock,
	RotateCw,
	X,
} from 'lucide-react';
import { Link } from 'react-router';
import { useAuth } from '@/AuthContext';
import Sidebar from '@/components/Sidebar';
import { useBilling } from '@/components/useBilling';
import LoginModal from '@/components/LoginModal';
import { useGeneration, type GeneratedDesign } from '@/GenerationContext';
import GeneratedTattooDisplay from '@/components/GeneratedTattooDisplay';
import { useSignedUrls } from '@/hooks/useSignedUrls';
import { useGalleryStore, type GalleryImage } from '@/GalleryContext';
import './Gallery.css';

type GeneratedImage = GalleryImage;

// Clean date formatter
const formatDate = (dateString: string) => {
	try {
		return new Date(dateString).toLocaleDateString(undefined, {
			year: 'numeric',
			month: 'long',
			day: 'numeric',
		});
	} catch {
		return dateString;
	}
};

// Calculates days remaining until stencil deletion
const getDaysUntilDeletionText = (deleteAtString: string) => {
	const deleteDate = new Date(deleteAtString);
	const now = new Date();
	const diffTime = deleteDate.getTime() - now.getTime();
	const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

	if (diffDays <= 0) {
		return 'Deleting today';
	} else if (diffDays === 1) {
		return 'Deleting tomorrow';
	} else {
		return `Deletes in ${diffDays} days`;
	}
};

export default function Gallery() {
	const { claims, supabase } = useAuth();
	const { revision, requestedDesign, setRequestedDesign } = useGeneration();
	const reduceMotion = useReducedMotion();
	const [preview, setPreview] = useState<GeneratedDesign | null>(null);
	const { store, update } = useGalleryStore();
	const images = store.images ?? [];
	// Only the first visit per account waits; later visits show the cached list at once.
	const loading = store.images === null;
	const hasCache = useRef(store.images !== null);
	useEffect(() => {
		hasCache.current = store.images !== null;
	});
	const [error, setError] = useState<string | null>(null);
	const [attempt, setAttempt] = useState(0);
	const [selectedImage, setSelectedImage] = useState<GeneratedImage | null>(
		null,
	);
	const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
	const { openBilling, billingDialogs } = useBilling();
	const [downloadingId, setDownloadingId] = useState<string | null>(null);
	const signed = useSignedUrls(
		supabase,
		images.map((img) => img.storage_path),
	);

	useEffect(() => {
		setPreview(null);
		setSelectedImage(null);
	}, [claims?.sub]);

	// The backend returns the PNG but no gallery ID. Only replace an open
	// detail view after the user explicitly chooses the notification action.
	useEffect(() => {
		if (!requestedDesign) return;
		setSelectedImage(null);
		setPreview(requestedDesign);
		setRequestedDesign(null);
	}, [requestedDesign, setRequestedDesign]);

	// Re-check the list on every visit, after a new generation and on retry.
	// The query is small; unchanged images keep their signed URLs.
	useEffect(() => {
		if (!claims) return;

		let active = true;
		async function fetchImages() {
			try {
				setError(null);

				// The user ID matches claims.sub in Supabase JWT
				const userId = claims?.sub as string;
				if (!userId) {
					throw new Error('User ID could not be identified from session.');
				}

				const { data, error: dbError } = await supabase
					.from('generated_images')
					.select('*')
					.eq('user_id', userId)
					.order('created_at', { ascending: false });

				if (dbError) throw dbError;
				if (!active) return;
				const rows: GeneratedImage[] = data || [];
				const keep = new Set(rows.map((row) => row.storage_path));
				update(userId, (current) => ({
					images: rows,
					// Forget URLs of designs that are gone (expired or deleted elsewhere).
					urls: Object.fromEntries(
						Object.entries(current.urls).filter(([path]) => keep.has(path)),
					),
					failed: Object.fromEntries(
						Object.entries(current.failed).filter(([path]) => keep.has(path)),
					),
				}));
			} catch (err: unknown) {
				if (!active) return;
				console.error('Error fetching gallery images:', err);
				// A failed background check keeps showing the cached gallery.
				if (hasCache.current) return;
				const message =
					err instanceof Error ? err.message : 'Failed to load gallery images';
				setError(message);
			}
		}

		fetchImages();
		return () => {
			active = false;
		};
	}, [claims, supabase, revision, attempt, update]);

	// Download through a fresh signed URL so an old page still works.
	const handleDownload = async (image: GeneratedImage) => {
		let imageUrl: string | undefined;
		try {
			setDownloadingId(image.id);
			imageUrl = await signed.fresh(image.storage_path);
			const response = await fetch(imageUrl);
			if (!response.ok) throw new Error('Network response was not ok');
			const blob = await response.blob();
			const url = window.URL.createObjectURL(blob);
			const link = document.createElement('a');
			link.href = url;

			// Generate friendly filename
			const cleanName = image.prompt
				.replace(/[^a-z0-9]/gi, '_')
				.toLowerCase()
				.slice(0, 30);
			link.download = `inkspired-${cleanName || 'tattoo'}.jpg`;

			document.body.appendChild(link);
			link.click();
			document.body.removeChild(link);
			window.URL.revokeObjectURL(url);
		} catch (err) {
			console.error('Failed to download image:', err);
			// Fallback: open in new tab
			if (imageUrl) window.open(imageUrl, '_blank');
			else signed.reportBroken(image.storage_path);
		} finally {
			setDownloadingId(null);
		}
	};

	const count = `${images.length} design${images.length === 1 ? '' : 's'}`;
	let content;
	if (!claims) {
		content = (
			<GalleryNotice
				icon={<Lock />}
				title="Unlock your gallery"
				text="Log in to view your saved tattoo designs."
				action={
					<button
						type="button"
						className="gallery-cta"
						onClick={() => setIsLoginModalOpen(true)}
					>
						Log in or sign up
					</button>
				}
			/>
		);
	} else if (error) {
		content = (
			<GalleryNotice
				icon={<CircleAlert />}
				title="Gallery unavailable"
				text="Your saved designs couldn’t load. Please try again."
				action={
					<button
						type="button"
						className="gallery-cta"
						onClick={() => setAttempt((value) => value + 1)}
					>
						Try again
						<ArrowRight />
					</button>
				}
			/>
		);
	} else if (!loading && images.length === 0) {
		content = (
			<GalleryNotice
				icon={<Images />}
				title="No designs yet"
				text="Your first tattoo will appear here once you create it."
				action={
					<Link className="gallery-cta" to="/">
						Create a design
						<ArrowRight />
					</Link>
				}
			/>
		);
	} else {
		content = (
			<section className="gallery-collection" aria-busy={loading}>
				<header>
					<div>
						<h1>My Gallery</h1>
						<p>Your saved tattoo designs.</p>
					</div>
					<Link className="gallery-cta" to="/">
						New design
						<ArrowUpRight />
					</Link>
				</header>
				<div className="gallery-inventory" role="status">
					<Images />
					{loading ? 'Loading designs…' : count}
				</div>
				<div className="gallery-grid">
					{loading
						? Array.from({ length: 3 }, (_, i) => (
								<article key={i} className="gallery-card is-loading" aria-hidden>
									<div className="gallery-picture" />
									<div className="gallery-caption">
										<div>
											<span />
											<small />
										</div>
									</div>
								</article>
							))
						: images.map((image) => {
								const url = signed.urls[image.storage_path];
								const broken = signed.failed[image.storage_path];
								return (
									<article key={image.id} className="gallery-card">
										{broken ? (
											<div className="gallery-picture gallery-missing">
												<ImageOff />
												<span>Image unavailable</span>
												<button
													type="button"
													onClick={() => void signed.retry()}
													disabled={signed.signing}
												>
													<RotateCw />
													Retry
												</button>
											</div>
										) : (
											<button
												type="button"
												className="gallery-picture"
												onClick={() => setSelectedImage(image)}
												aria-label={`Enlarge design: ${image.prompt}`}
											>
												{url && (
													<img
														src={url}
														alt={image.prompt}
														loading="lazy"
														onError={() => signed.reportBroken(image.storage_path)}
													/>
												)}
												<Expand />
											</button>
										)}
										<div className="gallery-caption">
											<div>
												<span title={image.prompt}>{image.prompt}</span>
												<small>
													{image.style}
													{image.delete_at && (
														<> · {getDaysUntilDeletionText(image.delete_at)}</>
													)}
												</small>
											</div>
											<button
												type="button"
												aria-label="Download design"
												disabled={downloadingId === image.id}
												onClick={() => void handleDownload(image)}
											>
												{downloadingId === image.id ? (
													<span className="gallery-spinner" />
												) : (
													<Download />
												)}
											</button>
										</div>
									</article>
								);
							})}
				</div>
			</section>
		);
	}

	return (
		<>
			{/* The page goes inert under the detail view; the generation notice stays reachable. */}
			<div className="gallery-page" inert={!!selectedImage}>
				<Sidebar
					onLoginClick={() => setIsLoginModalOpen(true)}
					onBilling={openBilling}
				/>
				<motion.main
					className="gallery-stage"
					initial={reduceMotion ? false : { opacity: 0.35, y: 12 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
				>
					{content}
				</motion.main>
			</div>

			{selectedImage && (
				<GalleryDetail
					image={selectedImage}
					url={signed.urls[selectedImage.storage_path]}
					broken={!!signed.failed[selectedImage.storage_path]}
					onBroken={() => signed.reportBroken(selectedImage.storage_path)}
					downloading={downloadingId === selectedImage.id}
					onDownload={() => void handleDownload(selectedImage)}
					onClose={() => setSelectedImage(null)}
				/>
			)}

			{claims && preview && (
				<GeneratedTattooDisplay
					design={preview}
					onClose={() => setPreview(null)}
				/>
			)}

			{billingDialogs}
			<LoginModal
				isOpen={isLoginModalOpen}
				onClose={() => setIsLoginModalOpen(false)}
			/>
		</>
	);
}

function GalleryNotice({
	icon,
	title,
	text,
	action,
}: {
	icon: React.ReactNode;
	title: string;
	text: string;
	action: React.ReactNode;
}) {
	return (
		<section className="gallery-notice">
			{icon}
			<h1>{title}</h1>
			<p>{text}</p>
			{action}
		</section>
	);
}

function GalleryDetail({
	image,
	url,
	broken,
	onBroken,
	downloading,
	onDownload,
	onClose,
}: {
	image: GeneratedImage;
	url?: string;
	broken: boolean;
	onBroken: () => void;
	downloading: boolean;
	onDownload: () => void;
	onClose: () => void;
}) {
	const panel = useRef<HTMLDivElement>(null);
	const close = useRef(onClose);
	useEffect(() => {
		close.current = onClose;
	});

	// Focus moves in on open and back to the card on close; Escape closes.
	useEffect(() => {
		const previous = document.activeElement as HTMLElement | null;
		panel.current
			?.querySelector<HTMLButtonElement>('.gallery-detail-close')
			?.focus({ preventScroll: true });
		const onKey = (event: KeyboardEvent) => {
			if (event.key === 'Escape') close.current();
		};
		document.addEventListener('keydown', onKey);
		return () => {
			document.removeEventListener('keydown', onKey);
			previous?.focus({ preventScroll: true });
		};
	}, []);

	return (
		<div className="gallery-detail">
			<div className="gallery-detail-backdrop" onClick={onClose} />
			<div
				ref={panel}
				className="gallery-detail-panel"
				role="dialog"
				aria-modal="true"
				aria-labelledby="gallery-detail-title"
			>
				<button
					type="button"
					className="gallery-detail-close"
					onClick={onClose}
					aria-label="Close"
				>
					<X />
				</button>
				{url && !broken ? (
					<img src={url} alt={image.prompt} onError={onBroken} />
				) : (
					<div className="gallery-detail-missing">
						<ImageOff />
						{broken ? 'Image unavailable' : 'Loading image…'}
					</div>
				)}
				<section>
					<h2 id="gallery-detail-title">Style: {image.style}</h2>
					<small>
						Created {formatDate(image.created_at)}
						{image.delete_at && <> · {getDaysUntilDeletionText(image.delete_at)}</>}
					</small>
					<p>{image.prompt}</p>
					<div className="gallery-detail-actions">
						<button
							type="button"
							className="gallery-cta"
							onClick={onDownload}
							disabled={downloading}
						>
							<Download />
							{downloading ? 'Downloading…' : 'Download design'}
						</button>
					</div>
				</section>
			</div>
		</div>
	);
}
