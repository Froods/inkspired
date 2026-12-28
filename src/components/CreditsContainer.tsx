import InkDrop from './icons/InkDrop';

interface CreditsContainerProps {
	credits: number;
	premium: boolean;
	onBilling: (premium: boolean) => void;
}

/**
 * The balance shown next to the wordmark. Premium is only a status label;
 * the subscription is managed from the account menu and the profile page.
 * Without Premium it is a button that opens the plans.
 */
export default function CreditsContainer({
	credits,
	premium,
	onBilling,
}: CreditsContainerProps) {
	if (premium) {
		return (
			<span>
				<InkDrop />
				Premium
			</span>
		);
	}

	return (
		<button
			type="button"
			title="View plans"
			aria-haspopup="dialog"
			onClick={() => onBilling(false)}
		>
			<InkDrop />
			{`${credits} ${credits === 1 ? 'drop' : 'drops'}`}
		</button>
	);
}
