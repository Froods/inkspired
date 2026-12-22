import { Link } from 'react-router';
import { Wordmark } from './Wordmark';
import { operator } from '@/legal/operator';
import './SiteFooter.css';

/**
 * Site-wide footer. It sits after the page content, so the ink stroke that
 * ends each page (see Background) runs into its top and acts as the divider.
 */
export default function SiteFooter() {
	return (
		<footer className="site-footer">
			<div className="site-footer-inner">
				<div className="site-footer-brand">
					<Link to="/" className="site-footer-logo" aria-label="Inkspired home">
						<img src="/ink-drop.svg" alt="" />
						<Wordmark compact />
					</Link>
					<p>Describe a tattoo idea, pick a style and get a custom design.</p>
					<a href={`mailto:${operator.supportEmail}`}>{operator.supportEmail}</a>
				</div>
				<nav aria-label="Studio pages">
					<h2>Studio</h2>
					<Link to="/">Create a design</Link>
					<Link to="/gallery">My gallery</Link>
				</nav>
				<nav aria-label="About pages">
					<h2>About</h2>
					<Link to="/contact">Contact</Link>
					<Link to="/privacy">Privacy policy</Link>
					<Link to="/terms">Terms of service</Link>
				</nav>
			</div>
			<p className="site-footer-copy">© {new Date().getFullYear()} Inkspired</p>
		</footer>
	);
}
