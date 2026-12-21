import { useEffect, useRef } from 'react';
import { CircleAlert, CreditCard } from 'lucide-react';
import './Billing.css';

interface SubscriptionRedirectModalProps {
	isOpen: boolean;
	error?: string | null;
	onErrorDismiss?: () => void;
}

export default function SubscriptionRedirectModal({
	isOpen,
	error,
	onErrorDismiss,
}: SubscriptionRedirectModalProps) {
	const dialogRef = useRef<HTMLDialogElement>(null);

	// Sync React state with the native dialog API
	useEffect(() => {
		const dialog = dialogRef.current;
		if (!dialog || !isOpen) return;
		if (!dialog.open) dialog.showModal();
		return () => dialog.close();
	}, [isOpen]);

	// Move focus to the Close button when a redirect fails.
	useEffect(() => {
		if (error)
			dialogRef.current
				?.querySelector<HTMLButtonElement>('.billing-cta')
				?.focus({ preventScroll: true });
	}, [error]);

	if (!isOpen) return null;

	return (
		<dialog
			ref={dialogRef}
			className="billing-dialog"
			data-view="portal"
			aria-labelledby="portal-title"
			aria-busy={!error}
			onCancel={(e) => {
				// The redirect can't be interrupted; a failure can be dismissed.
				e.preventDefault();
				if (error && onErrorDismiss) onErrorDismiss();
			}}
		>
			<div className="billing-body">
				{error ? (
					<>
						<CircleAlert className="billing-icon" />
						<h2 id="portal-title">Couldn’t open billing</h2>
						<p role="alert">{error}</p>
						{onErrorDismiss && (
							<button
								type="button"
								className="billing-cta billing-single"
								onClick={onErrorDismiss}
							>
								Close
							</button>
						)}
					</>
				) : (
					<>
						<CreditCard className="billing-icon" />
						<h2 id="portal-title">Manage subscription</h2>
						<p>
							You’ll be redirected to the billing portal to change your
							payment method or cancel your plan.
						</p>
						<small role="status">
							<img className="billing-drop" src="/ink-drop.svg" alt="" />
							Redirecting…
						</small>
					</>
				)}
			</div>
		</dialog>
	);
}
