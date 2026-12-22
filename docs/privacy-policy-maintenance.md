# Keeping the privacy policy and terms up to date

The privacy policy (`/privacy`) and terms (`/terms`) live in `src/pages/Legal.tsx`.
Facts they depend on (operator name and address, CVR, contact email, minimum age,
provider regions, "Last updated" date) live in `src/legal/operator.ts`.

**Update the pages and `lastUpdated` before shipping any change below.** For
significant changes to how personal data is used, users must be told before the
change takes effect (the policy promises this).

## Changes that require an update

- **Analytics, tracking or advertising**: any analytics tool, pixel, session
  recording, A/B testing or ad network. Non-essential cookies or similar storage
  also need a consent banner *before* they are set.
- **A new service that receives user data**: a new hosting provider, email
  provider, AI model provider, payment provider, error tracker (for example
  Sentry), support chat, CDN that logs IPs, and so on. Also when an existing
  provider is replaced, or a provider's data region changes.
- **New kinds of personal data**: for example uploading reference images, profile
  pictures, phone numbers, birthdays, location, or storing prompts somewhere new.
- **New purposes**: using prompts or images to train or fine-tune models, showing
  designs publicly or to other users, marketing emails or newsletters.
- **Retention changes**: how long generated images are kept (currently about one
  month, `delete_at` default and the daily `cleanup-old-images` job), how long
  accounts or logs are kept, or what account deletion removes.
- **Sign-in changes**: adding or removing a sign-in provider (Apple, GitHub, …).
- **Who runs Inkspired**: a new owner, a company (ApS) or a CVR number, a new
  address or contact email.
- **Payments and plans**: new plans, free-trial rules, refund or cancellation
  rules, or prices (terms).
- **Users outside the EU or under-age users**: targeting new countries, or
  changing the minimum age.

## Changes that don't

Visual redesigns, copy changes, bug fixes and new features that don't touch the
list above.

## Current providers (keep in sync with the policy)

| Provider | Role | Receives |
|---|---|---|
| Supabase | Auth, database, storage, auth emails | Account, profile, prompts, images, subscription data |
| WaveSpeedAI (Singapore) | Image generation | Prompt text with the style template only |
| Stripe | Payments and subscriptions | Payment details, email, subscription |
| Resend | Email delivery | Recipient email, email content |
| Netlify | Website hosting | Request logs (IP address) |
| Railway | Generation backend hosting | Request logs (IP address), prompts in transit |
| Zoho | privacy@inkspired-ai.com inbox | Emails users send |
| Google, Facebook | Optional sign-in | Sign-in data, under their own policies |
