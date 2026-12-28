import { useState } from 'react';
import { useAuth } from '@/AuthContext';
import { AuthError, AuthField, AuthLayout } from '@/components/AuthLayout';
import { Link } from 'react-router';
import { ArrowRight, Mail } from 'lucide-react';
import { authErrorMessage } from '@/lib/authError';

export default function ForgotPassword() {
	const { supabase } = useAuth();

	const [email, setEmail] = useState('');
	const [error, setError] = useState<string | null>(null);
	const [loading, setLoading] = useState(false);
	const [success, setSuccess] = useState(false);

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setError(null);
		setLoading(true);

		const { error } = await supabase.auth.resetPasswordForEmail(email, {
			redirectTo: `${window.location.origin}/reset-password`,
		});

		setLoading(false);

		if (error) {
			setError(authErrorMessage(error));
		} else {
			setSuccess(true);
		}
	};

	if (success) {
		return (
			<AuthLayout>
				<Mail />
				<h1>Check your inbox</h1>
				<p>Follow the link in your email to choose a new password.</p>
				<Link className="auth-cta" to="/login">
					Back to login
					<ArrowRight />
				</Link>
			</AuthLayout>
		);
	}

	return (
		<AuthLayout>
			<h1>
				Reset <em>password.</em>
			</h1>
			<p>Enter your email to receive a reset link.</p>
			<form onSubmit={handleSubmit}>
				<AuthField
					label="Email"
					type="email"
					name="email"
					autoComplete="email"
					required
					value={email}
					onChange={setEmail}
				/>
				{error && <AuthError>{error}</AuthError>}
				<button className="auth-cta" type="submit" disabled={loading}>
					{loading ? 'Sending…' : 'Send reset link'}
					<ArrowRight />
				</button>
			</form>
			<div className="auth-switch">
				<Link to="/login">Back to login</Link>
			</div>
		</AuthLayout>
	);
}
