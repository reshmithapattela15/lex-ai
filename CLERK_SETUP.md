# Clerk Authentication Setup

LexAI supports **two auth backends** that work side by side:

| Mode | When | How it works |
|------|------|--------------|
| **Clerk** (recommended) | `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` + `CLERK_SECRET_KEY` set | Full Clerk auth: hosted sign-in/up, Google OAuth, magic links, MFA, user management dashboard |
| **Legacy cookie auth** (fallback) | Clerk keys missing | Local email/password with signed cookies — keeps the app runnable out-of-the-box |

The app **never crashes** because of an unconfigured Clerk instance: the `AuthProvider` skips the `ClerkProvider`, the middleware becomes a transparent passthrough, and `getCurrentUser` falls back to the cookie session.

---

## 1. Get your Clerk keys

1. Create a free account at **https://dashboard.clerk.com/**
2. Create an application (or use the linked app `app_3GmLnVv2tCgO7M2ZtNfIlcVKdGg`)
3. Go to **API Keys** and copy:
   - `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` (starts with `pk_`)
   - `CLERK_SECRET_KEY` (starts with `sk_`)

## 2. Add keys to your environment

Copy `.env.example` to `.env` (or add to your existing `.env`):

```bash
cp .env.example .env
```

Then fill in the real values:

```env
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY="pk_test_xxxxxxxxxxxxx"
CLERK_SECRET_KEY="sk_test_xxxxxxxxxxxxx"
```

Restart the dev server (`bun run dev`). Clerk is now active.

## 3. Connect Google OAuth

1. In the Clerk dashboard, go to **User & Authentication → Social Connections**
2. Enable **Google**
3. Follow Clerk's in-dashboard instructions to create a Google OAuth client
   in the Google Cloud Console and paste the **Client ID** + **Client Secret**
   back into Clerk
4. Save — Google sign-in is now available on `/sign-in` and `/sign-up`, and
   the "Continue with Google" button in the in-app auth view

## 4. (Optional) Configure the user-sync webhook

So local DB rows stay in sync when users are created/updated/deleted in
Clerk:

1. Go to **Webhooks** in the Clerk dashboard
2. Add an endpoint: `https://your-domain.com/api/webhooks/clerk`
3. Subscribe to `user.created`, `user.updated`, `user.deleted`
4. Copy the **Signing Secret** (`whsec_...`) into `.env` as `CLERK_WEBHOOK_SECRET`

The webhook verifies Svix signatures and upserts/deletes the matching `User`
row. Even without the webhook, users are synced on-demand the first time they
hit an authenticated API route (see `syncClerkUser` in `src/lib/auth.ts`).

## 5. Set redirect URLs (production)

In the Clerk dashboard under **Paths**, set:

| Setting | Value |
|---------|-------|
| Sign-in URL | `/sign-in` |
| Sign-up URL | `/sign-up` |
| After sign-in | `/` |
| After sign-up | `/` |
| After sign-out | `/` |

These match the defaults in `.env.example`.

---

## How the integration works

### Files added/changed

| File | Purpose |
|------|---------|
| `src/lib/clerk-config.ts` | Reads Clerk env vars, exports `isClerkEnabled` |
| `src/components/auth-provider.tsx` | `ClerkProvider` wrapper with graceful fallback + shadcn theme |
| `src/middleware.ts` | Protects `/dashboard` + authenticated APIs; passthrough when Clerk is off |
| `src/app/sign-in/[[...rest]]/page.tsx` | Clerk `<SignIn />` route |
| `src/app/sign-up/[[...rest]]/page.tsx` | Clerk `<SignUp />` route |
| `src/app/api/webhooks/clerk/route.ts` | Svix-verified user sync webhook |
| `src/lib/auth.ts` | `getCurrentUser` checks Clerk first, then cookie; `syncClerkUser` helper |
| `src/app/api/auth/logout/route.ts` | Clears legacy cookie; Clerk session cleared client-side via `signOut` |
| `src/components/auth/auth-view.tsx` | Google button → Clerk OAuth when enabled |
| `src/components/dashboard/sidebar.tsx` | Logout calls Clerk `signOut` when enabled |
| `prisma/schema.prisma` | Added `clerkId` field to `User` model |
| `src/app/globals.css` | Imports `@clerk/ui/themes/shadcn.css` |
| `.env.example` | Documents all Clerk env vars |

### Auth flow

```
User visits /
  → /api/auth/me checks Clerk session first, then cookie session
  → If Clerk session exists → syncClerkUser() creates/updates local User row
  → Returns SessionUser (same shape as before) → dashboard loads

User clicks "Continue with Google" in auth-view
  → Redirects to /sign-in (Clerk hosted)
  → Google OAuth completes
  → Redirects back to / with active Clerk session
  → /api/auth/me now returns the user → dashboard loads

User clicks Logout in sidebar
  → POST /api/auth/logout (clears legacy cookie)
  → signOut() from @clerk/nextjs (clears Clerk session)
  → Returns to landing
```

### Middleware matcher

Per Clerk + Next.js 16 requirements, `config.matcher` includes:

```ts
"/((?!_next|...static files...).*)",
"/(api|trpc)(.*)",
"/__clerk/:path*",   // Clerk auto-proxy path
```

### Production checklist

- [ ] `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY` use `pk_live_` / `sk_live_` keys
- [ ] Google OAuth configured with production redirect URIs
- [ ] Webhook endpoint set to production URL with `CLERK_WEBHOOK_SECRET`
- [ ] Redirect paths configured in Clerk dashboard
- [ ] `CLERK_SECRET_KEY` never exposed in client code (only server-side)
