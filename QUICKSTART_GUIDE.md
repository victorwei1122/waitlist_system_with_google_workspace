# Co-Admin Quickstart Guide

Follow these steps once to set up the **Automated Multi-Admin Event Signup & Waitlist System** in Google Drive. After setup, co-admins only need to edit 4 cells in Google Sheets (even from the mobile app).

---

## Recommended Setup: 3 Standalone Instances (Wed / Sat / Sun)

Because you run 3 weekly events (**Wednesday**, **Saturday**, **Sunday**), set up **3 identical standalone Form + Sheet pairs** inside the same shared Google Drive folder (e.g., `Wednesday Event`, `Saturday Event`, `Sunday Event`).

**Why 3 standalone copies?**
- **Isolation:** If an admin edits or tests one event, the other two days are completely unaffected.
- **Zero-touch weekly automation:** Each instance targets its own weekday (`Settings!B6`), cleans up automatically at the end of that day (`Settings!B8`, default `23` = 11:00 PM – midnight), and **auto-updates `Date & Time` and the Google Form title/description to next week's date**.

> **Tip:** Follow the dedicated step-by-step checklist for each standalone set:
> - **[Wednesday Setup Guide](file:///Users/zihanwei/Desktop/projects/waitlist_system_with_google/guides/WEDNESDAY_SETUP.md)** (`01 - Wednesday Event`)
> - **[Saturday Setup Guide](file:///Users/zihanwei/Desktop/projects/waitlist_system_with_google/guides/SATURDAY_SETUP.md)** (`02 - Saturday Event`)
> - **[Sunday Setup Guide](file:///Users/zihanwei/Desktop/projects/waitlist_system_with_google/guides/SUNDAY_SETUP.md)** (`03 - Sunday Event`)

---

## Step 1: Create a Shared Google Drive Folder

1. Open **Google Drive** (`drive.google.com`) and create a new folder (e.g., `Event Signup & Waitlist`).
2. Right-click the folder → **Share** → add all co-admins with **Editor** access.
   > **Important:** Keep both the Google Form and Google Sheet inside this shared folder so every co-admin has Editor access. Never share the raw Google Sheet with regular participants (it contains unmasked phone numbers in `Form Responses 1` and `Attendance Archive`).

---

## Step 2: Create & Configure the Google Form (Single Permanent Link)

Inside the shared folder, click **+ New → Google Forms → Blank form**.

### A. Configure Settings (No Login Required)
Open the **Settings** tab at the top of the Form and set every option exactly as shown:

1. **Responses:**
   - **Collect email addresses:** `Do not collect` *(never set to Verified)*
   - **Allow response editing:** **OFF**
   - **Limit to 1 response:** **OFF** *(participants must be able to submit again to cancel)*
   - **Restrict to users in [your organization]:** **OFF**
2. **Presentation:**
   - **Disable auto-save for all respondents:** **ON** *(prevents Google sign-in prompts)*
3. **Publish / Responder Access:**
   - Click **Publish** (or **Share**) and set **Responders** to **Anyone with the link**.

### B. Add Strictly 3 Questions (No File Uploads)
> **Warning:** Do **not** add any File Upload question—Google Forms forces a Google login if any File Upload question exists.

1. **Question 1:**
   - Title: `Name / Nickname`
   - Type: **Short answer**
   - **Required:** ON
2. **Question 2:**
   - Title: `Phone Number`
   - Type: **Short answer**
   - **Required:** ON
   - Click the `⋮` menu (bottom-right of the question) → **Response validation**:
     - Rule: **Regular expression** → **Matches**
     - Pattern: `^[0-9+\-\s().]{10,20}$`
     - Custom error text: `Please enter a valid 10-digit phone number (e.g., 416-555-1234).`
3. **Question 3:**
   - Title: `Action`
   - Type: **Multiple choice**
   - Options (exact spelling):
     - `Sign Up`
     - `Cancel`
   - **Required:** ON

---

## Step 3: Link the Form to a Master Google Sheet

1. In the Google Form, click the **Responses** tab → **Link to Sheets**.
2. Choose **Create a new spreadsheet** (e.g., `Event Signup Master`) inside the same shared folder.
3. The spreadsheet opens automatically with a `Form Responses 1` tab.

---

## Step 4: Install `Code.gs` and `appsscript.json`

1. In the Google Sheet, click **Extensions → Apps Script**.
2. In the left sidebar, click **Project Settings** (gear icon):
   - Check **Show "appsscript.json" manifest file in editor**.
   - Verify **Time zone** matches your local time zone (so the Sunday `12:00 PM – 1:00 PM` reset runs in your local time).
3. Go back to **Editor** (`</>`):
   - Open `appsscript.json`, replace its entire contents with [appsscript.json](file:///Users/zihanwei/Desktop/projects/waitlist_system_with_google/appsscript.json), and save (`Cmd+S` / `Ctrl+S`).
   - Open `Code.gs`, replace its entire contents with [Code.gs](file:///Users/zihanwei/Desktop/projects/waitlist_system_with_google/Code.gs), and save.

---

## Step 5: One-Time Authorization & Trigger Setup

1. Reload the Google Sheet tab in your browser.
2. Wait ~5 seconds for the custom **`Signup Admin`** menu to appear at the top right of the menu bar.
3. Click **Signup Admin → Install / Verify All Triggers**.
4. Google will show an **Authorization required** prompt:
   - Click **OK** → choose your Google account.
   - If you see *"Google hasn’t verified this app"*, click **Advanced → Go to [Project Name] (unsafe) → Allow**.
5. If the authorization flow interrupted the first run, click **Signup Admin → Install / Verify All Triggers** one more time.
6. You will see a confirmation popup:
   - `Settings`, `Live Roster`, and `Attendance Archive` tabs are created and formatted automatically.
   - `Settings!B9` (`Form URL`) is auto-filled with your permanent responder link.
   - All 3 installable triggers (`handleFormSubmit`, `handleSettingsEdit`, `runWeeklyArchiveAndReset`) are active for the configured `Event Day` (`B6`) and `Cleanup Hour` (`B8`).

---

## Step 6: Daily & Mobile Operation for Co-Admins

### Initial Per-Day Configuration (One-Time per Workbook)
In each of your 3 workbooks (`Wednesday`, `Saturday`, `Sunday`), open **`Settings`** and set the yellow cells `B2:B8`:
- `B2`: **Event Name** (e.g., `Wednesday Evening Soccer`)
- `B3`: **Date & Time** (auto-computed as soon as you set `B6` and `B7`!)
- `B4`: **Location** (e.g., `Oakville Field #2`)
- `B5`: **Max Capacity** (e.g., `14`)
- `B6`: **Event Day** (`Wednesday`, `Saturday`, or `Sunday`)
- `B7`: **Event Start Time** (e.g., `07:30 PM` or `08:30 AM`)
- `B8`: **Cleanup Hour (0-23)** (`23` = 11:00 PM – midnight end-of-day cleanup)

Whenever any cell in `B2:B8` is edited (even from the Google Sheets mobile app), Apps Script automatically updates the Google Form title/description, realigns the weekly cleanup trigger if `B6`/`B8` changed, recalculates `Live Roster`, and refreshes the chat announcement.

### Posting the Live Roster to WhatsApp / WeChat
1. Open the **`Live Roster`** tab.
2. Tap cell **`E2`** (the **Copy-Paste Block** at the top right) and tap **Copy**.
3. Paste directly into WhatsApp or WeChat. Phone numbers are masked (`Name (***-XXXX)`).

### Participant Sign-Up & Cancellation (Secure Unique Identifier)
- **To Sign Up:** Open the permanent Form link, enter Name, Phone Number, choose `Sign Up`, and submit.
- **To Cancel:** Open the same Form link, enter the **same** Phone Number, choose `Cancel`, and submit. `#1 Waitlist` promotes to `Confirmed` automatically.
- **Why full phone + masked last 4 digits?** The public roster and WhatsApp message show `Name (***-1234)` so players can distinguish duplicate names while keeping full numbers private. Because `Code.gs` matches on the full 10-digit phone number (or last 4 digits if a simplified form is used), someone reading `Alex (***-1234)` in the group chat cannot cancel Alex's spot without knowing the full number.
- **Updating a Name:** Submitting `Sign Up` again with the same phone number updates the display name without losing the original FIFO queue position.

### Automated End-of-Day Cleanup & Next-Week Date Roll-Forward
- **Automatic End-of-Day Reset:** At the configured `Event Day` (`B6`) and `Cleanup Hour` (`B8`, e.g., `23` = 11:00 PM – midnight), Apps Script automatically:
  1. Archives all `Confirmed` players (with full 10-digit phone numbers) to `Attendance Archive`.
  2. Advances `Round Start Timestamp` (`Settings!B10`).
  3. **Advances `Settings!B3` (`Date & Time`) to next week's date** (e.g., `2026-12-02 07:30 PM` → `2026-12-09 07:30 PM`) and **updates the Google Form title & description** for the upcoming week.
  4. Clears `Live Roster` and sets the banner to `"Round closed & archived. Ready for next event."`
- **Manual Controls (`Signup Admin` menu on desktop):**
  - `Force Sync Form Title & Roster`: Re-pushes `Settings` to the Form and refreshes `Live Roster`.
  - `Archive & Reset Round Now`: Immediately archives the current Confirmed list, advances `Date & Time` to the next occurrence of `Event Day`, and starts a fresh round.
  - `Install / Verify All Triggers`: Repairs/reinstalls triggers without creating duplicates.

---

## Step 7: Optional NotebookLM Sync

To use **NotebookLM** for attendance insights or drafting weekly announcements:
1. Open your shared NotebookLM workspace → **Add source → Google Drive**.
2. Select your master spreadsheet (or export/sync the **`Live Roster`** and **`Attendance Archive`** views depending on whether you want masked public summaries or full attendance analytics).
3. Click **Sync** in NotebookLM whenever you want refreshed attendance stats.
