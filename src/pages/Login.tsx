import { useState } from 'react';
import { useAuth } from '@/AuthContext';
import { AuthError, AuthField, AuthLayout } from '@/components/AuthLayout';
import { Link, useNavigate } from 'react-router';
import { ArrowRight } from 'lucide-react';
import { authErrorMessage } from '@/lib/authError';

export default function Login() {
	const { supabase } = useAuth();
	const navigate = useNavigate();

	const [email, setEmail] = useState('');
	const [password, setPassword] = useState('');
	const [error, setError] = useState<string | null>(null);
	const [loading, setLoading] = useState(false);

	const handleLogin = async () => {
		setError(null);
		setLoading(true);

		const { error } = await supabase.auth.signInWithPassword({
			email,
			password,
		});

		setLoading(false);

		if (error?.message === 'Invalid login credentials') {
			setError('Incorrect email or password.');
		} else if (error) {
			setError(authErrorMessage(error));
		} else {
			navigate('/');
		}
		// On success, Supabase triggers onAuthStateChange in AuthContext,
		// which updates claims automatically.
	};

	return (
		<AuthLayout>
			<h1>
				Welcome <em>back.</em>
			</h1>
			<p>Log in to create and revisit your designs.</p>
			<form
				onSubmit={(e) => {
					e.preventDefault();
					if (!loading) void handleLogin();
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
					autoComplete="current-password"
					value={password}
					onChange={setPassword}
				/>
				<Link className="auth-forgot" to="/forgot-password">
					Forgot password?
				</Link>
				{error && <AuthError>{error}</AuthError>}
				<button className="auth-cta" type="submit" disabled={loading}>
					{loading ? 'Logging in…' : 'Log in'}
					<ArrowRight />
				</button>
			</form>
			<div className="auth-switch">
				New to Inkstroke? <Link to="/signup">Create an account</Link>
			</div>
		</AuthLayout>
	);
}
