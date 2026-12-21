import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router';
import './Background.css';

const pages: Record<string, string> = {
	'/': 'home',
	'/gallery': 'gallery',
	'/profile': 'profile',
};

export default function Background() {
	const { pathname } = useLocation();
	const page = pages[pathname.toLowerCase().replace(/\/+$/, '') || '/'] ?? 'auth';
	const videoRef = useRef<HTMLVideoElement>(null);

	useEffect(() => {
		const video = videoRef.current!;
		const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

		function syncPlayback() {
			if (document.hidden || reducedMotion.matches) {
				video.pause();
			} else {
				void video.play().catch(() => {
					// The poster stays visible if the browser blocks autoplay.
				});
			}
		}

		syncPlayback();
		reducedMotion.addEventListener('change', syncPlayback);
		document.addEventListener('visibilitychange', syncPlayback);
		return () => {
			reducedMotion.removeEventListener('change', syncPlayback);
			document.removeEventListener('visibilitychange', syncPlayback);
		};
	}, []);

	return (
		<div className="ink-background" data-page={page} aria-hidden="true">
			<video
				ref={videoRef}
				muted
				playsInline
				loop
				preload="auto"
				src="/ink.mp4"
				poster="/still.jpg"
			/>
		</div>
	);
}
