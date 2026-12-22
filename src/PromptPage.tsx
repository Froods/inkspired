import { motion, useReducedMotion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import PromptInput from './components/PromptInput';
import GeneratedTattooDisplay from './components/GeneratedTattooDisplay';
import { useGeneration } from './GenerationContext';
import LoginModal from './components/LoginModal';
import { useBilling } from './components/useBilling';
import Sidebar from './components/Sidebar';
import CreditsContainer from './components/CreditsContainer';
import Tagline from './components/Tagline';
import { useAuth } from './AuthContext';
import './PromptPage.css';

// PromptPage Component
export default function PromptPage() {
	const { generate, error, setError, revision } = useGeneration();
	const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
	const { openBilling, billingDialogs } = useBilling();
	const [profileData, setProfileData] = useState<{
		has_access: boolean;
		credits: number;
	} | null>(null);
	const { supabase, claims } = useAuth();

	// Fetch the profile state when the component mounts or claims change
	useEffect(() => {
		if (!claims) {
			setProfileData(null);
			return;
		}

		let active = true;
		async function fetchProfile() {
			try {
				const {
					data: { user },
				} = await supabase.auth.getUser();
				if (!user) return;

				const { data, error: profileError } = await supabase
					.from('profiles')
					.select('has_access, credits')
					.eq('user_id', user.id)
					.setHeader('Cache-Control', 'no-cache')
					.maybeSingle();

				if (profileError) {
					console.error('Error fetching user profile:', profileError);
					return;
				}

				if (active && data) {
					setProfileData(data);
				}
			} catch (err) {
				console.error('Failed to load profile on mount:', err);
			}
		}

		fetchProfile();
		return () => {
			active = false;
		};
	}, [claims, supabase, revision]);

	async function submit() {
		const gate = await generate();
		if (gate === 'login') setIsLoginModalOpen(true);
		if (gate === 'plans') openBilling(false);
	}

	const reduceMotion = useReducedMotion();

	return (
		<div className="relative overflow-hidden">
			<Sidebar
				onLoginClick={() => setIsLoginModalOpen(true)}
				hasAccess={profileData?.has_access}
				onBilling={openBilling}
			>
				{claims && profileData && (
					<CreditsContainer
						credits={profileData.credits}
						premium={profileData.has_access}
						onBilling={openBilling}
					/>
				)}
			</Sidebar>

			<motion.main
				className="home-stage"
				initial={reduceMotion ? false : { opacity: 0.35, y: 12 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
			>
				<section className="home-studio">
					<Tagline />
					<p>
						Describe your idea and choose a style to create a custom tattoo.
					</p>
					<PromptInput onSend={submit} />
					<nav className="home-legal" aria-label="Legal">
						<Link to="/privacy">Privacy</Link>
						<Link to="/terms">Terms</Link>
					</nav>
				</section>
			</motion.main>

			<div className="text-center">
				{error && (
					<GeneratedTattooDisplay
						error={error}
						onRetry={submit}
						onClose={() => setError(null)}
					/>
				)}
				<LoginModal
					isOpen={isLoginModalOpen}
					onClose={() => setIsLoginModalOpen(false)}
				/>
				{billingDialogs}
			</div>
		</div>
	);
}
