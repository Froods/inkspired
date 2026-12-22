/**
 * Facts the privacy policy and terms depend on. Fill in every `null` before
 * publishing: the pages show a highlighted placeholder while a value is missing.
 * When anything here or in docs/privacy-policy-maintenance.md changes, update
 * the pages and `lastUpdated`.
 */
export const operator = {
	/** Data controller and service provider (GDPR art. 13, e-handelsloven § 7). */
	name: 'Frederik Reichle' as string | null,
	/** Physical address where the service is run from (e-handelsloven § 7). */
	address: 'Vesterport 8E, Aarhus' as string | null,
	/** Only with a CVR number (company or registered sole proprietorship). */
	cvr: null as string | null,
	email: 'privacy@inkspired-ai.com',
	/** Help with accounts, drops and billing; shown in the site footer. */
	supportEmail: 'support@inkspired-ai.com',
	/** General enquiries; shown on the contact page. */
	contactEmail: 'contact@inkspired-ai.com',
	lastUpdated: '22 December 2026',
	/** Minimum age to use Inkspired. */
	minimumAge: 18,
	/** Where each provider stores data. Check each dashboard. */
	regions: {
		supabase: 'the USA (North California)' as string | null, // Supabase → Project Settings → General → Region (us-west-1)
		railway: 'the USA (California)' as string | null, // Railway → service → Settings → Region (US West)
		resend: 'the USA (North Virginia)' as string | null, // Resend → Domains → region of inkspired-ai.com (us-east-1)
		zoho: 'the EU' as string | null, // Zoho Mail: zoho.eu = EU, zoho.com = US
	},
};
