import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import type { User } from '@supabase/supabase-js';
import {
	ArrowUpRight,
	CreditCard,
	Lock,
	Trash2,
	UserRound,
	X,
} from 'lucide-react';
import { useNavigate } from 'react-router';
import { useAuth } from '@/AuthContext';
import Sidebar from '@/components/Sidebar';
import LoginModal from '@/components/LoginModal';
import { useBilling } from '@/components/useBilling';
import { AuthField } from '@/components/AuthLayout';
import './MyProfile.css';
import { openModal } from '@/lib/modal';
import { authErrorMessage } from '@/lib/authError';

type Message = { type: 'success' | 'error'; text: string } | null;

const errorText = (err: unknown, fallback: string) =>
	err instanceof Error ? authErrorMessage(err, fallback) : fallback;

export default function MyProfile() {
	const { claims, supabase } = useAuth();
	const navigate = useNavigate();
	const reduceMotion = useReducedMotion();

	// User state
	const [user, setUser] = useState<User | null>(null);
	const [loadingUser, setLoadingUser] = useState(true);

	// Form states
	const [displayName, setDisplayName] = useState('');
	const [isSavingName, setIsSavingName] = useState(false);
	const [nameMessage, setNameMessage] = useState<Message>(null);

	// Password change states
	const [newPassword, setNewPassword] = useState('');
	const [confirmPassword, setConfirmPassword] = useState('');
	const [isSavingPassword, setIsSavingPassword] = useState(false);
	const [passwordMessage, setPasswordMessage] = useState<Message>(null);

	// Deletion states
	const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
	const [deleteConfirmText, setDeleteConfirmText] = useState('');
	const [isDeleting, setIsDeleting] = useState(false);
	const [deleteError, setDeleteError] = useState<string | null>(null);

	// Login Modal State for logged-out view
	const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);

	const { openBilling, billingDialogs } = useBilling();
	const [hasAccess, setHasAccess] = useState<boolean>();
	const [credits, setCredits] = useState<number | null>(null);

	// Fetch latest user data from Supabase Auth
	useEffect(() => {
		if (!claims) {
			setLoadingUser(false);
			return;
		}

		async function fetchUser() {
			try {
				setLoadingUser(true);
				const {
					data: { user },
					error,
				} = await supabase.auth.getUser();
				if (error) throw error;
				if (user) {
					setUser(user);
					setDisplayName(
						user.user_metadata?.display_name ||
							user.user_metadata?.full_name ||
							'',
					);

					// Fetch profile to check has_access and the remaining drops
					const { data: profile } = await supabase
						.from('profiles')
						.select('has_access, credits')
						.eq('user_id', user.id)
						.single();

					if (profile) {
						setHasAccess(profile.has_access);
						setCredits(profile.credits ?? null);
					}
				}
			} catch (err) {
				console.error('Error fetching user metadata:', err);
			} finally {
				setLoadingUser(false);
			}
		}

		fetchUser();
	}, [claims, supabase]);

	// Handler: Save Display Name
	const handleSaveName = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!displayName.trim()) {
			setNameMessage({ type: 'error', text: 'Display name cannot be empty.' });
			return;
		}

		setIsSavingName(true);
		setNameMessage(null);

		try {
			const { data, error } = await supabase.auth.updateUser({
				data: { display_name: displayName.trim() },
			});

			if (error) throw error;

			setUser(data.user);

			// Force refresh the session to get a new JWT containing the updated metadata
			await supabase.auth.refreshSession();

			setNameMessage({
				type: 'success',
				text: 'Display name updated successfully!',
			});
		} catch (err: unknown) {
			console.error('Failed to update display name:', err);
			setNameMessage({
				type: 'error',
				text: errorText(err, 'Failed to update display name.'),
			});
		} finally {
			setIsSavingName(false);
		}
	};

	// Handler: Change Password
	const handleSavePassword = async (e: React.FormEvent) => {
		e.preventDefault();
		setPasswordMessage(null);

		if (newPassword !== confirmPassword) {
			setPasswordMessage({ type: 'error', text: 'Passwords do not match.' });
			return;
		}

		if (newPassword.length < 6) {
			setPasswordMessage({
				type: 'error',
				text: 'Password must be at least 6 characters long.',
			});
			return;
		}

		setIsSavingPassword(true);

		try {
			const { error } = await supabase.auth.updateUser({
				password: newPassword,
			});

			if (error) throw error;

			setPasswordMessage({
				type: 'success',
				text: 'Password updated successfully!',
			});
			setNewPassword('');
			setConfirmPassword('');
		} catch (err: unknown) {
			console.error('Failed to update password:', err);
			setPasswordMessage({
				type: 'error',
				text: errorText(err, 'Failed to update password.'),
			});
		} finally {
			setIsSavingPassword(false);
		}
	};

	// Handler: Delete Account
	const handleDeleteAccount = async () => {
		if (deleteConfirmText.toLowerCase() !== 'delete') return;

		setIsDeleting(true);
		setDeleteError(null);

		try {
			const { error } = await supabase.functions.invoke('delete-account');
			if (error) throw error;

			await supabase.auth.signOut();
			setIsDeleteModalOpen(false);
			navigate('/');
		} catch (err: unknown) {
			console.error('Account deletion error:', err);
			setDeleteError(
				errorText(err, 'Failed to delete account. Please try again.'),
			);
		} finally {
			setIsDeleting(false);
		}
	};

	const plan = hasAccess
		? 'Premium · Unlimited designs'
		: credits === null
			? 'Free trial'
			: `Free trial · ${credits} drop${credits === 1 ? '' : 's'} remaining`;

	let content;
	if (!claims) {
		content = (
			<section className="profile-notice">
				<Lock />
				<h1>Access restricted</h1>
				<p>Log in to manage your account.</p>
				<button
					type="button"
					className="profile-cta"
					onClick={() => setIsLoginModalOpen(true)}
				>
					Log in or sign up
				</button>
			</section>
		);
	} else {
		content = (
			<section className="profile-settings" aria-busy={loadingUser}>
				<h1>
					My <em>Profile</em>
				</h1>
				<p>Manage your details, password and subscription.</p>

				{loadingUser ? (
					<section className="profile-loading" role="status">
						<img src="/ink-drop.svg" alt="" />
						<p>Loading your profile…</p>
					</section>
				) : (
					<>
						<form
							onSubmit={handleSaveName}
							onChange={() => setNameMessage(null)}
						>
							<h2>
								<UserRound />
								Profile details
							</h2>
							<AuthField
								label="Email address"
								type="email"
								value={user?.email || ''}
								onChange={() => {}}
								disabled
							/>
							<AuthField
								label="Display name"
								name="display-name"
								autoComplete="nickname"
								value={displayName}
								onChange={setDisplayName}
							/>
							<div className="profile-row">
								<ProfileMessage message={nameMessage} />
								<button
									type="submit"
									className="profile-cta"
									disabled={isSavingName}
								>
									{isSavingName ? 'Saving…' : 'Save changes'}
								</button>
							</div>
						</form>

						<form
							onSubmit={handleSavePassword}
							onChange={() => setPasswordMessage(null)}
						>
							<h2>
								<Lock />
								Update password
							</h2>
							<div className="profile-pair">
								<AuthField
									label="New password"
									type="password"
									name="new-password"
									autoComplete="new-password"
									value={newPassword}
									onChange={setNewPassword}
								/>
								<AuthField
									label="Confirm password"
									type="password"
									name="confirm-password"
									autoComplete="new-password"
									value={confirmPassword}
									onChange={setConfirmPassword}
								/>
							</div>
							<div className="profile-row">
								<ProfileMessage message={passwordMessage} />
								<button
									type="submit"
									className="profile-cta"
									disabled={
										isSavingPassword || !newPassword || !confirmPassword
									}
								>
									{isSavingPassword ? 'Updating…' : 'Update password'}
								</button>
							</div>
						</form>

						<section>
							<h2>
								<CreditCard />
								Subscription
							</h2>
							<div className="profile-row">
								<p>{plan}</p>
								<button
									type="button"
									className="profile-cta"
									onClick={() => openBilling(!!hasAccess)}
								>
									{hasAccess ? 'Manage subscription' : 'View plans'}
									<ArrowUpRight />
								</button>
							</div>
						</section>

						<section>
							<h2>
								<Trash2 />
								Delete account
							</h2>
							<div className="profile-row">
								<p>Permanently remove your account and saved designs.</p>
								<button
									type="button"
									className="profile-outline profile-danger"
									onClick={() => {
										setDeleteError(null);
										setDeleteConfirmText('');
										setIsDeleteModalOpen(true);
									}}
								>
									Delete account
								</button>
							</div>
						</section>
					</>
				)}
			</section>
		);
	}

	return (
		<>
			<Sidebar
				onLoginClick={() => setIsLoginModalOpen(true)}
				hasAccess={hasAccess}
				onBilling={openBilling}
			/>
			<motion.main
				className="profile-stage"
				initial={reduceMotion ? false : { opacity: 0.35, y: 12 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
			>
				{content}
			</motion.main>

			{isDeleteModalOpen && (
				<DeleteAccountDialog
					confirmText={deleteConfirmText}
					onConfirmTextChange={setDeleteConfirmText}
					deleting={isDeleting}
					error={deleteError}
					onDelete={() => void handleDeleteAccount()}
					onClose={() => !isDeleting && setIsDeleteModalOpen(false)}
				/>
			)}

			{/* Auxiliary Login Modal */}
			<LoginModal
				isOpen={isLoginModalOpen}
				onClose={() => setIsLoginModalOpen(false)}
			/>

			{billingDialogs}
		</>
	);
}

function ProfileMessage({ message }: { message: Message }) {
	return (
		<small
			className="profile-message"
			data-type={message?.type}
			role={message?.type === 'error' ? 'alert' : 'status'}
		>
			{message?.text ?? ''}
		</small>
	);
}

function DeleteAccountDialog({
	confirmText,
	onConfirmTextChange,
	deleting,
	error,
	onDelete,
	onClose,
}: {
	confirmText: string;
	onConfirmTextChange: (value: string) => void;
	deleting: boolean;
	error: string | null;
	onDelete: () => void;
	onClose: () => void;
}) {
	const dialogRef = useRef<HTMLDialogElement>(null);

	// Native modal dialog: backdrop, focus trap and Escape; focus starts on Close.
	useEffect(() => {
		const dialog = dialogRef.current;
		if (!dialog) return;
		const close = openModal(dialog);
		dialog
			.querySelector<HTMLButtonElement>('.profile-dialog-close')
			?.focus({ preventScroll: true });
		return close;
	}, []);

	return (
		<dialog
			ref={dialogRef}
			className="profile-dialog"
			aria-labelledby="delete-title"
			onCancel={(event) => {
				event.preventDefault();
				onClose();
			}}
			onClick={(event) => {
				if (event.target === event.currentTarget) onClose();
			}}
		>
			<div className="profile-dialog-body">
				<button
					type="button"
					className="profile-dialog-close"
					onClick={onClose}
					disabled={deleting}
					aria-label="Close"
				>
					<X />
				</button>
				<Trash2 className="profile-dialog-icon" />
				<h2 id="delete-title">Delete account?</h2>
				<p>
					This permanently removes your profile and saved designs. An active
					subscription is canceled immediately, with no refund for remaining
					time. Type <b>delete</b> to confirm.
				</p>
				<input
					aria-label="Type delete to confirm"
					placeholder="delete"
					autoComplete="off"
					value={confirmText}
					onChange={(event) => onConfirmTextChange(event.target.value)}
					disabled={deleting}
				/>
				{error && (
					<p className="profile-dialog-error" role="alert">
						{error}
					</p>
				)}
				<div className="profile-dialog-row">
					<button
						type="button"
						className="profile-outline"
						onClick={onClose}
						disabled={deleting}
					>
						Cancel
					</button>
					<button
						type="button"
						className="profile-cta profile-danger"
						onClick={onDelete}
						disabled={deleting || confirmText.toLowerCase() !== 'delete'}
					>
						{deleting ? 'Deleting…' : 'Delete account'}
					</button>
				</div>
			</div>
		</dialog>
	);
}
