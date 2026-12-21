import { ArrowLeft, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { PlanCheckoutModal } from '@/PlanCheckoutModal';
import './Billing.css';

type Plan = 'weekly' | 'monthly' | 'annual';

const plans: {
	id: Plan;
	name: string;
	price: string;
	period: string;
	description: string;
	badge?: string;
}[] = [
	{
		id: 'weekly',
		name: 'Weekly',
		price: '3.49',
		period: 'week',
		description: 'For a single project or a few days of exploring ideas.',
	},
	{
		id: 'monthly',
		name: 'Monthly',
		price: '4.99',
		period: 'month',
		description: 'For regular design sessions with a flexible monthly plan.',
		badge: 'Most popular',
	},
	{
		id: 'annual',
		name: 'Annual',
		price: '29.99',
		period: 'year',
		description: 'About $2.50 a month, billed once a year.',
		badge: 'Save 50%',
	},
];

interface PricingModalProps {
	isOpen: boolean;
	onClose: () => void;
}

export default function PricingModal({ isOpen, onClose }: PricingModalProps) {
	const [plan, setPlan] = useState<Plan | null>(null);
	const dialogRef = useRef<HTMLDialogElement>(null);
	const selected = plans.find((p) => p.id === plan);

	// Sync React state with the native dialog: modal backdrop, focus trap and Escape.
	useEffect(() => {
		const dialog = dialogRef.current;
		if (!dialog || !isOpen) return;
		if (!dialog.open) dialog.showModal();
		return () => dialog.close();
	}, [isOpen]);

	// Each view starts at the top with focus on Close.
	useEffect(() => {
		const dialog = dialogRef.current;
		if (!dialog || !isOpen) return;
		dialog.scrollTop = 0;
		dialog
			.querySelector<HTMLButtonElement>('.billing-close')
			?.focus({ preventScroll: true });
	}, [isOpen, plan]);

	const handleClose = () => {
		setPlan(null);
		onClose();
	};

	if (!isOpen) return null;

	return (
		<dialog
			ref={dialogRef}
			className="billing-dialog"
			data-view={selected ? 'checkout' : 'plans'}
			aria-labelledby="billing-title"
			onCancel={(event) => {
				event.preventDefault();
				handleClose();
			}}
			onClick={(event) => {
				// Backdrop closes the plan list, never an open payment form.
				if (event.target === event.currentTarget && !selected) handleClose();
			}}
		>
			<div className="billing-body">
				<button
					type="button"
					className="billing-close"
					onClick={handleClose}
					aria-label="Close"
				>
					<X />
				</button>
				{selected ? (
					<>
						<button
							type="button"
							className="billing-back"
							onClick={() => setPlan(null)}
						>
							<ArrowLeft />
							All plans
						</button>
						<h2 id="billing-title">Checkout</h2>
						<p>Inkspired Premium · {selected.name}</p>
						<PlanCheckoutModal plan={selected.id} />
					</>
				) : (
					<>
						<h2 id="billing-title">
							Unlimited <em>designs.</em>
						</h2>
						<p>Choose how often you’d like to pay for Inkspired Premium.</p>
						<div className="billing-tiers">
							{plans.map((p) => (
								<section
									key={p.id}
									className={p.id === 'monthly' ? 'preferred' : undefined}
								>
									<div className="billing-tier-head">
										<h3>{p.name}</h3>
										{p.badge && <small>{p.badge}</small>}
									</div>
									<div className="billing-price">
										${p.price} <span>/ {p.period}</span>
									</div>
									<p>{p.description}</p>
									<button
										type="button"
										className={
											p.id === 'monthly' ? 'billing-cta' : 'billing-outline'
										}
										onClick={() => setPlan(p.id)}
									>
										Choose {p.name.toLowerCase()}
									</button>
								</section>
							))}
						</div>
						<small>
							Subscriptions renew automatically at the selected price and
							interval until canceled.
						</small>
					</>
				)}
			</div>
		</dialog>
	);
}
