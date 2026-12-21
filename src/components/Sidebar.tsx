import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
	ChevronRight,
	CreditCard,
	Images,
	LogIn,
	LogOut,
	PanelLeft,
	UserRound,
} from 'lucide-react';
import { Link, NavLink, useMatch } from 'react-router';
import { useAuth } from '@/AuthContext';
import { Wordmark } from './Wordmark';
import TattooMachine from './icons/TattooMachine';
import './Sidebar.css';

interface SidebarProps {
	onLoginClick: () => void;
	onBilling: (hasAccess: boolean) => void;
	hasAccess?: boolean;
	children?: ReactNode;
}

function BillingAction({
	hasAccess,
	onBilling,
}: Pick<SidebarProps, 'hasAccess' | 'onBilling'>) {
	const { claims, supabase } = useAuth();
	const userId = claims?.sub;
	const [access, setAccess] = useState<boolean | null>();

	// Gallery doesn't otherwise load a profile. Only look it up while the menu is open.
	useEffect(() => {
		if (hasAccess !== undefined || typeof userId !== 'string') return;
		let active = true;
		supabase
			.from('profiles')
			.select('has_access')
			.eq('user_id', userId)
			.maybeSingle()
			.then(({ data, error }) => {
				if (active) setAccess(error ? null : (data?.has_access ?? null));
			});
		return () => {
			active = false;
		};
	}, [hasAccess, supabase, userId]);

	const premium = hasAccess ?? access;
	if (premium === null)
		return <p role="status">Plan unavailable. Reopen to retry.</p>;
	return (
		<button
			disabled={premium === undefined}
			onClick={() => onBilling(!!premium)}
		>
			<CreditCard />
			{premium === undefined
				? 'Checking plan…'
				: premium
					? 'Manage subscription'
					: 'View plans'}
		</button>
	);
}

export default function Sidebar({
	onLoginClick,
	onBilling,
	hasAccess,
	children,
}: SidebarProps) {
	const { claims, supabase } = useAuth();
	const [expanded, setExpanded] = useState(false);
	const [menuOpen, setMenuOpen] = useState(false);
	const trigger = useRef<HTMLButtonElement>(null);
	const menu = useRef<HTMLDivElement>(null);
	const profile = useMatch('/profile');
	const metadata = claims?.user_metadata as Record<string, unknown> | undefined;
	const email = typeof claims?.email === 'string' ? claims.email : '';
	const name =
		[metadata?.display_name, metadata?.full_name, email.split('@')[0]]
			.find(
				(value): value is string => typeof value === 'string' && !!value.trim(),
			)
			?.trim() || 'Account';

	useEffect(() => {
		if (!menuOpen) return;
		function outside(event: Event) {
			const target = event.target as Node;
			if (!trigger.current?.contains(target) && !menu.current?.contains(target))
				setMenuOpen(false);
		}
		function escape(event: KeyboardEvent) {
			if (event.key !== 'Escape') return;
			setMenuOpen(false);
			trigger.current?.focus();
		}
		document.addEventListener('pointerdown', outside);
		document.addEventListener('focusin', outside);
		document.addEventListener('keydown', escape);
		return () => {
			document.removeEventListener('pointerdown', outside);
			document.removeEventListener('focusin', outside);
			document.removeEventListener('keydown', escape);
		};
	}, [menuOpen]);

	const toggle = () => setExpanded(!expanded);
	return (
		<>
			<aside
				className="studio-rail"
				data-expanded={expanded}
				onKeyDown={(event) => {
					if (event.key === 'Escape' && !menuOpen) setExpanded(false);
				}}
			>
				<button
					className="rail-brand"
					onClick={toggle}
					aria-expanded={expanded}
					aria-label="Toggle Inkspired menu"
				>
					<img src="/ink-drop.svg" alt="" />
					{expanded && <Wordmark compact />}
				</button>
				<nav aria-label="Studio">
					<NavLink to="/" end title="Create" aria-label="Create">
						<TattooMachine />
						<span>Create</span>
					</NavLink>
					<NavLink to="/gallery" title="My Gallery" aria-label="My Gallery">
						<Images />
						<span>Gallery</span>
					</NavLink>
				</nav>
				<button
					className="rail-toggle"
					onClick={toggle}
					aria-label="Toggle sidebar"
					aria-expanded={expanded}
				>
					<PanelLeft />
					<span>Collapse</span>
				</button>
				<button
					className="rail-account"
					ref={trigger}
					aria-label={claims ? 'Account menu' : 'Log in'}
					aria-expanded={claims ? menuOpen : undefined}
					aria-controls={menuOpen ? 'account-menu' : undefined}
					aria-current={claims && profile ? 'page' : undefined}
					onClick={() => (claims ? setMenuOpen(!menuOpen) : onLoginClick())}
				>
					{claims ? <b>{Array.from(name)[0].toUpperCase()}</b> : <LogIn />}
					<span>{claims ? name : 'Log in'}</span>
				</button>
			</aside>
			{menuOpen && claims && (
				<div id="account-menu" className="account-menu" ref={menu}>
					<div>
						{name}
						<small>{email}</small>
					</div>
					<NavLink to="/profile" onClick={() => setMenuOpen(false)}>
						<UserRound />
						My Profile
						<ChevronRight />
					</NavLink>
					<BillingAction
						key={String(claims.sub)}
						hasAccess={hasAccess}
						onBilling={(access) => {
							setMenuOpen(false);
							trigger.current?.focus();
							onBilling(access);
						}}
					/>
					<button
						onClick={async () => {
							setMenuOpen(false);
							await supabase.auth.signOut();
						}}
					>
						<LogOut />
						Log out
					</button>
				</div>
			)}
			<header className="studio-top">
				<Link to="/">
					<img src="/ink-drop.svg" alt="" />
					<Wordmark />
				</Link>
				{claims ? (
					children && <div className="studio-balance">{children}</div>
				) : (
					<button onClick={onLoginClick}>Log in</button>
				)}
			</header>
		</>
	);
}
