# MGSA Pickup Soccer — UX & Product Preferences (`UX_AND_PRODUCT_PREFERENCES.md`)

Captured directly from organizer feedback and product decisions (V1.6.7 -> V1.6.8). All agents modifying `Index.html` or `Admin.html` must preserve these preferences.

---

## 1. Mobile-First Priority (~90% Phone Browsers)
- **Primary targets:** iOS Safari and Android Chrome.
- **Rules:**
  - Use `16px+` font sizes on inputs/selects to prevent iOS Safari auto-zoom on focus.
  - Keep touch targets `>= 44px` tall with generous tap spacing.
  - Prevent horizontal scrolling on narrow viewports (`360px`–`430px`) and respect safe-area insets.
  - Keep primary actions (`Sign Up`, `Cancel Spot`, `Claim Open Spot`) immediately reachable above or near the fold.

## 2. Visual Theme & Brand Feel
- **Pro Sports Matchday Aesthetic:** Styled after modern professional football websites (FIFA / UEFA Champions League / Premier League / MLS) — crisp contrast, structured matchday cards, clear status pills (`OPEN`, `WAITLIST`, `CLOSED`, `FROZEN`), and clean typography.
- **Environment Safety Banner:** Non-prod environments (`DEV`, `QA`, `UAT`) display a distinct colored environment badge so organizers/testers never confuse test links with `PROD`.

## 3. Player Page (`src/app/Index.html`) — Zero Clutter
- **No Pending Other-Games Banner:** Do **NOT** render `Other Games: Saturday Morning Pickup · PENDING / Sunday Morning Pickup · PENDING` or similar pending-session lists on the player page. Players should only see the active/current matchday view.
- **No Admin Controls (`AT-45`):** Never expose Admin tabs, manual team editors, or schedule editors in `Index.html`.
- **Open Community Flow:** Players and parents can look up and register/cancel by email (including registering a child or friend) with clear feedback and zero Google Sign-In friction.

## 4. Admin Console (`src/app/Admin.html`) — Categorized Tabs, Minimal Scrolling
- **Multi-Tab Layout:** Organize admin tools into logical, low-scroll tabs rather than one long stacked page (e.g., Roster & Teams, Manual Team Adjustment / Vacancy & Late Cancel, Match Settings / `Schedule_Rules`, Audit Log & PIN Security).
- **Mobile-Friendly Admin:** Organizers frequently manage drops, late cancellations, and manual tweaks pitch-side on their phones—tabs and controls must work cleanly on mobile Safari and Chrome.

## 5. Performance & Zero Functional Regressions
- **Low Latency:** Use short-TTL `CacheService` caching for read-heavy paths (`getPublicState`, profile lookups) with immediate invalidation on mutations and cache-miss bypass on `PROFILE_NOT_FOUND` (so newly submitted Google Form profiles work right away).
- **Strict Functional Preservation:** Any UI, theme, layout, or performance upgrade must preserve 100% of TDD V1.6.8 behavior (`AT-01`–`AT-56`) and pass `npm test` with `0` regressions.
