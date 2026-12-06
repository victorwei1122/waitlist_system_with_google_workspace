# Co-Admin Quickstart & Web App Deployment Guide

## 1. Install `Code.gs`, `Index.html`, and `appsscript.json`

1. Open **[`MGSA Pickup Master`](https://docs.google.com/spreadsheets/d/1sNBise4J98JUH1OcvALYvk5XxravFw7v6yjWEyiFVrA/edit)** → **Extensions → Apps Script**.
2. Paste the three workspace files into the Apps Script project and save (`Cmd+S`):
   - `appsscript.json` ← [appsscript.json](file:///Users/zihanwei/Desktop/projects/waitlist_system_with_google_workspace/appsscript.json)
   - `Code.gs` ← [Code.gs](file:///Users/zihanwei/Desktop/projects/waitlist_system_with_google_workspace/Code.gs)
   - `Index.html` ← [Index.html](file:///Users/zihanwei/Desktop/projects/waitlist_system_with_google_workspace/Index.html)
3. Reload `MGSA Pickup Master` in your browser and click **Signup Admin → Initialize / Verify All Tabs & Triggers**.
   - This creates `App_Config`, `Schedule_Rules` (pre-loaded with `WED_PM` 5:30 PM, `SAT_AM` 7:30 AM, `SUN_AM` 7:30 AM), `Registrations`, `Team_Results`, and `Session_Summary`, and installs the 10-minute automatic cycle trigger.

---

## 2. Publish the Mobile Web App URL (One Time)

1. In the **Apps Script Editor**, click **Deploy → New deployment** (top right).
2. Click the gear icon next to *Select type* → choose **Web app**:
   - **Description:** `MGSA Pickup Web App v1`
   - **Execute as:** `Me`
   - **Who has access:** `Anyone` *(allows mobile WhatsApp/WeChat users to open without Google login)*
3. Click **Deploy** and copy the **`Web app URL`**:
   - **Live Web App:** `https://script.google.com/macros/s/AKfycbxgZiynpyEY22A-tLphwht3vvy1Bc7qwwNczoSNTFtR6XNK-gJL5wHVr9L_z0oYCmw/exec`
4. Share that single link in WhatsApp/WeChat or visit **[`MGSA Pickup Hub`](https://sites.google.com/view/mgsa-pickup-hub)**!
   - Direct deep links per day:
     - Wednesday: `https://script.google.com/macros/s/AKfycbxgZiynpyEY22A-tLphwht3vvy1Bc7qwwNczoSNTFtR6XNK-gJL5wHVr9L_z0oYCmw/exec?session=WED_PM`
     - Saturday: `https://script.google.com/macros/s/AKfycbxgZiynpyEY22A-tLphwht3vvy1Bc7qwwNczoSNTFtR6XNK-gJL5wHVr9L_z0oYCmw/exec?session=SAT_AM`
     - Sunday: `https://script.google.com/macros/s/AKfycbxgZiynpyEY22A-tLphwht3vvy1Bc7qwwNczoSNTFtR6XNK-gJL5wHVr9L_z0oYCmw/exec?session=SUN_AM`

---

## 3. Routine Co-Admin Configuration (`Schedule_Rules`)

All schedule rules live in **`Schedule_Rules`** inside `MGSA Pickup Master` — no code changes or trigger reinstalls needed when editing times or locations:

- **Change Venue:** Edit `Location` (`Column D`) for `WED_PM`, `SAT_AM`, or `SUN_AM`.
- **Adjust Deadlines / Kickoff:**
  - `Event_Rule` (`Col H`): Kickoff time (`Wed 17:30`, `Sat 07:30`, `Sun 07:30`).
  - `Close_Rule` (`Col G`): Sign-up deadline (`Wed 16:30`, `Sat 06:30`, `Sun 06:30`). After `Close_Rule`, sign-ups lock while keeping final teams visible on screen during the match!
  - `Clear_Rule` (`Col E`) & `Open_Rule` (`Col F`): Post-match reset (`Wed 19:30`, `Sat 09:30`, `Sun 09:30`) that archives the completed match to `Session_Summary` and opens sign-up for next week.
- **Capacity & Team Count:**
  - `Min_Team_Players` (`Col I`): Default `10` (teams auto-form at `10+` and auto-cancel if cancellations drop headcount below `10`).
  - `Max_Display_Players` (`Col J`): Default `50` (`Enforce_Waitlist = TRUE` puts `51+` on FIFO Waitlist; set `FALSE` for unlimited sign-ups).
  - `Team_Count_Mode` (`Col L`): Default `AUTO` (`2` balanced teams for 10–27 players, `4` balanced teams for 28+ players; or enter `2` / `4` manually).
