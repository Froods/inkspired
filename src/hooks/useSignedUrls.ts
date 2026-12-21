import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { useGalleryStore } from '@/GalleryContext';

const BUCKET = 'tattoo-images';
export const LIFETIME = 24 * 60 * 60; // seconds a signed URL stays valid
const RENEW_AFTER = 23 * 60 * 60 * 1000; // renew with an hour to spare
const CHECK_EVERY = 10 * 60 * 1000; // while the gallery is open
const RETRY_GAP = 10 * 1000; // don't hammer storage when an image keeps failing

/**
 * Signed URLs for private gallery images, kept in the app-wide gallery store
 * so returning to the gallery reuses the same URLs (and the browser's cached
 * images). Only missing or nearly expired URLs are signed: when the gallery
 * opens, periodically while it stays open, when a stale tab becomes visible,
 * and once when an image fails to load. Nothing runs while the gallery is
 * not mounted.
 */
export function useSignedUrls(supabase: SupabaseClient, paths: string[]) {
	const { owner, store, update } = useGalleryStore();
	const [signing, setSigning] = useState(false);
	const attempts = useRef<Record<string, number>>({});
	const latest = useRef(store);
	useEffect(() => {
		latest.current = store;
	});
	const key = paths.join('\n');

	const sign = useCallback(
		async (list: string[]) => {
			if (!list.length) return;
			const now = Date.now();
			list.forEach((path) => (attempts.current[path] = now));
			setSigning(true);
			try {
				const { data, error } = await supabase.storage
					.from(BUCKET)
					.createSignedUrls(list, LIFETIME);
				if (error) throw error;
				const signed: Record<string, { url: string; signedAt: number }> = {};
				data?.forEach((item) => {
					if (item.path && item.signedUrl && !item.error)
						signed[item.path] = { url: item.signedUrl, signedAt: now };
				});
				update(owner, (current) => {
					const failed = { ...current.failed };
					list.forEach((path) => {
						if (signed[path]) delete failed[path];
						else failed[path] = true;
					});
					return { ...current, urls: { ...current.urls, ...signed }, failed };
				});
			} catch (err) {
				console.error('Error creating signed URLs:', err);
				update(owner, (current) => ({
					...current,
					failed: {
						...current.failed,
						...Object.fromEntries(list.map((path) => [path, true as const])),
					},
				}));
			} finally {
				setSigning(false);
			}
		},
		[owner, supabase, update],
	);

	/** Sign every path that has no URL yet or whose URL is close to expiring. */
	const renewStale = useCallback(() => {
		const list = key ? key.split('\n') : [];
		const now = Date.now();
		const { urls } = latest.current;
		void sign(
			list.filter((path) => !urls[path] || now - urls[path].signedAt > RENEW_AFTER),
		);
	}, [key, sign]);

	// On opening the gallery (and when the set of images changes), then periodically.
	useEffect(() => {
		renewStale();
		if (!key) return;
		const timer = setInterval(renewStale, CHECK_EVERY);
		return () => clearInterval(timer);
	}, [key, renewStale]);

	// Background tabs throttle timers, so check again when the page is shown.
	useEffect(() => {
		const onVisible = () => {
			if (document.visibilityState === 'visible') renewStale();
		};
		document.addEventListener('visibilitychange', onVisible);
		return () => document.removeEventListener('visibilitychange', onVisible);
	}, [renewStale]);

	/** An <img> failed: re-sign it once; if that just happened, mark it failed. */
	const reportBroken = useCallback(
		(path: string) => {
			if (Date.now() - (attempts.current[path] ?? 0) > RETRY_GAP) void sign([path]);
			else
				update(owner, (current) => ({
					...current,
					failed: { ...current.failed, [path]: true },
				}));
		},
		[owner, sign, update],
	);

	/** Retry everything that failed or never got a URL. */
	const retry = useCallback(() => {
		const list = key ? key.split('\n') : [];
		const { urls, failed } = latest.current;
		return sign(list.filter((path) => failed[path] || !urls[path]));
	}, [key, sign]);

	/** A usable URL for downloads, signing a new one if it may have expired. */
	const fresh = useCallback(
		async (path: string) => {
			const current = latest.current.urls[path];
			if (current && Date.now() - current.signedAt <= RENEW_AFTER) return current.url;
			const { data, error } = await supabase.storage
				.from(BUCKET)
				.createSignedUrl(path, LIFETIME);
			if (error || !data?.signedUrl) throw error ?? new Error('Could not sign image');
			const signedAt = Date.now();
			update(owner, (store) => ({
				...store,
				urls: { ...store.urls, [path]: { url: data.signedUrl, signedAt } },
			}));
			return data.signedUrl;
		},
		[owner, supabase, update],
	);

	const urls = useMemo(
		() => Object.fromEntries(Object.entries(store.urls).map(([path, u]) => [path, u.url])),
		[store.urls],
	);

	return { urls, failed: store.failed, signing, retry, reportBroken, fresh };
}
