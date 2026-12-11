# Sponsor manager setup

Open /admin/sponsors directly. Without configuration, development mode offers a temporary preview in tab memory. Reloading clears it. Production fails closed. The preview never publishes campaigns.

## Connect a Supabase project

1. Use a project you control. Run supabase/sponsors.sql once in its SQL editor. Check that sponsor_bookings has row-level security enabled and no anonymous or authenticated policies. The sponsor-art bucket serves public creative. Do not add public write policies.
2. Create a confirmed email/password user in Supabase Authentication. Copy the user UUID. Disable public signup if this project is dedicated to admin access.
3. Set SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, SUPABASE_SECRET_KEY and SPONSOR_ADMIN_USER_ID in your private .env.local and hosting environment. Use the Supabase project URL without a trailing slash. The admin ID is the UUID, not the email address. Only the URL and publishable key reach the login page. Never put a secret key or GA4 token in NEXT_PUBLIC variables or commit credentials.
4. Restart development or rebuild and deploy after initial configuration. Open /admin/sponsors directly in a fresh tab. Sign in with the approved account. Sessions stay in memory. Sign in again after a refresh or token expiry.
5. Test a paused booking before going live. Use only public approved artwork. Uploading stores a public file immediately, even if you cancel the draft. Removing artwork from a booking does not delete it from Storage. Remove unused assets manually after checking active campaigns.

## Manage inventory

Use the Adsterra provider and enable ads. Direct placements follow the existing banner consent gate. AdSense mode uses separate slots. Existing config/sponsors.ts entries remain fallback campaigns and do not appear in the dashboard.

Use / for home, /image/* for image tools, /image/convert for a single tool, or /blog/* for guides. A hub such as /image only has a bottom slot. Sidebars are desktop only. Avoid overlapping wildcard and exact paths. The newest created matching database booking wins. The editor checks for matching paths in the loaded list. Use one editing session at a time.

All times are UTC with an exclusive end. Saving an edit pauses the booking. Activate it from the list. Payment records are manual bookkeeping and do not control activation. Store invoice references only. No money is transferred. Allow about 90 seconds for changes to reach an open visible page. When the feed is unavailable, the existing fallback applies.

## Reports

Set GA4_PROPERTY_ID to the numeric property ID. Enable the Google Analytics Data API in Google Cloud and grant the service account Viewer access on the GA4 property. Store its JSON key outside the repository and set GA4_SERVICE_ACCOUNT_FILE to its absolute path locally. On Vercel use GA4_SERVICE_ACCOUNT_JSON with the complete JSON as a private environment variable. The dashboard renews read-only tokens automatically. GA4_ACCESS_TOKEN is a manual fallback when neither service account setting is present. Dashboard CSV includes all managed campaign IDs. Filter to the intended sponsor before sharing. Missing Google Analytics data is not proof of zero activity.

## Export a single campaign

Use the campaign ID from the manager or the static campaign configuration. GA4 records it as `sponsor_<campaign-id>` on the `view_promotion` and `select_promotion` events.

Enable the Google Analytics Data API for your Google Cloud project. Use a Google account with Viewer access to the GA4 property. Set GA4_PROPERTY_ID to the numeric property ID and GA4_ACCESS_TOKEN to a short-lived OAuth access token with the analytics.readonly scope in your local shell. Keep tokens out of source control and public environment variables.

Run this PowerShell example from the project root with your dates and ID.

    node scripts/sponsor-report.mjs 2027-01-01 2027-01-31 example-2027-01 | Set-Content -Encoding utf8 report.csv

Both dates are inclusive in the GA4 property time zone. Campaign scheduling uses UTC. Check for warnings or missing data before sharing. Allow time for GA4 processing.

## What the numbers mean

Only visits with analytics and banner permission are counted. Blocking software and GA4 processing can reduce measured totals. A view requires at least half the banner in the viewport for one continuous second in a visible tab, once per mounted placement. Each link activation counts separately, including clicks before the first second. CTR is total clicks divided by measured views, expressed as a percentage and left blank for zero views. These are engagement estimates, not unique visitor counts or audited billing records.
