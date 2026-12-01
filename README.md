# Automated Multi-Admin Event Signup & Waitlist System

A zero-cost, serverless recurring event signup and waitlist management system powered by **Google Forms**, **Google Sheets**, and **Google Apps Script**.

## Deliverables

1. **[Code.gs](file:///Users/zihanwei/Desktop/projects/waitlist_system_with_google/Code.gs)** — Complete Google Apps Script (V8) backend (deploy identical copies for **Wednesday**, **Saturday**, and **Sunday**):
   - Script-locked (`LockService.getScriptLock()`) state mutations to prevent race conditions during concurrent mobile submissions.
   - Normalized phone ID (`rawPhone.replace(/\D/g, '').slice(-10)`) for deduplication, cancellation matching, and waitlist promotion, with public privacy masking (`Name (***-XXXX)`) on `Live Roster` and `Live Roster!E2` (keeping full 10-digit numbers only in `Form Responses 1` and `Attendance Archive`).
   - Round isolation via `Round Start Timestamp` (`Settings!B10` + `PropertiesService`).
   - Installable triggers: `handleFormSubmit` (`onFormSubmit`), `handleSettingsEdit` (`onEdit` restricted strictly to `Settings`), and `runWeeklyArchiveAndReset` (runs on the configured `Event Day` & `Cleanup Hour`, archives Confirmed players, clears `Live Roster`, and **auto-advances `Settings!B3` `Date & Time` + Form title/description to next week's date**).
   - One-click `setupTriggers()` initializer and `Signup Admin` custom Sheets menu (`onOpen`).
2. **[appsscript.json](file:///Users/zihanwei/Desktop/projects/waitlist_system_with_google/appsscript.json)** — Apps Script manifest with required OAuth scopes (`spreadsheets`, `forms`, `script.scriptapp`).
3. **[SHEET_LAYOUT.md](file:///Users/zihanwei/Desktop/projects/waitlist_system_with_google/SHEET_LAYOUT.md)** — Exact cell coordinates, formulas, formatting, and sample layout for `Settings`, `Live Roster`, `Form Responses 1`, `Attendance Archive`, and `Session Summary`.
4. **[QUICKSTART_GUIDE.md](file:///Users/zihanwei/Desktop/projects/waitlist_system_with_google/QUICKSTART_GUIDE.md)** & Standalone Day Guides:
   - [Wednesday Setup Guide](file:///Users/zihanwei/Desktop/projects/waitlist_system_with_google/guides/WEDNESDAY_SETUP.md)
   - [Saturday Setup Guide](file:///Users/zihanwei/Desktop/projects/waitlist_system_with_google/guides/SATURDAY_SETUP.md)
   - [Sunday Setup Guide](file:///Users/zihanwei/Desktop/projects/waitlist_system_with_google/guides/SUNDAY_SETUP.md)

## Local Unit Tests

Unit tests in [tests/code.test.js](file:///Users/zihanwei/Desktop/projects/waitlist_system_with_google/tests/code.test.js) verify normalization, masking, FIFO queue replay, waitlist promotion/demotion, round isolation, Sunday archive/reset, and trigger installation against mocked Apps Script services:

```bash
node --test tests/code.test.js
```
