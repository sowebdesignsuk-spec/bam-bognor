# BAM (Bognor Arts & Music) — Phase 1 Website Plan

**Source:** BAM Website v8 — Phase 1 Technical Specification
**Prepared by:** SO Web Designs
**Platform:** Custom build on Vercel (Next.js + Payload CMS). Replaces the earlier WordPress approach
**Status:** v3. Platform change and public name signed off; membership tiers agreed (25 September 2026)
**Date:** 24 September 2026

---

## 1. Summary

BAM needs a community arts hub for Bognor Regis. At its core it is a **moderated events listing** built on three linked directories: **Events, Venues and Organisations**. Around that sit a **membership application process**, a **member login area** for submitting events, and a **news section**.

This plan delivers Phase 1 as a **custom web application hosted on Vercel**:

- **Next.js** for the public site.
- **Payload CMS**, an open-source, code-first CMS that runs *inside* the Next.js app, for the volunteer admin area, member accounts, roles and approval workflows.
- **Postgres** for data, **Vercel Blob** for images, and **Resend** for email.

The result is one codebase, one deployment and one bill, with an admin panel volunteers can use without technical knowledge.

### Why this stack rather than a fully bespoke build
The spec asks for "an established CMS … without unnecessary bespoke development". Payload gives us an established, maintained CMS layer, so we build an admin UI from scratch for **none** of these:

- authentication and password reset
- role-based access control
- drafts, versions and approval statuses
- the media library with automatic image resizing
- form builder, SEO and search plugins

Our custom work concentrates on the public front end and the BAM-specific workflows.

### Trade-offs the steering group should know about (vs WordPress)

| | Custom (Vercel + Payload) | WordPress |
|---|---|---|
| Speed / Core Web Vitals | Excellent (static and edge-cached pages) | Good with tuning |
| Security surface | Small (no third-party plugin sprawl, no public wp-login) | Larger; relies on plugin updates |
| Accessibility control | Full control of markup (easier to hit WCAG 2.2 AA properly) | Depends on theme/plugins |
| Recurring costs | Low; no plugin licences | Several annual plugin licences |
| Build time | Longer (about 12–13 weeks) | About 9 weeks |
| Who can maintain it | Needs a JavaScript/Next.js developer | Any WordPress developer |
| Adding features later | Developer work, but no plugin conflicts | Often a plugin install |

**Key message for BAM:** a custom build is faster, more secure and cheaper to run, but BAM depends on a developer for changes beyond content. A **support/maintenance agreement** should be part of the proposal.

---

## 2. Review: what the spec gets right

- A clear Phase 1 / Phase 2 split, with an explicit "not required" for AI or advanced search.
- Moderation on everything: event submissions and membership applications need approval before anything goes public. That's the right call for a volunteer-run site.
- GDPR, accessibility (WCAG 2.2 AA), security and backups are all named from the start.
- It asks for a training guide and a credentials handover.
- Past events hide automatically but stay archived.

---

## 3. Review: issues and recommended improvements

### 3.1 Contradictions and inconsistencies to resolve

| # | Issue | Recommendation |
|---|-------|----------------|
| 1 | **Naming.** The spec says "BAM", "Bognor Arts & Music" and "BAM Connect". | Confirm the public brand name. Is "BAM Connect" the platform name or leftover wording? This affects the logo, domain, titles and schema. |
| 2 | **Maps (s13).** It asks for maps "where practical", then says "definitely not for now". | Take interactive maps out of Phase 1. Include a free **"Get directions"** link (a Google Maps URL built from the address, with no API key and no cost). Store lat/lng on venues now so the Phase 2 map is trivial. |
| 3 | **Event fields vs submission fields (s5 vs s6).** The submission form has no end time, age group, organisation or recurrence fields. | Align them. The submission form captures every public event field. |
| 4 | **Newsletter.** It's "if included" in s4 but required in s14. | In scope (Brevo API; cheap). |
| 5 | **Member ↔ organisation relationship** is undefined. | One member can manage one or more organisations. Events a member submits link to their organisation. Profile edits are moderated like events. |
| 6 | **Section 21 (hosting)** is headings only. | Answered in section 8 of this plan. |
| 7 | **Spec says "WordPress or another established CMS".** | Payload CMS satisfies this. Record the platform change in the spec (v9) so the steering group has approved it. |

### 3.2 Gaps: things the spec doesn't cover but should

1. **Membership tiers: DECIDED.** Both **free** and **paid** tiers. Paid membership is an **annual auto-renewing Stripe subscription**, and payment is taken **after BAM approves** the application (no refunds needed for rejections). What paid gives over free is **not yet decided**, so per-tier permissions are configurable in the admin (see 5.8).
2. **Venues not in the directory.** The submission form offers "choose a venue" **or** "new venue (name + address)". A new venue is created as a draft for admins to complete.
3. **Posters and accessibility.** Poster images are unreadable to screen readers. **Require a full text description + alt text**; the poster is never the only source of the information.
4. **Image rights confirmation** checkbox on submissions.
5. **Accessibility statement page** and **submission guidelines page**.
6. **Venue survey ↔ database alignment.** Survey questions should use fixed answers (checkboxes, capacity bands) so they map to filterable fields. Review the survey before it goes out.
7. **Ongoing maintenance.** Dependency and security updates for Next.js/Payload, monitoring and backups need an owner. On a custom build this **must** be a developer, so it needs a care plan.
8. **Timeline, budget and acceptance criteria.** The checklist is in section 9.
9. **"Add to calendar"** (.ics download + Google Calendar link) on event pages.
10. **Data retention periods.** BAM to define them (e.g. rejected applications deleted after 12 months). We can automate deletion with a scheduled job.

### 3.3 Improvements built into this plan

- **Cookieless analytics** (Umami or Plausible). No analytics cookie banner is needed, and a shareable dashboard gives volunteers visits, top pages, popular events and sources.
- **Cloudflare Turnstile** on all public forms. It's invisible and accessible spam protection.
- **Custom admin dashboard** in Payload: "Pending events (3)", "New membership applications (1)", "Add news", with big, obvious actions for volunteers.
- **schema.org/Event JSON-LD** on every event, for eligibility for Google's event listings.
- **Automatic image processing.** 5 MB upload limit, JPG/PNG/WebP only, resized to set sizes and served as WebP/AVIF through Next.js Image.
- **Accessibility built into components** from day one (focus states, skip links, semantic markup, reduced-motion support), plus automated axe checks in CI.

---

## 4. Decisions and inputs needed from BAM (before build)

| # | Item | Blocking? |
|---|------|-----------|
| 1 | Final logo files (SVG + PNG), brand colours/fonts | Design |
| 2 | ~~Public name~~ **Signed off** | Done |
| 3 | Domain name (registered in BAM's name) | Launch |
| 4 | Mailbox provider for info@ / events@ / membership@ | Launch |
| 5 | ~~Membership tiers~~ **Decided:** Basic (free, 2 events a year), Plus £20, Plus Concession £10 (honour system), Plus Organisation £50 (up to 3 logins). Paid tiers: unlimited events, can request homepage featuring, organisation profile, member directory. Tiers and benefits editable in the admin | Done |
| 5a | Stripe account in BAM's name (bank account + legal entity details needed for payouts) | Payments build |
| 6 | Legal status (group / CIC / charity). Affects nonprofit discounts | No |
| 7 | Venue survey questions, reviewed with us | Venue build |
| 8 | Final taxonomies: event categories, venue types, facilities, accessibility features, organisation types | Build |
| 9 | Copy: homepage intro, About, Membership | Content |
| 10 | Privacy policy, retention periods, submission guidelines (we supply templates) | Launch |
| 11 | Newsletter platform (Brevo recommended) and account holder | Launch |
| 12 | Maintenance arrangement (care plan) | Launch |
| 13 | Photography of Bognor, venues and past events | Design |
| 14 | Named admins/editors for accounts and training | Training |
| 15 | ~~Sign-off on the platform change~~ **Signed off** | Done |

---

## 5. Technical architecture

### 5.1 Stack

| Layer | Choice | Notes |
|---|---|---|
| Framework | **Next.js (App Router, TypeScript)** | Server components, ISR/on-demand revalidation for fast cached pages |
| CMS / admin / auth | **Payload CMS 3** (runs inside the Next.js app at `/admin`) | Collections, access control, drafts/versions, uploads, auth, hooks, admin dashboard customisation |
| Database | **Postgres** (Neon via the Vercel Marketplace) | Payload's Postgres adapter (Drizzle); point-in-time restore on Neon |
| Media storage | **Vercel Blob** (Payload storage adapter) | Image resizing via `sharp` on upload |
| Hosting | **Vercel** (Pro plan; see section 8) | Preview deployments per branch = free staging |
| Payments | **Stripe** (Checkout in subscription mode + Customer Portal + webhooks) | Annual auto-renewing paid membership; members manage cards/cancel via Stripe's hosted portal (no card data touches our site) |
| Email (transactional) | **Resend** (Payload email adapter) + React Email templates | SPF/DKIM/DMARC on the BAM domain |
| Newsletter | **Brevo** API (double opt-in) | No bespoke email marketing (s14) |
| Forms | Payload **Form Builder plugin** for the membership/contact forms | BAM can amend form fields without a developer (s9 requirement) |
| Search | Postgres full-text search via the Payload **Search plugin** (a unified index across events, venues, organisations and news) | Meets s12; no external service |
| Filtering | Server-side query params → Payload queries (URL-shareable filters) | Works without JavaScript; accessible |
| Recurring events | `rrule` library: store the rule on the event, generate occurrences | "Where practical" per spec: weekly/monthly patterns + exceptions |
| SEO | Payload **SEO plugin** + Next.js Metadata API, `sitemap.ts`, `robots.ts`, Event JSON-LD | |
| Analytics | **Umami** (cloud free tier or self-hosted) or **Plausible** | Cookieless |
| Spam | **Cloudflare Turnstile** | Server-side token verification |
| Styling | Tailwind CSS + a small accessible component set (Radix primitives where needed) | Design tokens contrast-checked to AA |
| Testing | Vitest (unit), Playwright (end-to-end workflows), axe-core (accessibility) in GitHub Actions | |
| Monitoring | Vercel logs + Sentry (free tier) + uptime check (Better Stack / UptimeRobot free) | |
| Source control | GitHub (BAM-owned organisation, SOWD as collaborator) | Handover-friendly |

### 5.2 Data model (Payload collections)

```
users            (auth: staff — Admin / Editor)          → can access /admin
members          (auth: approved BAM members)           → front-end portal only, never /admin
  - name, email, phone, tier → membershipTiers,
    membershipStatus (awaiting_payment/active/past_due/lapsed/cancelled/suspended), memberSince,
    stripeCustomerId, stripeSubscriptionId, currentPeriodEnd,
    organisations[] → organisations, practiceDescription, areasOfInterest[], skills
membershipTiers  (admin-editable)
  - name (e.g. "Friend" / "Member"), description, isPaid, annualPrice, stripePriceId,
    permissions: canSubmitEvents, canManageOrganisation, hasPublicListing, eventSubmissionLimit
membershipApplications
  - requestedTier → membershipTiers
  - applicant fields (name, org, contact, website/socials, location, practice type,
    practice description, interests, skills, extra) , consent + timestamp
  - status: new | more_info_requested | approved | rejected, adminNotes, reviewedBy
  - hook: on approved → create member (+ send set-password email), optional draft organisation;
          paid tier → member created as awaiting_payment + Stripe Checkout link emailed
events
  - title, slug, summary, description (rich text), poster (media, alt text required)
  - startDateTime, endDateTime, recurrence (rrule string, exceptions[])
  - venue → venues  |  newVenue {name, address} (if not listed)
  - organisation → organisations, submittedBy → members
  - categories[] → eventCategories
  - price { isFree, priceText }, bookingUrl, bookingContact
  - accessibilityInfo, ageGroup, otherInfo, imageRightsConfirmed
  - status: pending | published | rejected (+ rejectionReason), versions/drafts on
  - hooks: notify events@ on create; email member on publish/reject; revalidate pages
venues
  - name, slug, description, images[], address {line1, town, postcode}, lat/lng
  - capacity (number), capacityBand, venueType → venueTypes
  - facilities[] → facilities, accessibilityFeatures[] → accessibilityFeatures
  - accessibilityNotes, parking, publicTransport, performanceFacilities
  - contact {name, email, phone}, website, socials[], status (draft/published)
organisations
  - name, slug, shortDescription, logo, orgType → organisationTypes, activities
  - contact, website, socials[], managers[] → members, status
posts (news)
  - title, slug, heroImage, content, author → users, publishedAt, category → newsCategories
pages            (Home, About, Membership info, legal pages) — block-based layout builder
media            (uploads to Vercel Blob; sizes: thumb, card, hero, og; alt required)
taxonomies       eventCategories, venueTypes, facilities, accessibilityFeatures,
                 organisationTypes, newsCategories  (all admin-editable)
globals          header nav, footer (contact, socials, legal links), site settings,
                 homepage featured events, email routing addresses
forms / formSubmissions   (Form Builder plugin: contact form, future forms)
search           (Search plugin index)
```

### 5.3 Roles and access control

| Role | Collection | Access |
|---|---|---|
| **Admin** | users | Everything, including users, globals and settings |
| **Editor** | users | Events, venues, organisations, news, pages, media, taxonomies, applications, members. No staff user management or site settings |
| **Member** | members | Front-end portal only: submit events, view own submissions + status, edit own profile and the organisations they manage (changes go to review). **No /admin access** (enforced in Payload access control) |
| Public | — | Read published content only |

Access control lives in Payload's collection-level and field-level `access` functions, so it's enforced at the API level, not just hidden in the UI.

### 5.4 Key workflows

**Event submission (s6)**
Member logs in at `/members` → "Submit an event" (multi-step accessible form: details → venue → poster → review) → Turnstile + server validation → saved with status **pending** → Resend emails: confirmation to the member, alert to events@ → Editor opens the **Pending events** view in /admin → edits if needed → sets **published** (member gets an approval email; What's On, the venue page, the organisation page and the sitemap revalidate) or **rejected** with a reason (member gets an email) → after its end date the event is excluded from public queries (`endDateTime >= now`) and remains in the admin archive.

**Membership application (s9)**
Public form → Turnstile → saved as **new** → acknowledgement email + alert to membership@ → Editor reviews and amends → status:
- **more_info_requested**: the templated email goes to the applicant with the editor's note
- **rejected**: email sent
- **approved (free tier)**: an `afterChange` hook creates the member record as **active** and emails a secure set-password link; an optional draft organisation is created.
- **approved (paid tier)**: the member is created as **awaiting_payment** and the email includes a Stripe Checkout link (annual subscription). The Stripe `checkout.session.completed` webhook sets the member to **active**. Renewals happen automatically each year. Failed renewals set **past_due** (Stripe retries and emails); cancellation or final failure sets **lapsed**, and paid-only features switch off. Members manage their card or cancel via the Stripe Customer Portal link in their dashboard. Unpaid approvals get a reminder after 7 days and expire after 30.

**Content editing**
Editors manage everything in /admin with live preview. Saving a change triggers on-demand revalidation, so the public site updates within seconds.

### 5.5 Site map / routes

```
/                          Home
/whats-on                  Events list (filters: keyword, date range, category) + pagination
/whats-on/[slug]           Event detail (+ .ics download, Google Calendar link, directions, share)
/venues                    Venue directory (filters: type, capacity band, accessibility, facilities, area)
/venues/[slug]             Venue detail (+ upcoming events, directions)
/organisations             Organisation directory (filters: type, activity)
/organisations/[slug]      Organisation detail (+ upcoming events)
/news, /news/category/[c], /news/[slug]
/membership                Why join
/membership/apply          Application form
/members                   Member portal: login, dashboard, submit event, my events, profile
/members/reset-password
/about, /contact, /search
/privacy, /cookies, /accessibility, /submission-guidelines, /terms
/admin                     Payload admin (staff only)
/sitemap.xml, /robots.txt, /whats-on/feed.ics (Phase 2-ready)
```

### 5.6 Email

- **Mailboxes** (info@, events@, membership@): Google Workspace / Microsoft 365 (one mailbox + aliases), or a free nonprofit tier if eligible. These are separate from Vercel.
- **Site emails** are sent via Resend from `noreply@<domain>`, with reply-to set to the relevant BAM address. Routing addresses are editable in a Payload global, so BAM can change them without a developer.
- **DNS:** SPF, DKIM (Resend + mailbox provider), DMARC.

### 5.7 Security, GDPR and backups

- HTTPS everywhere (automatic on Vercel); security headers (CSP, HSTS, etc.) in `next.config`.
- Payload auth: hashed passwords, login lockout after failed attempts, secure HTTP-only cookies. Admin 2FA via SSO/2FA plugin or strong-password policy.
- Turnstile + rate limiting (Vercel WAF rules / Upstash rate limit) on all public forms and login.
- Personal data only in Postgres (EU region). Admins can export/delete a member's data (a "GDPR delete" action). A scheduled Vercel Cron job enforces retention periods.
- **Backups:** Neon point-in-time restore + a nightly `pg_dump` via GitHub Action to separate storage; Blob media synced weekly to a second bucket. Restore-tested before launch.
- Dependabot/Renovate for dependency updates; monthly patch cycle under the care plan.

### 5.8 Membership tiers and payments

**Agreed tiers (September 2026)**

| Tier | Price | Events | Featuring | Organisation | Directory |
|---|---|---|---|---|---|
| Basic | Free | 2 per membership year | – | – | – |
| Plus | £20/yr | Unlimited | Can request | ✓ | ✓ |
| Plus Concession | £10/yr | Unlimited | Can request | ✓ | ✓ |
| Plus Organisation | £50/yr | Unlimited | Can request | ✓ (up to 3 logins) | ✓ |

- Concession is an honour system: applicants tick a box; no proof is stored.
- Featuring: paid members tick "Feature this event"; an editor decides what goes on the homepage.
- Upgrades mid-year are charged pro rata by Stripe; downgrades take effect at renewal.
- Basic members who reach their limit see an "Upgrade to Plus" prompt instead of a plain block.
- BAM can add custom tiers and add, reword or remove benefits in the admin. A benefit that changes site behaviour still needs a developer.

- **Tiers are data, not code.** Editors can rename tiers, change prices and toggle what each tier unlocks (submit events, manage an organisation profile, public listing, submission limits) in `/admin → Membership tiers`. That lets BAM decide the paid benefits later without a developer.
- **Stripe is the source of truth for billing.** Our database mirrors status via webhooks (`checkout.session.completed`, `customer.subscription.updated/deleted`, `invoice.payment_failed`). Webhooks are signature-verified and idempotent.
- **No card data is handled by the site** (Stripe Checkout + Customer Portal are hosted by Stripe), which keeps PCI scope minimal.
- **Admin view:** member list filterable by tier and status; the Stripe dashboard for refunds and invoices.
- **Changing a price** creates a new Stripe Price. Existing subscribers stay on their old price unless BAM chooses to migrate them.
- **Stripe fees** (roughly 1.5% + 20p for UK cards; check current rates) come out of each payment. If BAM is a registered charity, it can apply for Stripe's discounted charity rate.

---

## 6. Repository structure (proposed)

```
bam-website/
├─ src/
│  ├─ app/
│  │  ├─ (frontend)/            public routes (home, whats-on, venues, …)
│  │  ├─ (frontend)/members/    member portal
│  │  ├─ (payload)/admin/       Payload admin
│  │  └─ api/                   Payload REST/GraphQL + custom endpoints (ics, turnstile)
│  ├─ collections/              Events.ts, Venues.ts, Organisations.ts, Members.ts, …
│  ├─ globals/                  Header.ts, Footer.ts, SiteSettings.ts
│  ├─ access/                   isAdmin, isEditor, isMemberSelf, …
│  ├─ hooks/                    notifications, revalidation, approval → account creation
│  ├─ components/               accessible UI components, blocks
│  ├─ emails/                   React Email templates
│  ├─ lib/                      rrule helpers, search, filters, schema.org builders
│  └─ payload.config.ts
├─ tests/  (vitest, playwright, axe)
├─ .github/workflows/  (CI, backups)
└─ docs/   (admin guide, runbook)
```

---

## 7. Execution plan

### Phase 0: Discovery and sign-off (week 1–2)
- [ ] Kick-off with Simon: this plan, the platform change and the section 4 questions
- [ ] Answers on membership (paid?), naming, domain and email
- [ ] Review the venue survey; agree all taxonomies
- [ ] Agree budget, timeline, care plan and acceptance checklist
- [x] BAM GitHub and Vercel accounts exist (add SOWD as member/collaborator)
- [ ] Create BAM-owned Neon (via Vercel Marketplace), Resend, Brevo, Turnstile and **Stripe** accounts (BAM as owner, SOWD as member)

### Phase 1: Foundations (week 2–3)
- [ ] Scaffold Next.js + Payload 3 (Postgres adapter, Vercel Blob storage, Resend adapter)
- [ ] Environments: production, preview (per-branch staging), local
- [ ] Collections, globals, taxonomies and access control; seed script with sample data
- [ ] Roles: Admin / Editor / Member, with access-control unit tests
- [ ] CI: typecheck, lint, tests, axe on key pages
- [ ] Domain + DNS + email authentication records

### Phase 2: Design (week 3–5, overlaps with Phase 1)
- [ ] Moodboard: seaside, arts and music, community. *Not council, not corporate*
- [ ] Design tokens (AA-contrast colours, type scale, spacing) → Tailwind config
- [ ] Mobile-first mockups: Home, What's On, Event, Venue directory, Venue, Membership, Member portal
- [ ] Sign-off (maximum 2 revision rounds)

### Phase 3: Public site build (week 5–8)
- [ ] Layout: header/nav (accessible mobile menu), footer, skip links
- [ ] Home: hero + What's On search, quick links, featured/upcoming events, latest news, join CTA, submit-event CTA, newsletter sign-up
- [ ] What's On: list with URL-based filters (keyword, date range, category), pagination, recurring occurrences expanded
- [ ] Event page: poster, details, venue/organisation cards, booking CTA, .ics + Google Calendar, directions link, share links, Event JSON-LD
- [ ] Venue directory + detail; organisation directory + detail
- [ ] News archive, categories, detail
- [ ] Pages collection with blocks (About, Membership info, legal pages)
- [ ] Site-wide search page
- [ ] Newsletter sign-up (Brevo, double opt-in)
- [ ] SEO: metadata, OG images, sitemap, robots

### Phase 4: Workflows and member portal (week 7–10)
- [ ] Membership application form (Form Builder) + review workflow + account-creation hook
- [ ] Membership tiers collection + per-tier permission checks
- [ ] Stripe: products/prices, Checkout (subscription), webhooks, Customer Portal link, payment reminder/expiry cron, lapsed-member handling (tested with Stripe test mode + Stripe CLI)
- [ ] Member auth: login, set/reset password, session handling
- [ ] Member dashboard: my details, my organisations, my events + status
- [ ] Event submission form (multi-step, venue picker + "new venue", poster upload with limits, rights checkbox, text description required)
- [ ] All transactional emails (React Email): submission received, approved, rejected, membership acknowledgement, more info requested, account approved/set password, contact form
- [ ] Admin dashboard customisation: pending counts, quick actions, filtered list views ("Pending events", "New applications")
- [ ] Turnstile + rate limiting on all forms
- [ ] GDPR tools: member data export/delete, retention cron

### Phase 5: Content population (week 9–11)
- [ ] BAM copy loaded; venues imported from the survey (CSV import script)
- [ ] Seed organisations and 10–20 real upcoming events
- [ ] 3–5 launch news posts; alt text on everything

### Phase 6: QA and testing (week 11–12)
- [ ] Playwright end-to-end: submit → approve/reject; apply → approve/more info/reject; password reset; role restrictions (member blocked from /admin)
- [ ] Accessibility: axe CI clean, keyboard-only walkthrough, NVDA/VoiceOver spot checks, contrast, form errors, reduced motion. Document any WCAG gaps (s19)
- [ ] Cross-device: iOS Safari, Android Chrome, desktop browsers
- [ ] Performance: Lighthouse mobile target of 90+ on key templates
- [ ] Email deliverability (mail-tester score, spam folders)
- [ ] Event schema validated in Google Rich Results Test
- [ ] Backup restore drill
- [ ] Security headers check; dependency audit

### Phase 7: Training, handover and launch (week 12–13)
- [ ] Recorded 1:1 training with Simon covering the s22 topics
- [ ] Admin guide (in /docs + PDF) and short task videos
- [ ] Hand over ownership: GitHub org, Vercel team, Neon, Resend, Brevo and domain all in BAM's name; credentials via password manager
- [ ] Go live: DNS cutover, Search Console + Bing, sitemap submission
- [ ] 30-day snagging period

### Phase 8: Post-launch
- [ ] Monthly care plan: dependency/security updates, backup checks, uptime monitoring, small content fixes
- [ ] 3-month analytics review, then scope Phase 2

**Indicative timeline: about 13–14 weeks** (including paid membership) from sign-off, depending on BAM's content and decisions arriving on time.

---

## 8. Hosting and running costs: info sheet for the steering group (s21)

*Indicative figures, to be confirmed against current supplier pricing before quoting.*

| Item | Recommendation | Indicative cost |
|---|---|---|
| Domain | .org.uk / .co.uk, registered in BAM's name | £10–£20 / yr |
| Hosting: Vercel | **Pro plan** (the free Hobby plan is for personal, non-commercial use only, so it's not suitable for an organisation's site) | ~US$20 per team seat / month (usually 1 seat) |
| Database: Neon Postgres | Free tier likely sufficient at launch; paid tier for longer point-in-time restore | £0 → ~£15–£20 / month |
| Media: Vercel Blob | Usage-based; posters and images are small | Likely a few £ / month or less |
| Transactional email: Resend | Free tier (about 3,000 emails/month) covers Phase 1 volumes | £0 |
| Mailboxes | Google Workspace / M365, 1 user + aliases (free if eligible for nonprofit) | £0–£75 / user / yr |
| Newsletter: Brevo | Free tier (up to 300 emails/day) | £0 to start |
| Analytics: Umami / Plausible | Umami cloud free tier, or Plausible about £9/month | £0–£110 / yr |
| Spam protection: Cloudflare Turnstile | Free | £0 |
| Error monitoring: Sentry | Free tier | £0 |
| SSL | Included with Vercel | £0 |
| Payments: Stripe | No monthly fee; per-transaction fees only (roughly 1.5% + 20p on UK cards; check current rates, and charity discount if eligible) | Per payment |
| Plugin/theme licences | **None.** All open source | £0 |
| Maps | Phase 1 directions link only | £0 |
| **Care / maintenance plan** | Required for a custom build: updates, monitoring, backups, small changes | per SOWD care plan |

**Summary for the steering group:** third-party running costs are roughly **£300–£600 a year** at launch, plus the care plan. All accounts are held in BAM's name so BAM owns its platform.

---

## 9. Acceptance checklist (Phase 1 "done")

- [ ] All routes in the site map live, responsive and accessible
- [ ] The public can browse, search and filter events by keyword, date and category; past events hidden automatically
- [ ] Members can log in, submit events with a poster, and see their submission status
- [ ] Nothing member-submitted goes live without editor approval; all notification emails deliver
- [ ] Membership applications can be edited and approved (creating an account), queried or rejected
- [ ] Paid-tier approvals receive a Stripe payment link; payment activates the account; renewals, failed payments and cancellations update member status automatically
- [ ] Editors can change tier names, prices and permissions without a developer
- [ ] BAM can edit membership/contact form fields without a developer
- [ ] Venue and organisation directories are filterable and linked to events
- [ ] News with categories, date ordering and share links
- [ ] Site-wide search across events, venues, organisations and news
- [ ] Newsletter sign-up connected to Brevo
- [ ] Editors can perform every s15 task; members can't reach /admin
- [ ] Privacy, cookie, accessibility and submission-guideline pages published
- [ ] WCAG 2.2 AA checks done and any gaps documented
- [ ] Analytics dashboard shared with BAM
- [ ] Backups running and restore-tested; HTTPS, security headers and spam protection active
- [ ] Training delivered, docs handed over, all accounts owned by BAM

---

## 10. Phase 2 readiness

- **Interactive cultural map:** venues already store lat/lng. Add Leaflet + OpenStreetMap (no API cost).
- **Artist directory / richer member profiles:** extend the `members` collection with a public profile + toggle.
- **Automated newsletter from events:** a Brevo campaign built from an upcoming-events API endpoint, or an RSS feed.
- **Partner event feeds / API:** Payload's REST/GraphQL API + a public `.ics` feed are already in place.
- **Ticketing:** Stripe Checkout or a Ticket Tailor / Eventbrite integration.
- **Volunteer opportunities, funding directory, noticeboard:** new collections following the same moderation pattern.
- **Venue booking enquiries:** a Form Builder form on each venue, routed to the venue contact.
