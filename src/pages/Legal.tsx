import { useEffect, type ReactNode } from 'react';
import { Link } from 'react-router';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { AuthLayout } from '@/components/AuthLayout';
import { Wordmark } from '@/components/Wordmark';
import { operator } from '@/legal/operator';
import '@/components/AuthLayout.css';
import './Legal.css';

/** Shows a value from operator.ts, or a highlighted placeholder until it is filled in. */
function Fill({ value, label }: { value: string | null; label: string }) {
	return value ? (
		<>{value}</>
	) : (
		<mark className="legal-missing">[{label}]</mark>
	);
}

const Mail = () => <a href={`mailto:${operator.email}`}>{operator.email}</a>;

function LegalLayout({
	title,
	showUpdated = true,
	children,
}: {
	title: ReactNode;
	/** Legal documents show their last-updated date; the contact page doesn't. */
	showUpdated?: boolean;
	children: ReactNode;
}) {
	const reduceMotion = useReducedMotion();
	useEffect(() => {
		window.scrollTo(0, 0);
	}, []);
	return (
		<div className="legal-page">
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
				className="legal-stage"
				initial={reduceMotion ? false : { opacity: 0.35, y: 12 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
			>
				<article className="legal-document">
					<h1>{title}</h1>
					{showUpdated && (
						<p className="legal-updated">Last updated {operator.lastUpdated}</p>
					)}
					{children}
				</article>
			</motion.main>
		</div>
	);
}

export function PrivacyPolicy() {
	const r = operator.regions;
	return (
		<LegalLayout
			title={
				<>
					Privacy <em>policy.</em>
				</>
			}
		>
			<p className="legal-lead">
				This policy explains what personal data Inkspired collects when you use
				inkspired-ai.com, why, who helps us process it, how long we keep it and
				what your rights are.
			</p>

			<h2>Who is responsible</h2>
			<p>
				Inkspired is run by <Fill value={operator.name} label="full name" />,{' '}
				<Fill value={operator.address} label="address" />
				{operator.cvr && <>, CVR {operator.cvr}</>}, Denmark. We are the data
				controller for the personal data described here. Contact us about
				privacy at <Mail />.
			</p>

			<h2>What we collect and why</h2>
			<h3>Your account</h3>
			<p>
				Your email address, your password (stored only in hashed form) and the
				display name you choose. If you sign in with Google or Facebook, we
				receive your name, email address and profile picture link from them. We
				use this to create and run your account. Legal basis: performance of our
				agreement with you (GDPR art. 6(1)(b)).
			</p>
			<h3>Your designs</h3>
			<p>
				The prompts you write, the style you pick and the images we generate for
				you, with the date they were created. We use them to create your designs
				and show them in your gallery. Legal basis: performance of our agreement
				(art. 6(1)(b)).
			</p>
			<h3>Drops, subscriptions and payments</h3>
			<p>
				Your drop balance, whether you have Premium, your plan, its status and
				renewal date, and the customer and subscription IDs Stripe gives us.
				Card and payment details are entered directly with Stripe and never
				reach us. Legal basis: performance of our agreement (art. 6(1)(b)) and,
				for payment records, our legal obligations under Danish bookkeeping law
				(art. 6(1)(c)).
			</p>
			<h3>Emails</h3>
			<p>
				We send emails needed for your account, such as confirming your email
				address and resetting your password. If you write to us, we keep your
				message and our reply while we handle your request. Legal basis:
				performance of our agreement (art. 6(1)(b)) and our legitimate interest
				in answering you (art. 6(1)(f)).
			</p>
			<h3>Technical data</h3>
			<p>
				When you use Inkspired, our hosting providers process technical data
				such as your IP address, browser type and the time of requests, in
				server logs. Our generation service also uses your IP address to limit
				how many requests can be made in a short time. We use this to keep
				Inkspired secure, prevent abuse and fix errors. Legal basis: our
				legitimate interest in a secure, working service (art. 6(1)(f)).
			</p>

			<h2>Cookies and storage in your browser</h2>
			<p>
				We don’t use analytics, advertising or tracking cookies. Your browser
				stores your login session (in local storage) so you stay signed in, and
				the current homepage headline (in session storage). When you open
				checkout, Stripe sets cookies it needs to process payments and prevent
				fraud. All of this is strictly necessary for the features you use, so we
				don’t ask for consent to it.
			</p>

			<h2>Who processes data for us</h2>
			<p>
				We use the following providers. They process data on our behalf and only
				for the purposes above, except where noted.
			</p>
			<ul>
				<li>
					<strong>Supabase</strong> (accounts, database, image storage, emails
					about your account): data stored in{' '}
					<Fill value={r.supabase} label="Supabase region" />.
				</li>
				<li>
					<strong>WaveSpeedAI</strong>, Singapore (image generation): receives
					only the text of your prompt combined with the chosen style, never
					your name, email or account ID. According to WaveSpeedAI, prompts are
					not used to train models and generated files are deleted within 7
					days.
				</li>
				<li>
					<strong>Stripe</strong> (payments and subscriptions). Stripe is also
					an independent controller for some payment data under its own privacy
					policy.
				</li>
				<li>
					<strong>Resend</strong> (delivering account emails): data processed in{' '}
					<Fill value={r.resend} label="Resend region" />.
				</li>
				<li>
					<strong>Netlify</strong>, USA (hosting the website).
				</li>
				<li>
					<strong>Railway</strong> (hosting our generation service): runs in{' '}
					<Fill value={r.railway} label="Railway region" />.
				</li>
				<li>
					<strong>Zoho</strong> (our email inbox): data stored in{' '}
					<Fill value={r.zoho} label="Zoho data centre" />.
				</li>
				<li>
					<strong>Google</strong> and <strong>Facebook</strong>, only if you
					choose to sign in with them, under their own privacy policies.
				</li>
			</ul>
			<p>We don’t sell your personal data or share it for advertising.</p>

			<h2>Transfers outside the EU</h2>
			<p>
				Some providers are based in, or process data in, countries outside the
				EU/EEA, such as the USA and Singapore. For transfers to the USA we rely
				on the EU–US Data Privacy Framework where the provider is certified
				under it, and otherwise, as for transfers to other countries, on the
				European Commission’s standard contractual clauses in our agreements
				with the providers. You can ask us for more information at <Mail />.
			</p>

			<h2>How long we keep data</h2>
			<ul>
				<li>
					Generated images, their prompts and styles: deleted automatically
					about one month after creation.
				</li>
				<li>
					Your account, profile and subscription details: until you delete your
					account.
				</li>
				<li>
					When you delete your account in your profile, we delete your account,
					profile, subscription details and all your images right away, and
					cancel an active subscription.
				</li>
				<li>
					Payment records: kept by Stripe and, where required, by us for as long
					as Danish bookkeeping law requires (currently five years).
				</li>
				<li>
					Emails you send us: for as long as needed to handle your request.
				</li>
				<li>
					Server logs: for the limited periods our hosting providers keep them.
				</li>
			</ul>

			<h2>Your rights</h2>
			<p>
				You have the right to access the personal data we hold about you, to
				have it corrected or deleted, to restrict or object to our processing of
				it, and to receive it in a portable format. You can change your display
				name and password and delete your account yourself in your profile. For
				anything else, write to <Mail />. We reply within one month.
			</p>

			<h2>Automated decisions</h2>
			<p>
				We don’t make decisions about you based solely on automated processing,
				including profiling, that have legal or similarly significant effects.
			</p>

			<h2>Children</h2>
			<p>
				Inkspired is not intended for anyone under {operator.minimumAge}. If you
				believe a child has given us personal data, contact us and we’ll delete
				it.
			</p>

			<h2>Changes to this policy</h2>
			<p>
				If we change how we use personal data, we’ll update this page and the
				date above. For significant changes, we’ll also tell you by email or in
				the app before they take effect.
			</p>
		</LegalLayout>
	);
}

export function TermsOfService() {
	return (
		<LegalLayout
			title={
				<>
					Terms of <em>service.</em>
				</>
			}
		>
			<p className="legal-lead">
				These terms apply when you use Inkspired at inkspired-ai.com. By
				creating an account or using the service, you agree to them.
			</p>

			<h2>Who we are</h2>
			<p>
				Inkspired is run by <Fill value={operator.name} label="full name" />,{' '}
				<Fill value={operator.address} label="address" />
				{operator.cvr && <>, CVR {operator.cvr}</>}, Denmark. Contact: <Mail />.
			</p>

			<h2>The service</h2>
			<p>
				Inkspired generates tattoo design ideas with AI from the descriptions
				you write. Results vary and may contain mistakes. A design is a starting
				point, not a finished stencil: always have a qualified tattoo artist
				review and adapt it before it’s tattooed.
			</p>

			<h2>Your account</h2>
			<p>
				You must be at least {operator.minimumAge} to use Inkspired. Give
				accurate information, keep your password safe, and don’t share your
				account. You’re responsible for what happens under your account.
			</p>

			<h2>Drops and Premium</h2>
			<ul>
				<li>
					New accounts receive a small number of free drops. Each design uses
					one drop. Drops have no cash value and can’t be transferred. If a
					generation fails, the drop is returned.
				</li>
				<li>
					Premium gives unlimited designs for as long as your subscription is
					active. Prices and billing intervals (weekly, monthly or annual) are
					shown before you pay.
				</li>
				<li>
					Subscriptions renew automatically at the same price and interval until
					you cancel. You can cancel at any time under Manage subscription.
					Unless the billing portal says otherwise, Premium then stays active
					until the end of the period you have paid for.
				</li>
				<li>
					Deleting your account cancels an active subscription immediately, with
					no refund for the remaining period.
				</li>
			</ul>

			<h2>Acceptable use</h2>
			<p>Don’t use Inkspired to:</p>
			<ul>
				<li>
					create content that is illegal, sexual content involving minors, or
					content that threatens, harasses or promotes hatred against people;
				</li>
				<li>
					infringe the rights of others, including copyright, trademarks and the
					right to one’s own likeness;
				</li>
				<li>
					disrupt the service, get around limits or access it by automated
					means.
				</li>
			</ul>
			<p>We may block prompts or suspend accounts that break these rules.</p>

			<h2>Your prompts and designs</h2>
			<p>
				You keep whatever rights you have in your prompts. As far as any rights
				arise in the generated designs, they belong to you, and you may use
				them, including for tattoos. AI-generated images may not be protected by
				copyright, and similar images may be generated for other people. We use
				your prompts and designs only to provide the service; we don’t use them
				to train AI models. Designs are deleted automatically about one month
				after creation, so download the ones you want to keep.
			</p>

			<h2>Availability and changes</h2>
			<p>
				We work to keep Inkspired available but can’t guarantee it will always
				work without interruption. We may change or discontinue features. If we
				make changes that affect a paid subscription, we’ll tell you in advance.
			</p>

			<h2>Liability</h2>
			<p>
				Inkspired is provided as it is. To the extent the law allows, we are not
				liable for indirect losses or for how you use the designs. Nothing in
				these terms limits rights you have as a consumer under mandatory law.
			</p>

			<h2>Ending your use</h2>
			<p>
				You can stop using Inkspired and delete your account at any time in your
				profile. We may suspend or close accounts that seriously or repeatedly
				break these terms.
			</p>

			<h2>Changes to these terms</h2>
			<p>
				We may update these terms. We’ll tell you about significant changes
				before they take effect; if you keep using Inkspired afterwards, the new
				terms apply.
			</p>

			<h2>Law and complaints</h2>
			<p>
				These terms are governed by Danish law. If you’re a consumer, you keep
				the protection of the mandatory rules of the country where you live. If
				you have a complaint, contact us at <Mail />.
			</p>
		</LegalLayout>
	);
}

export function Contact() {
	return (
		<LegalLayout
			showUpdated={false}
			title={
				<>
					Get in <em>touch.</em>
				</>
			}
		>
			<p className="legal-lead">
				Questions, feedback or ideas for Inkspired? Send us an email and we'll
				get back to you.
			</p>
			<a className="contact-email" href={`mailto:${operator.contactEmail}`}>
				{operator.contactEmail}
			</a>

			<h2>Specific questions</h2>
			<h3>Your account, drops or billing</h3>
			<p>
				Write to{' '}
				<a href={`mailto:${operator.supportEmail}`}>{operator.supportEmail}</a>.
			</p>
			<h3>Your personal data</h3>
			<p>
				For access, correction or deletion requests, write to <Mail />. The{' '}
				<Link to="/privacy">privacy policy</Link> explains your rights.
			</p>
		</LegalLayout>
	);
}

export function NotFound() {
	return (
		<AuthLayout>
			<h1>
				Page not <em>found.</em>
			</h1>
			<p>This page doesn’t exist.</p>
			<Link className="auth-cta" to="/">
				Back to the studio
				<ArrowRight />
			</Link>
		</AuthLayout>
	);
}
