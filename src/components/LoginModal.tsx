import { Mail, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import { useAuth } from '@/AuthContext';
import './LoginModal.css';
import { openModal } from '@/lib/modal';

export default function LoginModal({
	isOpen,
	onClose,
}: {
	isOpen: boolean;
	onClose: () => void;
}) {
	const dialogRef = useRef<HTMLDialogElement>(null);
	const { supabase } = useAuth();

	// Sync React state with the native dialog: modal backdrop, focus trap and Escape.
	useEffect(() => {
		const dialog = dialogRef.current;
		if (!dialog || !isOpen) return;
		const close = openModal(dialog);
		dialog.scrollTop = 0;
		dialog
			.querySelector<HTMLButtonElement>('.login-close')
			?.focus({ preventScroll: true });
		return close;
	}, [isOpen]);

	// Google sign-in
	const handleGoogleLogin = async () => {
		await supabase.auth.signInWithOAuth({
			provider: 'google',
			options: {
				redirectTo: window.location.origin, // sends user back to "/" after login
			},
		});
	};

	// Facebook sign-in
	const handleFacebookLogin = async () => {
		await supabase.auth.signInWithOAuth({
			provider: 'facebook',
			options: {
				redirectTo: window.location.origin, // sends user back to "/" after login
			},
		});
	};

	if (!isOpen) return null;

	return (
		<dialog
			ref={dialogRef}
			className="login-dialog"
			aria-labelledby="login-title"
			onCancel={(event) => {
				event.preventDefault();
				onClose();
			}}
			onClick={(event) => {
				if (event.target === event.currentTarget) onClose();
			}}
		>
			<div className="login-body">
				<button
					type="button"
					className="login-close"
					onClick={onClose}
					aria-label="Close"
				>
					<X />
				</button>
				<img className="login-drop" src="/ink-drop.svg" alt="" />
				<h2 id="login-title">
					Log in or <em>sign up</em>
				</h2>
				<p>Create designs and keep them in your gallery.</p>

				<div className="login-options">
					<button
						type="button"
						className="login-provider"
						onClick={handleGoogleLogin}
					>
						<svg viewBox="0 0 24 24" aria-hidden="true">
							<path
								fill="#4285F4"
								d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
							/>
							<path
								fill="#34A853"
								d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
							/>
							<path
								fill="#FBBC05"
								d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
							/>
							<path
								fill="#EA4335"
								d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
							/>
						</svg>
						Continue with Google
					</button>
					<button
						type="button"
						className="login-provider"
						onClick={handleFacebookLogin}
					>
						<svg viewBox="0 0 320 512" aria-hidden="true">
							<path
								fill="currentColor"
								d="M279.1 288l14.22-92.66h-88.91v-60.13c0-25.35 12.42-50.06 52.24-50.06h40.42V6.26S260.4 0 225.4 0c-73.22 0-121.1 44.38-121.1 124.7v70.62H22.89V288h81.39v224h100.2V288z"
							/>
						</svg>
						Continue with Facebook
					</button>
					<Link className="login-email" to="/login">
						<Mail />
						Continue with email
					</Link>
				</div>
				<div className="login-switch">
					New to Inkspired? <Link to="/signup">Sign up</Link>
				</div>
				<p className="login-terms">
					By continuing, you agree to our <Link to="/terms">Terms</Link> and{' '}
					<Link to="/privacy">Privacy policy</Link>.
				</p>
			</div>
		</dialog>
	);
}
