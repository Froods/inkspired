import { useCallback, useEffect, useRef, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';

const BUCKET = 'tattoo-images';
const LIFETIME = 3600; // seconds, as before
const RENEW_AFTER = 50 * 60 * 1000; // renew well before the hour runs out
const RETRY_GAP = 10 * 1000; // don't hammer storage when an image keeps failing

/**
 * Signed URLs for private gallery images. Renews them before they expire,
 * when the tab becomes visible again after they went stale, and when an
 * image fails to load. Paths that can't be signed are reported as failed.
 */
export function useSignedUrls(supabase: SupabaseClient, paths: string[]) {
	const [urls, setUrls] = useState<Record<string, string>>({});
	const [failed, setFailed] = useState<Record<string, true>>({});
	const [signing, setSigning] = useState(false);
	const signedAt = useRef(0);
	const attemptAt = useRef(0);
	const request = useRef(0);
	const key = paths.join('\n');

	const sign = useCallback(async () => {
		const list = key ? key.split('\n') : [];
		const id = ++request.current;
		attemptAt.current = Date.now();
		if (!list.length) {
			setUrls({});
			setFailed({});
			return;
		}
		setSigning(true);
		try {
			const { data, error } = await supabase.storage
				.from(BUCKET)
				.createSignedUrls(list, LIFETIME);
			if (request.current !== id) return;
			if (error) throw error;
			const next: Record<string, string> = {};
			const missing: Record<string, true> = {};
			data?.forEach((item) => {
				if (item.path && item.signedUrl && !item.error) next[item.path] = item.signedUrl;
			});
			list.forEach((path) => {
				if (!next[path]) missing[path] = true;
			});
			signedAt.current = Date.now();
			setUrls(next);
			setFailed(missing);
		} catch (err) {
			if (request.current !== id) return;
			console.error('Error creating signed URLs:', err);
			setFailed(Object.fromEntries(list.map((path) => [path, true as const])));
		} finally {
			if (request.current === id) setSigning(false);
		}
	}, [key, supabase]);

	// Sign whenever the set of images changes, then renew on a timer.
	useEffect(() => {
		void sign();
		if (!key) return;
		const timer = setInterval(() => void sign(), RENEW_AFTER);
		return () => clearInterval(timer);
	}, [key, sign]);

	// Background tabs throttle timers, so check again when the page is shown.
	useEffect(() => {
		const onVisible = () => {
			if (
				document.visibilityState === 'visible' &&
				key &&
				Date.now() - signedAt.current > RENEW_AFTER
			)
				void sign();
		};
		document.addEventListener('visibilitychange', onVisible);
		return () => document.removeEventListener('visibilitychange', onVisible);
	}, [key, sign]);

	/** An <img> failed: renew once; if renewal already happened recently, mark it failed. */
	const reportBroken = useCallback(
		(path: string) => {
			if (Date.now() - attemptAt.current > RETRY_GAP) void sign();
			else setFailed((current) => ({ ...current, [path]: true }));
		},
		[sign],
	);

	/** A usable URL for downloads, renewing first if the current one may have expired. */
	const fresh = useCallback(
		async (path: string) => {
			if (!urls[path] || Date.now() - signedAt.current > RENEW_AFTER) {
				const { data, error } = await supabase.storage
					.from(BUCKET)
					.createSignedUrl(path, LIFETIME);
				if (error || !data?.signedUrl) throw error ?? new Error('Could not sign image');
				return data.signedUrl;
			}
			return urls[path];
		},
		[supabase, urls],
	);

	return { urls, failed, signing, retry: sign, reportBroken, fresh };
}
