import {
	createContext,
	useCallback,
	useContext,
	useLayoutEffect,
	useRef,
	useState,
	type ReactNode,
} from 'react';
import { useAuth } from './AuthContext';

export interface GalleryImage {
	id: string;
	user_id: string;
	storage_path: string;
	prompt: string;
	style: string;
	created_at: string;
	delete_at?: string | null;
}

export interface SignedUrl {
	url: string;
	signedAt: number;
}

interface GalleryStore {
	/** null until the gallery has loaded once for this account. */
	images: GalleryImage[] | null;
	urls: Record<string, SignedUrl>;
	failed: Record<string, true>;
}

const empty = (): GalleryStore => ({ images: null, urls: {}, failed: {} });

function useGalleryState() {
	const { claims } = useAuth();
	const owner = (claims?.sub as string | undefined) ?? null;
	const [store, setStore] = useState(empty);
	const ownerRef = useRef(owner);

	// Gallery rows and signed URLs live for the app session, never across accounts.
	useLayoutEffect(() => {
		ownerRef.current = owner;
		setStore(empty());
	}, [owner]);

	/** Update the store, ignoring results that arrive after the account changed. */
	const update = useCallback(
		(forOwner: string | null, change: (current: GalleryStore) => GalleryStore) => {
			if (forOwner !== ownerRef.current) return;
			setStore((current) => (forOwner === ownerRef.current ? change(current) : current));
		},
		[],
	);

	return { owner, store, update };
}

const GalleryContext = createContext<ReturnType<typeof useGalleryState> | null>(null);

export function GalleryProvider({ children }: { children: ReactNode }) {
	const gallery = useGalleryState();
	return <GalleryContext.Provider value={gallery}>{children}</GalleryContext.Provider>;
}

export function useGalleryStore() {
	const value = useContext(GalleryContext);
	if (!value) throw new Error('useGalleryStore requires GalleryProvider');
	return value;
}
