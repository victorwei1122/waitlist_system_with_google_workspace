# Sunday Event — Standalone Admin Setup Guide

Follow this checklist to create **Set 3 (Sunday)**. It is 100% standalone—completely independent of Wednesday and Saturday.

---

## Step 1: Create the Sunday Subfolder
Inside your shared **`Event Signup & Waitlist`** Google Drive folder, create a subfolder named **`03 - Sunday Event`**.

---

## Step 2: Create the Sunday Google Form
Inside **`03 - Sunday Event`**, click **+ New → Google Forms → Blank form**.
Name the file: **`Sunday Event Signup Form`**

### A. Form Settings (No Google Login Required)
Open the **Settings** tab at the top of the Form:
- **Responses → Collect email addresses:** `Do not collect`
- **Responses → Allow response editing:** **OFF**
- **Responses → Limit to 1 response:** **OFF**
- **Responses → Restrict to users in [organization]:** **OFF**
- **Presentation → Disable auto-save for all respondents:** **ON**
- **Publish / Share → Responders:** **Anyone with the link**

### B. Add Strictly 3 Questions
1. **`Name / Nickname`** — Short answer, **Required**
2. **`Phone Number`** — Short answer, **Required**
   - Click `⋮` → **Response validation** → **Regular expression** → **Matches**
   - Pattern: `^[0-9+\-\s().]{10,20}$`
   - Error text: `Please enter a valid 10-digit phone number (e.g., 416-555-1234).`
3. **`Action`** — Multiple choice, **Required**
   - Option 1: `Sign Up`
   - Option 2: `Cancel`

---

## Step 3: Link to the Sunday Master Google Sheet
1. In **`Sunday Event Signup Form`**, click **Responses → Link to Sheets**.
2. Choose **Create a new spreadsheet** named **`Sunday Event Master`** inside **`03 - Sunday Event`**.

---

## Step 4: Install Script & Manifest
1. In **`Sunday Event Master`**, click **Extensions → Apps Script**.
2. Click **Project Settings** (gear icon):
   - Check **Show "appsscript.json" manifest file in editor**.
   - Set **Time zone** to your local time zone (e.g., `(GMT-05:00) Eastern Time - Toronto`).
3. Go back to **Editor** (`</>`):
   - Replace `appsscript.json` with [appsscript.json](file:///Users/zihanwei/Desktop/projects/waitlist_system_with_google/appsscript.json) and save.
   - Replace `Code.gs` with [Code.gs](file:///Users/zihanwei/Desktop/projects/waitlist_system_with_google/Code.gs) and save.

---

## Step 5: Initialize Tabs, Triggers & Sunday Settings
1. Reload **`Sunday Event Master`** in your browser.
2. Click **Signup Admin → Install / Verify All Triggers**.
3. Complete the one-time Google authorization prompt (*Advanced → Go to ... → Allow*), then click **Signup Admin → Install / Verify All Triggers** again if interrupted.
4. Open the **`Settings`** tab and enter these exact values in **`B2:B8`**:
   - `B2` (**Event Name**): `Sunday Morning Soccer` *(or your event name)*
   - `B3` (**Date & Time**): *(Auto-fills when you set `B6` & `B7`)*
   - `B4` (**Location**): `Oakville Field #2` *(your venue)*
   - `B5` (**Max Capacity**): `14` *(your spot limit)*
   - `B6` (**Event Day**): **`Sunday`**
   - `B7` (**Event Start Time**): `08:30 AM` *(your Sunday start time)*
   - `B8` (**Cleanup Hour (0-23)**): `23` *(11:00 PM – midnight end-of-day archive & reset; or `12` for noon)*
5. Click **Signup Admin → Force Sync Form Title & Roster** once to confirm the Form title updates to `Sunday Morning Soccer | <Upcoming Sunday Date & Time>`.

---

## Step 6: What Happens Automatically Every Week
- **During the week:** Participants submit the permanent **`Sunday Event Signup Form`** link to `Sign Up` or `Cancel`. `Live Roster` updates in real time and `Live Roster!E2` generates the WhatsApp/WeChat copy-paste message (`Name (***-XXXX)`).
- **Sunday night (at your configured `Cleanup Hour`):**
  1. Confirmed players (with full 10-digit phones) are appended to **`Attendance Archive`**.
  2. Session stats (`Event Date`, `Sunday`, `Confirmed Count`, `Waitlist Count`, `Max Capacity`, `Fill Rate`) are appended to **`Session Summary`**.
  3. `Round Start Timestamp` (`Settings!B10`) advances to isolate next week's responses.
  4. `Settings!B3` (`Date & Time`) automatically advances **+7 days** to next Sunday, and the Google Form title & description update automatically for next week.
  5. `Live Roster` clears and displays `"Round closed & archived. Ready for next event."`
