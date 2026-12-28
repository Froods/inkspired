import { useState, useEffect } from 'react';
import { useAuth } from '@/AuthContext';
import { AuthError, AuthField, AuthLayout } from '@/components/AuthLayout';
import { useNavigate, Link } from 'react-router';
import { ArrowRight, Check } from 'lucide-react';
import { authErrorMessage } from '@/lib/authError';

export default function ResetPassword() {
	const { supabase } = useAuth();
	const navigate = useNavigate();

	const [password, setPassword] = useState('');
	const [confirmPassword, setConfirmPassword] = useState('');

	const [error, setError] = useState<string | null>(null);
	const [loading, setLoading] = useState(false);
	const [success, setSuccess] = useState(false);

	useEffect(() => {
		let timeoutId: ReturnType<typeof setTimeout>;
		if (success) {
			timeoutId = setTimeout(() => {
				navigate('/login');
			}, 2500);
		}
		return () => {
			if (timeoutId) clearTimeout(timeoutId);
		};
	}, [success, navigate]);

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setError(null);

		if (password !== confirmPassword) {
			setError('Passwords do not match.');
			return;
		}

		if (password.length < 6) {
			setError('Password must be at least 6 characters long.');
			return;
		}

		setLoading(true);

		const { error } = await supabase.auth.updateUser({
			password: password,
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
				<Check />
				<h1>Password updated</h1>
				<p>You can now log in with your new password.</p>
				<small role="status">Redirecting to login…</small>
				<Link className="auth-cta" to="/login">
					Continue to login
					<ArrowRight />
				</Link>
			</AuthLayout>
		);
	}

	return (
		<AuthLayout>
			<h1>
				New <em>password.</em>
			</h1>
			<p>Choose a new password for your account.</p>
			<form onSubmit={handleSubmit}>
				<AuthField
					label="New password"
					type="password"
					name="password"
					autoComplete="new-password"
					required
					value={password}
					onChange={setPassword}
				/>
				<AuthField
					label="Confirm password"
					type="password"
					name="confirm-password"
					autoComplete="new-password"
					required
					value={confirmPassword}
					onChange={setConfirmPassword}
				/>
				{error && <AuthError>{error}</AuthError>}
				<button className="auth-cta" type="submit" disabled={loading}>
					{loading ? 'Saving…' : 'Update password'}
					<ArrowRight />
				</button>
			</form>
			<div className="auth-switch">
				<Link to="/login">Back to login</Link>
			</div>
		</AuthLayout>
	);
}
