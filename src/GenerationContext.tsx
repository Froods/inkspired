import {
	createContext,
	useContext,
	useLayoutEffect,
	useRef,
	useState,
	type ReactNode,
} from 'react';
import { ArrowUpRight, CircleAlert, X } from 'lucide-react';
import { Link, useMatch, useNavigate } from 'react-router';
import { useAuth } from './AuthContext';
import type { TattooStyle } from './components/StyleDropdown';
import './components/GeneratedTattooDisplay.css';

const backendUrl = import.meta.env.VITE_BACKEND_URL;

export interface GeneratedDesign {
	image: string;
	style: TattooStyle;
}

function useGenerationState() {
	const { claims, supabase } = useAuth();
	const [input, setInput] = useState('');
	const [style, setStyle] = useState<TattooStyle>('Traditional');
	const [phase, setPhase] = useState<'idle' | 'checking' | 'drawing'>('idle');
	const [error, setError] = useState<string | null>(null);
	const [notice, setNotice] = useState<GeneratedDesign | null>(null);
	const [requestedDesign, setRequestedDesign] =
		useState<GeneratedDesign | null>(null);
	const [revision, setRevision] = useState(0);
	const owner = claims?.sub;
	const request = useRef(0);

	// Keep drafts and completed artwork in memory across routes, never across accounts.
	useLayoutEffect(() => {
		request.current++;
		setInput('');
		setStyle('Traditional');
		setPhase('idle');
		setError(null);
		setNotice(null);
		setRequestedDesign(null);
		setRevision(0);
	}, [owner]);

	async function generate(): Promise<'login' | 'plans' | void> {
		if (phase !== 'idle' || !input.trim()) return;
		const id = ++request.current;
		setPhase('checking');
		setError(null);
		try {
			const {
				data: { user },
			} = await supabase.auth.getUser();
			if (request.current !== id) return;
			if (!user) return 'login';

			const { data: profile, error: profileError } = await supabase
				.from('profiles')
				.select('has_access, credits')
				.eq('user_id', user.id)
				.setHeader('Cache-Control', 'no-cache')
				.maybeSingle();
			if (request.current !== id) return;
			if (profileError)
				throw new Error(
					'Failed to verify subscription status. Please try again.',
				);
			if (!profile)
				throw new Error(
					'Account details could not be found. Please contact: noreply@inkspired-ai.com',
				);
			if (profile.has_access !== true && profile.credits <= 0) return 'plans';

			setPhase('drawing');
			const {
				data: { session },
			} = await supabase.auth.getSession();
			if (request.current !== id) return;
			const response = await fetch(`${backendUrl}/generate-tattoo`, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
					...(session?.access_token && {
						Authorization: `Bearer ${session.access_token}`,
					}),
				},
				body: JSON.stringify({ prompt: input, style }),
			});
			const data = await response.json();
			if (request.current !== id) return;
			if (!response.ok)
				throw new Error(data.detail || 'Failed to connect to server');
			if (!data.success || !data.imageBase64)
				throw new Error('No image returned from AI');

			setNotice({ image: data.imageBase64, style });
			setInput('');
			// Refresh the mounted page's balance or gallery, independently of the PNG.
			setRevision((value) => value + 1);
		} catch (err) {
			if (request.current === id)
				setError(err instanceof Error ? err.message : 'Something went wrong');
		} finally {
			if (request.current === id) setPhase('idle');
		}
	}

	return {
		input,
		setInput,
		style,
		setStyle,
		phase,
		generate,
		error,
		setError,
		notice,
		setNotice,
		requestedDesign,
		setRequestedDesign,
		revision,
	};
}

const GenerationContext = createContext<ReturnType<
	typeof useGenerationState
> | null>(null);

export function useGeneration() {
	const value = useContext(GenerationContext);
	if (!value) throw new Error('useGeneration requires GenerationProvider');
	return value;
}

export function GenerationProvider({ children }: { children: ReactNode }) {
	const generation = useGenerationState();
	return (
		<GenerationContext.Provider value={generation}>
			{children}
			<GenerationNotice />
		</GenerationContext.Provider>
	);
}

function GenerationNotice() {
	const { notice, setNotice, setRequestedDesign, error, setError } =
		useGeneration();
	const home = useMatch('/');
	const gallery = useMatch('/gallery');
	const navigate = useNavigate();
	const failed = error && !home;
	if (!notice && !failed) return null;

	return (
		<div className="generation-notice" role="status">
			{failed ? <CircleAlert size={24} /> : <img src="/ink-drop.svg" alt="" />}
			<div>
				<strong>{failed ? 'Generation failed' : 'Generation complete'}</strong>
				{failed ? (
					<Link to="/">
						Return to prompt <ArrowUpRight size={16} />
					</Link>
				) : (
					<button
						onClick={() => {
							setRequestedDesign(notice);
							setNotice(null);
							if (!gallery) navigate('/gallery');
						}}
					>
						View in gallery <ArrowUpRight size={16} />
					</button>
				)}
			</div>
			<button
				className="notice-dismiss"
				aria-label="Dismiss notification"
				onClick={() => (failed ? setError(null) : setNotice(null))}
			>
				<X size={18} />
			</button>
		</div>
	);
}
