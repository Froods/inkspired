import { useState } from 'react';
import { useAuth } from '@/AuthContext';
import { AuthError, AuthField, AuthLayout } from '@/components/AuthLayout';
import { Link } from 'react-router';
import { ArrowRight, Mail } from 'lucide-react';
import { authErrorMessage } from '@/lib/authError';

export default function SignUp() {
	const { supabase } = useAuth();

	const [email, setEmail] = useState('');
	const [password, setPassword] = useState('');
	const [confirmPassword, setConfirmPassword] = useState('');
	const [error, setError] = useState<string | null>(null);
	const [loading, setLoading] = useState(false);
	const [success, setSuccess] = useState(false);

	const handleSignup = async () => {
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

		const { data, error } = await supabase.auth.signUp({ email, password });

		setLoading(false);

		if (error?.message === 'Unable to validate email address: invalid format') {
			setError('Invalid email address.');
		} else if (error) {
			setError(authErrorMessage(error));
		} else if (data.user?.identities?.length === 0) {
			// ^ This checks for if an account already exists with the given email
			setError('An account with this email already exists.');
		} else {
			setSuccess(true);
		}
	};

	if (success) {
		return (
			<AuthLayout>
				<Mail />
				<h1>Check your inbox</h1>
				<p>Follow the verification link to finish creating your account.</p>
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
				Create an <em>account.</em>
			</h1>
			<p>Sign up with email to start your tattoo collection.</p>
			<form
				onSubmit={(e) => {
					e.preventDefault();
					if (!loading) void handleSignup();
				}}
			>
				<AuthField
					label="Email"
					type="email"
					name="email"
					autoComplete="email"
					value={email}
					onChange={setEmail}
				/>
				<AuthField
					label="Password"
					type="password"
					name="password"
					autoComplete="new-password"
					value={password}
					onChange={setPassword}
				/>
				<AuthField
					label="Confirm password"
					type="password"
					name="confirm-password"
					autoComplete="new-password"
					value={confirmPassword}
					onChange={setConfirmPassword}
				/>
				{error && <AuthError>{error}</AuthError>}
				<button className="auth-cta" type="submit" disabled={loading}>
					Sign up
					<ArrowRight />
				</button>
			</form>
			<p className="auth-terms">
				By signing up, you agree to the <Link to="/terms">Terms</Link> and{' '}
				<Link to="/privacy">Privacy policy</Link>.
			</p>
			<div className="auth-switch">
				Already have an account? <Link to="/login">Log in</Link>
			</div>
		</AuthLayout>
	);
}
