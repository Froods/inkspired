import { useState } from 'react';
import { useAuth } from '@/AuthContext';
import PricingModal from './PricingModal';
import SubscriptionRedirectModal from './SubscriptionRedirectModal';

export function useBilling() {
	const { supabase } = useAuth();
	const [dialog, setDialog] = useState<'plans' | 'portal' | null>(null);
	const [error, setError] = useState<string | null>(null);

	async function openBilling(hasAccess: boolean) {
		if (!hasAccess) {
			setDialog('plans');
			return;
		}

		setError(null);
		setDialog('portal');
		try {
			const { error, data } = await supabase.functions.invoke(
				'create-portal-session',
			);
			if (error || !data?.url) throw error ?? new Error('Missing portal URL');
			window.location.href = data.url;
		} catch {
			setError('Failed to redirect to subscriptions page');
		}
	}

	const close = () => setDialog(null);
	const billingDialogs = (
		<>
			<SubscriptionRedirectModal
				isOpen={dialog === 'portal'}
				error={error}
				onErrorDismiss={close}
			/>
			<PricingModal isOpen={dialog === 'plans'} onClose={close} />
		</>
	);

	return { openBilling, billingDialogs };
}
