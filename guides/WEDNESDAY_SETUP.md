# Wednesday Event — Standalone Admin Setup Guide

Follow this checklist to create **Set 1 (Wednesday)**. It is 100% standalone—if anything happens to Saturday or Sunday, Wednesday keeps running normally.

---

## Step 1: Create the Shared Drive Folder (Once for All 3 Sets)
1. In **Google Drive**, create a folder named `Event Signup & Waitlist`.
2. Right-click → **Share** → add all co-admins as **Editor**.
3. Inside it, create a subfolder named **`01 - Wednesday Event`** (optional, keeps the 3 sets tidy).

---

## Step 2: Create the Wednesday Google Form
Inside **`01 - Wednesday Event`**, click **+ New → Google Forms → Blank form**.
Name the file: **`Wednesday Event Signup Form`**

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

## Step 3: Link to the Wednesday Master Google Sheet
1. In **`Wednesday Event Signup Form`**, click **Responses → Link to Sheets**.
2. Choose **Create a new spreadsheet** named **`Wednesday Event Master`** inside **`01 - Wednesday Event`**.

---

## Step 4: Install Script & Manifest
1. In **`Wednesday Event Master`**, click **Extensions → Apps Script**.
2. Click **Project Settings** (gear icon):
   - Check **Show "appsscript.json" manifest file in editor**.
   - Set **Time zone** to your local time zone (e.g., `(GMT-05:00) Eastern Time - Toronto`).
3. Go back to **Editor** (`</>`):
   - Replace `appsscript.json` with [appsscript.json](file:///Users/zihanwei/Desktop/projects/waitlist_system_with_google/appsscript.json) and save.
   - Replace `Code.gs` with [Code.gs](file:///Users/zihanwei/Desktop/projects/waitlist_system_with_google/Code.gs) and save.

---

## Step 5: Initialize Tabs, Triggers & Wednesday Settings
1. Reload **`Wednesday Event Master`** in your browser.
2. Click **Signup Admin → Install / Verify All Triggers**.
3. Complete the one-time Google authorization prompt (*Advanced → Go to ... → Allow*), then click **Signup Admin → Install / Verify All Triggers** again if interrupted.
4. Open the **`Settings`** tab and enter these exact values in **`B2:B8`**:
   - `B2` (**Event Name**): `Wednesday Evening Soccer` *(or your event name)*
   - `B3` (**Date & Time**): *(Leave or let `B6`/`B7` auto-fill the upcoming Wednesday!)*
   - `B4` (**Location**): `Oakville Field #2` *(your venue)*
   - `B5` (**Max Capacity**): `14` *(your spot limit)*
   - `B6` (**Event Day**): **`Wednesday`**
   - `B7` (**Event Start Time**): `07:30 PM` *(your Wednesday start time)*
   - `B8` (**Cleanup Hour (0-23)**): `23` *(11:00 PM – midnight end-of-day archive & reset)*
5. Click **Signup Admin → Force Sync Form Title & Roster** once to confirm the Form title updates to `Wednesday Evening Soccer | <Upcoming Wednesday Date & Time>`.

---

## Step 6: What Happens Automatically Every Week
- **During the week:** Participants submit the permanent **`Wednesday Event Signup Form`** link to `Sign Up` or `Cancel`. `Live Roster` updates in real time and `Live Roster!E2` generates the WhatsApp/WeChat copy-paste message (`Name (***-XXXX)`).
- **Wednesday night (11:00 PM – midnight):**
  1. Confirmed players (with full 10-digit phones) are appended to **`Attendance Archive`**.
  2. Session stats (`Event Date`, `Wednesday`, `Confirmed Count`, `Waitlist Count`, `Max Capacity`, `Fill Rate`) are appended to **`Session Summary`**.
  3. `Round Start Timestamp` (`Settings!B10`) advances to isolate next week's responses.
  4. `Settings!B3` (`Date & Time`) automatically advances **+7 days** to next Wednesday, and the Google Form title & description update automatically for next week.
  5. `Live Roster` clears and displays `"Round closed & archived. Ready for next event."`
