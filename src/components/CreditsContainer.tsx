import InkDrop from './icons/InkDrop';

interface CreditsContainerProps {
	credits: number;
	premium: boolean;
	onBilling: (premium: boolean) => void;
}

export default function CreditsContainer({
	credits,
	premium,
	onBilling,
}: CreditsContainerProps) {
	return (
		<button
			type="button"
			title={premium ? 'Manage subscription' : 'View plans'}
			aria-haspopup="dialog"
			onClick={() => onBilling(premium)}
		>
			<InkDrop />
			{premium ? 'Premium' : `${credits} ${credits === 1 ? 'drop' : 'drops'}`}
		</button>
	);
}
