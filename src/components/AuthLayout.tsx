import { useId, useState, type ComponentProps, type ReactNode } from 'react';
import { Link } from 'react-router';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { Wordmark } from './Wordmark';
import './AuthLayout.css';

// Shared frame for /login, /signup, /forgot-password and /reset-password.
export function AuthLayout({ children }: { children: ReactNode }) {
	const reduceMotion = useReducedMotion();
	return (
		<div className="auth-page">
			<header className="auth-top">
				<Link to="/" className="auth-brand">
					<img src="/ink-drop.svg" alt="" />
					<Wordmark />
				</Link>
				<Link to="/" className="auth-return">
					<ArrowLeft />
					Back to studio
				</Link>
			</header>
			<motion.main
				className="auth-stage"
				initial={reduceMotion ? false : { opacity: 0.35, y: 12 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
			>
				<section className="auth-access">{children}</section>
			</motion.main>
		</div>
	);
}

type FieldProps = {
	label: string;
	value: string;
	onChange: (value: string) => void;
} & Omit<ComponentProps<'input'>, 'id' | 'value' | 'onChange'>;

export function AuthField({ label, value, onChange, type = 'text', ...input }: FieldProps) {
	const id = useId();
	const [shown, setShown] = useState(false);
	const password = type === 'password';
	return (
		<div className="auth-field">
			<label htmlFor={id}>{label}</label>
			<div>
				<input
					id={id}
					type={password && shown ? 'text' : type}
					value={value}
					onChange={(event) => onChange(event.target.value)}
					placeholder={password ? '••••••••' : type === 'email' ? 'you@example.com' : undefined}
					{...input}
				/>
				{password && (
					<button
						type="button"
						aria-label={`${shown ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
						onClick={() => setShown(!shown)}
					>
						{shown ? <EyeOff /> : <Eye />}
					</button>
				)}
			</div>
		</div>
	);
}

export function AuthError({ children }: { children: ReactNode }) {
	return (
		<p className="auth-error" role="alert">
			{children}
		</p>
	);
}
