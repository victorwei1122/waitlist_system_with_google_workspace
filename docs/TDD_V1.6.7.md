# Soccer Activity Registration System
# Technical Design Document (TDD) V1.6.7

**Document Version:** 1.6.7  
**Revision Date:** December 3, 2026  
**Baseline:** V1.6.5  
**Status:** Updated Design Baseline  
**Architecture:** Google Apps Script Web App + Google Sheets

---

# 1. Introduction

## 1.1 Purpose

This document defines the functional requirements, system architecture, data structures, business rules, processing logic, interfaces, user cases, data flows, and acceptance criteria for the Soccer Activity Registration System.

The document is intended to serve as the implementation and acceptance reference for two developers.

V1.6.7 is a complete standalone TDD. It incorporates the existing V1.6.5 design baseline and the additional requirements confirmed during the latest design review.

## 1.2 System Objectives

The system provides a lightweight web application for managing recurring soccer activity registrations.

The main functions are:

1. Player Profile lookup.
2. Activity registration and cancellation.
3. ACTIVE and WAITLIST management.
4. Automatic team generation.
5. Manual team arrangement maintained by an administrator.
6. Display of registration information and team results.

The system is designed for a small community:

| Item | Expected Scale |
|---|---:|
| Total registered players | Up to approximately 150 |
| Players registered per activity | Up to approximately 45 |
| Concurrent registration requests | Approximately 10 |
| Development team | 2 developers |

The system does not require enterprise-level infrastructure or complex user-management functionality.

## 1.3 Design Principles

### Simplicity

Implement only the functions required for activity registration and team management.

### Open Community Registration

Any visitor may register or cancel a player's registration, including on behalf of another player.

No user authentication, Email verification, or registration ownership verification is required.

### Independent Player Profile

Each player has an independent Profile and a permanent Player_ID.

A parent, family member, or friend may create a Profile and submit a registration on behalf of the actual player.

### Single Source of Registration Truth

`Registrations` is the authoritative source for registration status.

### Separation of Automatic and Manual Team Results

The system maintains automatic team results. The administrator independently maintains the complete manual team arrangement.

The system must never overwrite the administrator's manual arrangement.

### Backend Enforcement

All registration permissions, status transitions, capacity decisions, and concurrency handling are enforced by the backend.

### MVP-First Development

Each development phase follows:

`MVP → Initial Acceptance → Correction → Iteration → Final Acceptance → Freeze`

---

# 2. System Architecture

## 2.1 Technology Stack

| Component | Technology |
|---|---|
| Frontend | Google Apps Script HTML Service |
| Backend | Google Apps Script |
| Application Database | Google Sheets |
| Player Profile Database | External Google Sheets |
| Profile Registration | Google Form / Profile registration workflow |
| Source Control | GitHub |
| Documentation | Google Drive |
| Development Environment | VS Code + Git + clasp |
| Deployment | Google Apps Script Web App |

Google Sites is optional and is not required for the application.

Vercel, Neon, and a separate PostgreSQL database are not part of this version.

## 2.2 High-Level Architecture

```text
                   Player / Visitor
                         |
                         v
                Mobile / Desktop Browser
                         |
                         v
              Google Apps Script Web App
                         |
          +--------------+---------------+
          |              |               |
          v              v               v
    Profile Lookup   Registration    Team Generation
          |              |               |
          v              v               v
     Profile_Master   Registrations    Team_Board
     (Read Only)      (Application)    (Application)
                         |
                         v
                   Schedule_Rules
```

## 2.3 Google Sheets Files

The system uses two independent Google Sheets files.

### File 1: Profile_Master

Contains the `Profiles` worksheet.

- Maintained through the profile registration workflow and authorized profile maintenance.
- Read-only for the registration application.
- Stores permanent player identity and profile information.

### File 2: Match_Registration_App

Contains exactly three application worksheets:

1. `Schedule_Rules`
2. `Registrations`
3. `Team_Board`

No additional snapshot or team-location worksheet is required.

## 2.4 Source Code and Documentation

GitHub is the source-code authority.

Google Drive stores:

- TDD
- Development Roadmap
- Technical notes
- Test cases
- Release documentation

Developers work through feature branches and Pull Requests.

Only the designated integrator deploys changes to the shared DEV environment.

---

# 3. Scope

## 3.1 In Scope

- Independent Player Profiles.
- Open community registration.
- Registration on behalf of another player.
- Registration cancellation, including cancellation on behalf of another player.
- Registration opening and closing.
- Automatic team-generation trigger.
- Dynamic two-team/four-team calculation.
- Player capacity management.
- FIFO waiting list.
- Automatic skill-based team balancing.
- Complete manual team arrangement.
- Manual team validation.
- Three-section web interface.
- DEV and PROD environment separation.
- Basic error handling and recovery.

## 3.2 Out of Scope

- User login and account management.
- Google account authentication.
- Email OTP or Email ownership verification.
- Registration ownership enforcement.
- Parent / Guardian accounts.
- Family accounts.
- Proxy-registration tracking.
- Operator identity tracking.
- Registration dispute resolution.
- Personal registration links.
- Complex personal Email switching workflows.
- Automatic Email or WhatsApp notifications.
- Automatic activity cancellation.
- Automatic reduction of minimum team players.
- Automatic location assignment.
- Separate `Team_Locations` worksheet.
- `Team_Results` snapshot worksheet.
- Complex administrator web interface.
- Drag-and-drop team arrangement.
- Complex registration animations.
- Complex background scheduling.
- Three-team generation or more than four teams.

---

# 4. User Types and Operating Model

## 4.1 Visitor / Player

A visitor may:

- View activity information.
- Check a player's Profile.
- Register a player.
- Cancel a player's registration.
- Register multiple players consecutively.

The visitor may be the player, a parent, a family member, or a friend.

The system does not distinguish these cases.

## 4.2 Administrator

The administrator is responsible for:

- Maintaining Schedule_Rules.
- Maintaining player skill audit information.
- Maintaining the complete Manual_Teams content.
- Reviewing manual roster warnings.
- Deciding whether an activity should proceed when the minimum player requirement is not met.
- Deploying or coordinating production changes.

The administrator maintains Manual_Teams directly in Google Sheets.

## 4.3 Open Community Registration Policy

The application does not identify the person operating the browser.

The application identifies only the player whose Profile and registration are being accessed.

Email is used as a Profile lookup and registration association key, not as proof of identity.

The system does not record who submitted or cancelled a registration.

If two people perform conflicting actions for the same player, they resolve the matter privately.

This is an explicit system boundary, not a missing authorization feature.

---

# 5. Activity Schedule and Cycle Management

## 5.1 Schedule_Rules

Each row defines one recurring activity session.

| Field | Description |
|---|---|
| Session_Code | Unique session identifier |
| Session_Title | Activity title |
| Enabled | Whether the session is active |
| Location | Activity location |
| Clear_Rule | Weekly cycle anchor |
| Open_Rule | Registration opening rule |
| Close_Rule | Registration closing rule |
| Event_Rule | Actual activity time |
| Min_Team_Players | Minimum ACTIVE players required to generate teams |
| Players_Per_Team | Maximum ACTIVE players per team |
| Team_Count_Threshold | Threshold for switching from two teams to four |
| Default_Team_Count | Fixed at 2 in Phase 1 |
| Team_Generation_Delay_Minutes | Delay after opening before automatic generation may start |

Default values:

- `Min_Team_Players`: 10
- `Team_Count_Threshold`: 40
- `Default_Team_Count`: 2
- `Team_Generation_Delay_Minutes`: 120

`Players_Per_Team` must be a positive integer and must be configured before registration opens.

`Max_Players` is removed.

## 5.2 Timezone

All activity schedule calculations use:

`America/Toronto`

The Apps Script project and application Spreadsheet must use the same timezone.

The implementation must account for daylight saving time.

Do not calculate weekly dates by simply adding a fixed number of milliseconds.

## 5.3 Cycle_Key

The cycle anchor is calculated from `Clear_Rule`.

Format:

`YYYYMMDD-SESSION_CODE`

Example:

`20261202-SAT_AM`

Rules:

- Calculate Cycle_Key during page initialization and every Submit / Cancel request.
- Do not rely on a manually maintained current-cycle pointer.
- A cycle change does not delete historical registration records.
- The same time and schedule configuration must produce the same Cycle_Key.

`Clear_Rule` is a cycle anchor, not an instruction to delete historical data.

## 5.4 Activity State

The backend calculates the state using the current Toronto local time.

| Condition | State | Behavior |
|---|---|---|
| now < T_open | PENDING | Registration unavailable |
| T_open ≤ now < T_close | OPEN | Submit and Cancel available |
| now ≥ T_close | CLOSED | All registration controls disabled |

Validation:

`T_open < T_close ≤ T_event`

Invalid schedule configuration returns `SCHEDULE_CONFIG_ERROR`.

## 5.5 Registration Closing

At `T_close`:

- Email input is disabled.
- Check Profile is disabled.
- Submit is disabled.
- Cancel is disabled.
- The page displays `Registration Closed`.

The backend independently validates the state.

A request submitted after the deadline must be rejected even if the visitor opened the page before the deadline.

CLOSED does not delete or hide the existing roster and team results.

---

# 6. Player Profile Management

## 6.1 Profile_Master

`Profile_Master` is the authoritative player profile source.

Worksheet:

`Profiles`

Fields:

| Field | Type | Description |
|---|---|---|
| Player_ID | String / UUID | Permanent unique player identifier |
| Email | String | Unique normalized lookup key |
| Preferred_Name | String | Display name |
| Age_Group | Enum | Player age group |
| Skill_Level_Self | Integer | Self-assessed skill level, 1–5 |
| Skill_Level_Audit | Integer / Nullable | Administrator-assessed skill level, 1–5 |
| Preferred_Position | Enum | Preferred playing position |
| Timestamp | DateTime | Creation or latest profile update time |

Player_ID is generated when a new Profile is created.

## 6.2 Player_ID Rules

1. Every player has one independent Profile.
2. Every Profile has one unique Player_ID.
3. Player_ID is permanent.
4. Updating an existing Profile must reuse the existing Player_ID.
5. Player_ID must not be regenerated because the player changes profile information.
6. Registrations must reference the actual participating player's Player_ID.

The application uses Player_ID as the permanent internal player reference.

Email remains the current Profile lookup and registration association key.

## 6.3 Email Rules

Email is normalized using:

`trim().toLowerCase()`

Email must be unique in Profile_Master after normalization.

The system does not modify Gmail aliases or apply provider-specific Email transformations.

Two independent player profiles cannot share the same normalized Email.

If a parent and child require independent profiles, each must have a separate Email lookup key.

## 6.4 Effective Skill Level

The effective skill level is calculated as:

```text
If Skill_Level_Audit has a value:
    Effective Skill Level = Skill_Level_Audit
Else:
    Effective Skill Level = Skill_Level_Self
```

Valid values are integers from 1 to 5.

The Google Form may update Skill_Level_Self but must not overwrite Skill_Level_Audit.

## 6.5 Parent / Friend-Assisted Profile Creation

A parent or another person may complete the Profile registration form on behalf of a player.

Example:

A father creates a Profile for his son.

1. Father opens the Profile registration form.
2. Father enters the son's Email and profile information.
3. The system creates an independent Profile for the son.
4. A new Player_ID is generated for the son.
5. The son's Profile becomes available for activity registration.

The person completing the form does not become the owner of the Profile.

No Parent_ID, Guardian_ID, Family_ID, or proxy relationship is required.

## 6.6 Existing Profile Update

When an existing Profile is updated:

- Reuse its existing Player_ID.
- Update the applicable profile information.
- Preserve Skill_Level_Audit when the update comes from the player-facing form.
- Do not create a second Profile for the same normalized Email.

A Profile update does not automatically rewrite existing registration records.

The existing registration snapshot and rebuild rules apply.

## 6.7 Profile Lookup Results

The backend returns one of the following:

| Result | Behavior |
|---|---|
| One matching Profile | Return the player's profile summary |
| No matching Profile | Return PROFILE_NOT_FOUND |
| Multiple matching Profiles | Return PROFILE_DUPLICATE |
| Profile source unavailable | Return PROFILE_SOURCE_UNAVAILABLE |

The application does not arbitrarily select one record when duplicates exist.

---

# 7. Open Registration and Cancellation

## 7.1 Registration Identity

Every registration is associated with the target player's:

- Player_ID
- Normalized Email

The identity of the person operating the browser is irrelevant to the registration.

## 7.2 Registration on Behalf of Another Player

The visitor may enter another player's Email.

The system:

1. Looks up the target player's Profile.
2. Displays the target player's profile summary.
3. Accepts Submit or Cancel.
4. Updates the registration belonging to the target player.

The registration must use the target player's Player_ID, not the visitor's Player_ID.

## 7.3 Multiple Player Registration

A visitor may register several players consecutively.

The workflow is:

1. Enter Player A's Email.
2. Check Profile.
3. Submit registration.
4. Clear the Email input.
5. Enter Player B's Email.
6. Check Profile.
7. Submit registration.
8. Repeat as required.

No Friends List, Family Management, or Proxy Registration feature is required.

## 7.4 Registration Unique Key

The logical unique key is:

`Cycle_Key + Session_Code + normalized Email`

There must be only one registration record for a player in a given cycle and session.

## 7.5 Registration Status

Supported statuses:

- `ACTIVE`
- `WAITLIST`
- `CANCELLED`

## 7.6 Submit Rules

First successful Submit:

- Create a registration record.
- Set `First_Submitted_At`.
- Set `Updated_At`.
- Set the resulting status according to the current registration phase and capacity.

Repeated Submit for an ACTIVE player:

- Return an idempotent result.
- Do not create another row.
- Do not change First_Submitted_At.

Submit for a CANCELLED player:

- Reuse the existing registration row.
- Preserve First_Submitted_At.
- Update Updated_At.
- Determine the new status according to the current registration phase and capacity.

## 7.7 Cancel Rules

Cancel changes the target player's registration status to `CANCELLED`.

Cancel is available only while the activity is OPEN.

If the player is ACTIVE and the waiting list is active:

- Promote the next eligible WAITLIST player according to FIFO.
- Rebuild the automatic team results.

If the player is WAITLIST:

- Mark the registration CANCELLED.
- Do not promote another player solely because a WAITLIST player cancelled.

## 7.8 No Operator Tracking

Do not store:

- Operator_Email
- Submitted_By
- Cancelled_By
- Parent_Email
- Guardian_ID
- Proxy_Flag
- Registration_Owner

The system does not need to distinguish self-registration from assisted registration.

---

# 8. Registration Capacity and Waiting List

## 8.1 Registration Phases

There are two registration phases.

### Phase A: Before Automatic Team Generation Starts

From T_open until the team-generation trigger becomes eligible:

- All successful registrations are ACTIVE.
- WAITLIST is not enabled.
- Capacity does not restrict registration.
- Players may continue to register and cancel.

The automatic generation trigger requires both:

1. `now >= T_open + Team_Generation_Delay_Minutes`
2. `ACTIVE count >= Min_Team_Players`

### Phase B: After Automatic Team Generation Starts

Once the trigger conditions have been satisfied:

- Registration remains open until T_close.
- New registrations continue to be accepted.
- ACTIVE and WAITLIST are assigned according to capacity.
- Cancellation and FIFO promotion are enabled.
- Automatic team results are rebuilt as required.

The system does not stop registration merely because capacity has been reached.

## 8.2 Team Count Calculation

Only two or four teams are supported.

Team count is dynamically calculated from:

`Eligible_Player_Count = ACTIVE + WAITLIST`

CANCELLED records are excluded.

Rules:

```text
If Eligible_Player_Count >= Team_Count_Threshold:
    Team_Count = 4
Else:
    Team_Count = 2
```

Default threshold:

`Team_Count_Threshold = 40`

Examples:

| Eligible Players | Team Count |
|---:|---:|
| 25 | 2 |
| 39 | 2 |
| 40 | 4 |
| 41 | 4 |
| 39 after a decrease | 2 |

The threshold is configurable per activity.

Three teams are never generated.

`Team_Count` is calculated dynamically and is not stored as a fixed field.

## 8.3 Capacity Calculation

```text
Capacity = Team_Count × Players_Per_Team
```

Example:

- Team_Count = 2
- Players_Per_Team = 10
- Capacity = 20

If there are 30 eligible players after automatic generation starts:

- 20 ACTIVE
- 10 WAITLIST

## 8.4 ACTIVE and WAITLIST Assignment

When the automatic generation phase is active:

- If ACTIVE count is below capacity, a new registration becomes ACTIVE.
- If ACTIVE count has reached capacity, a new registration becomes WAITLIST.
- WAITLIST players do not participate in automatic team generation.
- WAITLIST players do not contribute to team Skill Totals.

## 8.5 FIFO Ordering

Waiting-list order:

1. Queue_Entered_At ascending.
2. If timestamps are equal, normalized Email ascending.

When an ACTIVE player cancels:

- Promote the earliest eligible WAITLIST player.
- Change the promoted player's status to ACTIVE.
- Clear Queue_Entered_At.

When a WAITLIST player cancels:

- Change status to CANCELLED.
- Do not trigger a promotion.

## 8.6 Re-registration

If a CANCELLED player submits again:

- Reuse the original row.
- Preserve First_Submitted_At.
- If automatic generation has not started, restore ACTIVE.
- If automatic generation has started and capacity is available, restore ACTIVE.
- Otherwise, restore WAITLIST and assign a new Queue_Entered_At.

## 8.7 Capacity Increase

If Players_Per_Team increases:

1. Recalculate capacity.
2. Promote WAITLIST players in FIFO order until capacity is filled.
3. Clear Queue_Entered_At for promoted players.
4. Rebuild automatic teams.

## 8.8 Capacity Decrease

If Players_Per_Team decreases:

1. Recalculate capacity.
2. If ACTIVE exceeds capacity, retain the earliest ACTIVE registrations according to:
   - First_Submitted_At ascending.
   - Normalized Email ascending.
3. Move excess ACTIVE players to WAITLIST.
4. Assign Queue_Entered_At to newly queued players.
5. Existing WAITLIST players retain priority over newly queued players.
6. Rebuild automatic teams.

Configuration changes take effect during the next rebuild.

## 8.9 Insufficient Players

If the generation delay has elapsed but ACTIVE is below Min_Team_Players:

- Do not generate teams.
- Do not lower Min_Team_Players.
- Do not automatically cancel the activity.
- Continue accepting registrations until T_close.

Before closing, Auto_Teams displays:

`Insufficient players for automatic team generation`

At closing, if the minimum is still not met, display:

`Insufficient players. Awaiting administrator decision.`

The administrator decides whether the activity proceeds, is adjusted, or is cancelled.

---

# 9. Automatic Team Generation

## 9.1 Generation Eligibility

Automatic generation begins only when both conditions are satisfied:

1. Current time is at or after the configured generation time.
2. ACTIVE count is at least Min_Team_Players.

If the time condition is satisfied but the player threshold is not met, generation is deferred.

The next page initialization, Submit, Cancel, or backend rebuild checks the conditions again.

No complex background scheduler is required.

## 9.2 Team Count

The system supports:

- Team A and Team B.
- Team A, Team B, Team C, and Team D.

Team count is calculated dynamically according to Section 8.2.

## 9.3 Players Per Team

Each team has a maximum capacity defined by Players_Per_Team.

Only ACTIVE players are assigned to teams.

WAITLIST players remain in the separate Waiting List display.

## 9.4 Skill Sorting

ACTIVE players are sorted by:

1. Skill_Level descending.
2. First_Submitted_At ascending.
3. Normalized Email ascending.

This produces a deterministic ordering.

## 9.5 Snake Draft

For two teams:

`A, B, B, A` — repeat.

For four teams:

`A, B, C, D, D, C, B, A` — repeat.

The snake draft is applied to the sorted ACTIVE player list.

## 9.6 Skill Total

For each team:

`Skill Total = Sum of ACTIVE players' Skill_Level`

Skill Total is recalculated whenever the automatic roster is rebuilt.

## 9.7 Rebuild Conditions

Automatic team results are rebuilt when required by:

- Successful Submit.
- Successful Cancel.
- FIFO promotion.
- Capacity change.
- Team-count threshold change.
- Administrative rebuild.

The system does not perform complex cross-team swap optimization.

The algorithm prioritizes simplicity, repeatability, and explainability.

---

# 10. Team_Board and Manual Team Arrangement

## 10.1 Team_Board Purpose

Team_Board is the display source for Section 2.

One row represents:

`Cycle_Key + Session_Code`

It contains:

| Field | Maintained By | Purpose |
|---|---|---|
| Cycle_Key | System | Activity cycle |
| Session_Code | System | Activity identifier |
| All_Players | System | ACTIVE and WAITLIST roster |
| Auto_Teams | System | Automatic team results and waiting list |
| Manual_Teams | Administrator | Complete manual team arrangement |

## 10.2 All_Players

Displays all current:

- ACTIVE players.
- WAITLIST players.

The two statuses must be visually distinguishable.

CANCELLED players are excluded.

## 10.3 Auto_Teams

Displays:

- Automatic team count.
- Team rosters.
- Team Skill Totals.
- Separate FIFO Waiting List.
- Insufficient-player messages when applicable.

Only ACTIVE players appear in team rosters.

## 10.4 Manual_Teams

Manual_Teams is a single cell containing the complete manual team arrangement.

Example:

```text
Team A:
Alex | alex@example.com
Jordan | jordan@example.com

Team B:
Sam | sam@example.com
Taylor | taylor@example.com
```

For four teams, the same format is extended to Team C and Team D.

The administrator enters the complete final arrangement, not merely the players who differ from the automatic result.

Multiple field locations, if needed, may be written in the manual cell content. No separate Team_Locations worksheet is required.

## 10.5 Program Write Restrictions

This is a critical data-protection rule.

The application may update:

- All_Players
- Auto_Teams

The application must never:

- Write to Manual_Teams.
- Clear Manual_Teams.
- Reformat or rewrite Manual_Teams.
- Overwrite Manual_Teams through a whole-row or whole-table setValues operation.

Updates must locate columns by header name.

The application must write only to the individual All_Players and Auto_Teams cells.

New Team_Board rows leave Manual_Teams blank.

Protect the Manual_Teams range in Google Sheets so only authorized administrators can edit it.

Code-level write restrictions remain mandatory even when Sheet protection is enabled.

## 10.6 Manual Roster Validation

The system parses Manual_Teams and validates it against the current ACTIVE roster.

Validation rules:

- Every listed player must exist in the current ACTIVE roster.
- A player may appear only once.
- No missing ACTIVE players are allowed.
- No extra or unrecognized players are allowed.
- The required team structure must be complete.

If valid:

- Display the complete manual arrangement.
- Calculate team player counts.
- Calculate team Skill Totals using current effective Skill_Level values.

If invalid:

- Preserve and display the original manual content.
- Display `Manual roster needs review`.
- Do not automatically repair or rewrite the manual content.
- Do not present incomplete team totals as final.

If Manual_Teams is empty:

`Not manually adjusted`

## 10.7 Manual Roster Changes

If a player registers, cancels, or is promoted from WAITLIST:

- Rebuild All_Players and Auto_Teams.
- Revalidate Manual_Teams.
- If the manual roster no longer matches the current ACTIVE roster, display a warning.
- Do not change the Manual_Teams cell.

Manual_Teams remains visible even when the automatic generation threshold is not met.

---

# 11. Web Application Layout

## 11.1 Section Structure

The application has three sections.

### Section 1 — Activity Information

Displays:

- Session_Title
- Event_Rule
- Location

Does not display registration counts, capacity, or registration state.

### Section 2 — Registration Status & Teams

Displays:

- PENDING / OPEN / CLOSED state.
- ACTIVE count.
- WAITLIST count.
- Team count.
- Players per team.
- Team capacity.
- All Players.
- Auto Teams.
- Manual Teams.

No Remaining Slots field is required.

The three roster columns are:

1. All Players
2. Auto Teams
3. Manual Teams

The complete manual team arrangement is always displayed when present.

### Section 3 — Registration

Contains:

- Email input.
- Check Profile.
- Player profile summary.
- Current registration status.
- Submit.
- Cancel.

The same interface supports self-registration and registration on behalf of another player.

No separate proxy-registration UI is required.

## 11.2 Section Display Order

- Section 1 remains at the top.
- Section 2 and Section 3 may be switched.
- No drag-and-drop layout configuration.
- Section ordering is not a backend business-rule dependency.

## 11.3 Registration UI States

| State | Behavior |
|---|---|
| No Email entered | Show Email input |
| Profile checked | Show target player's Profile |
| Profile not found | Show Profile registration link |
| Not Registered | Enable Submit |
| ACTIVE | Enable Cancel |
| WAITLIST | Enable Cancel |
| CANCELLED | Enable Submit |
| Submitting | Disable Submit temporarily |
| PENDING | Registration controls unavailable |
| CLOSED | All registration controls disabled |

---

# 12. Data Design

## 12.1 Profile_Master — Profiles

| Field | Type | Constraint |
|---|---|---|
| Player_ID | String / UUID | Permanent unique ID |
| Email | String | Normalized unique lookup key |
| Preferred_Name | String | Required display name |
| Age_Group | Enum | Configured age group |
| Skill_Level_Self | Integer | 1–5 |
| Skill_Level_Audit | Integer / Nullable | 1–5 |
| Preferred_Position | Enum | Configured position |
| Timestamp | DateTime | Creation / update time |

Profile_Master is external and read-only to the registration application.

## 12.2 Schedule_Rules

| Field | Type | Constraint |
|---|---|---|
| Session_Code | String | Unique |
| Session_Title | String | Required |
| Enabled | Boolean | Required |
| Location | String | Required |
| Clear_Rule | String | Cycle anchor |
| Open_Rule | String | Registration opening |
| Close_Rule | String | Registration closing |
| Event_Rule | String | Activity time |
| Min_Team_Players | Integer | Default 10 |
| Players_Per_Team | Integer | Positive integer |
| Team_Count_Threshold | Integer | Default 40 |
| Default_Team_Count | Integer | Fixed 2 |
| Team_Generation_Delay_Minutes | Integer | Default 120 |

`Team_Count` is dynamically calculated and is not stored.

`Capacity` is dynamically calculated and is not stored.

## 12.3 Registrations

Each row represents one player's registration for one activity cycle.

| Field | Type | Description |
|---|---|---|
| Cycle_Key | String | Activity cycle |
| Session_Code | String | Session identifier |
| Player_ID | String | Permanent player reference |
| Email | String | Normalized player Email |
| Preferred_Name | String | Registration-time name |
| Age_Group | Enum | Registration-time age group |
| Skill_Level | Integer | Effective registration-time skill |
| Preferred_Position | Enum | Registration-time position |
| Status | Enum | ACTIVE / WAITLIST / CANCELLED |
| First_Submitted_At | DateTime | First successful submission |
| Queue_Entered_At | DateTime / Nullable | Current waiting-list entry |
| Updated_At | DateTime | Last update |

Logical unique key:

`Cycle_Key + Session_Code + normalized Email`

No Auto_Team or Final_Team field is stored.

No operator or proxy-registration fields are stored.

## 12.4 Team_Board

| Field | Type | Write Permission |
|---|---|---|
| Cycle_Key | String | System |
| Session_Code | String | System |
| All_Players | Text | System |
| Auto_Teams | Text | System |
| Manual_Teams | Text | Administrator only |

One row per:

`Cycle_Key + Session_Code`

## 12.5 Data Integrity

1. Registrations is the registration source of truth.
2. Team_Board is rebuildable display data.
3. Manual_Teams is administrator-owned content.
4. Profile_Master is the authoritative player profile source.
5. Normalized Email is unique in Profile_Master.
6. A player has one permanent Player_ID.
7. One registration row exists per player, cycle, and session.
8. Historical registration records are retained.
9. Automatic rebuilds must never overwrite Manual_Teams.

---

# 13. Data Flow

## 13.1 Page Initialization

```text
Visitor opens Web App
        |
        v
Read Schedule_Rules
        |
        v
Calculate Toronto Local Time
        |
        v
Calculate Cycle_Key and Activity State
        |
        v
Read Current Registrations
        |
        v
Calculate ACTIVE / WAITLIST Counts
        |
        v
Calculate Team_Count and Capacity
        |
        v
Check Team Generation Eligibility
        |
        v
Read Team_Board
        |
        v
Rebuild Automatic Display Data if Required
        |
        v
Read Manual_Teams without modifying it
        |
        v
Validate Manual Roster
        |
        v
Return Section 1, Section 2 and Section 3 Data
```

## 13.2 Profile Creation Flow

```text
Parent / Friend / Player
          |
          v
Open Profile Registration Form
          |
          v
Enter Target Player Information
          |
          v
Submit Profile
          |
          v
Check Existing Normalized Email
          |
     +----+----+
     |         |
     v         v
  Existing   New Profile
   Profile
     |         |
     v         v
 Reuse ID   Generate Player_ID
     |         |
     +----+----+
          |
          v
 Preserve Skill_Level_Audit
          |
          v
 Save Profile_Master
```

The registration application does not create or modify Profile_Master records.

## 13.3 Registration Check Flow

```text
Visitor enters target player's Email
                  |
                  v
             Check Profile
                  |
                  v
          Normalize Email
                  |
                  v
          Read Profile_Master
                  |
          +-------+-------+
          |       |       |
          v       v       v
       Found   Not Found  Duplicate
          |       |       |
          v       v       v
     Return     Show     Return
     Player     Profile  PROFILE_DUPLICATE
     Profile    Form
          |
          v
   Read Current Registration
          |
          v
   Return Current Status
```

## 13.4 Submit / Cancel Transaction Flow

```text
Visitor selects Submit or Cancel
                  |
                  v
             Acquire ScriptLock
                  |
                  v
        Recalculate Cycle_Key / State
                  |
                  v
          Verify State is OPEN
                  |
                  v
         Read Target Player Profile
                  |
                  v
         Read Registrations
                  |
                  v
       Check Unique Registration Key
                  |
                  v
          Submit or Cancel
                  |
                  v
       Apply ACTIVE / WAITLIST Rules
                  |
                  v
         Apply FIFO Promotion if Needed
                  |
                  v
       Recalculate Eligible Player Count
                  |
                  v
         Recalculate Team_Count
                  |
                  v
          Recalculate Capacity
                  |
                  v
       Check Generation Trigger
                  |
                  v
         Rebuild Automatic Teams
                  |
                  v
       Update All_Players / Auto_Teams
                  |
                  v
       Read and Validate Manual_Teams
                  |
                  v
             Release ScriptLock
                  |
                  v
            Return Updated Data
```

If lock acquisition fails, return `LOCK_TIMEOUT` without performing any write.

## 13.5 Team Generation Flow

```text
Registration / Rebuild Event
             |
             v
      Check Generation Time
             |
             v
      Check Minimum ACTIVE
             |
        +----+----+
        |         |
        v         v
    Not Ready   Eligible
        |         |
        v         v
 Show Insufficient  Enable Capacity Rules
 Message             |
                     v
              Calculate Team Count
                     |
                     v
              Calculate Capacity
                     |
                     v
              Assign ACTIVE / WAITLIST
                     |
                     v
              Sort ACTIVE by Skill
                     |
                     v
              Apply Snake Draft
                     |
                     v
              Calculate Skill Totals
                     |
                     v
              Update Auto_Teams
```

## 13.6 Manual Team Flow

```text
Administrator edits Manual_Teams
                  |
                  v
           Save Google Sheet
                  |
                  v
         Visitor opens / refreshes page
                  |
                  v
          Read Manual_Teams
                  |
                  v
          Parse Team Arrangement
                  |
                  v
       Validate against ACTIVE Roster
                  |
             +----+----+
             |         |
             v         v
           Valid     Invalid
             |         |
             v         v
       Calculate     Preserve Original
       Skill Totals  Content
             |         |
             v         v
       Display       Display Warning
       Complete      for Review
       Arrangement
```

---

# 14. Backend API Contract

## 14.1 Page Initialization

`GET /exec?session=SAT_AM`

Returns:

- Session metadata.
- Cycle_Key.
- Activity state.
- ACTIVE count.
- WAITLIST count.
- Team count.
- Players per team.
- Capacity.
- All_Players.
- Auto_Teams.
- Manual_Teams content and validation result.

## 14.2 Profile Check

`checkProfile(email, sessionCode)`

Responsibilities:

1. Validate Email format.
2. Normalize Email.
3. Query Profile_Master.
4. Verify exactly one matching Profile.
5. Read current registration status.
6. Return target player's Player_ID and profile summary.

No identity verification is performed.

## 14.3 Submit

`submitRegistration(sessionCode, email)`

Responsibilities:

1. Acquire ScriptLock.
2. Recalculate Cycle_Key and activity state.
3. Require OPEN state.
4. Resolve the target player's Profile.
5. Read current registration record.
6. Apply Submit / re-registration rules.
7. Apply capacity and waiting-list rules.
8. Recalculate team generation.
9. Update Team_Board automatic fields only.
10. Validate Manual_Teams without modifying it.
11. Return the updated state.
12. Release lock.

## 14.4 Cancel

`cancelRegistration(sessionCode, email)`

Responsibilities:

1. Acquire ScriptLock.
2. Recalculate Cycle_Key and activity state.
3. Require OPEN state.
4. Resolve the target player's Profile.
5. Find the target registration.
6. Mark it CANCELLED.
7. Promote the next WAITLIST player if applicable.
8. Rebuild automatic team data.
9. Validate Manual_Teams without modifying it.
10. Return updated state.
11. Release lock.

## 14.5 Rebuild

`rebuildTeams(sessionCode, cycleKey)`

Backend maintenance function.

Responsibilities:

- Read current registration records.
- Recalculate capacity and status allocation where required.
- Recalculate Team_Count.
- Generate All_Players.
- Generate Auto_Teams.
- Update only the corresponding automatic fields.
- Read and validate Manual_Teams.

No administrator web interface is required.

---

# 15. Concurrency and Transaction Control

## 15.1 Expected Concurrency

Expected peak concurrency is approximately 10 simultaneous registration requests.

The implementation must prevent lost updates and duplicate registrations.

## 15.2 Lock Mechanism

Use:

`LockService.getScriptLock()`

Lock acquisition:

`tryLock(10000)`

Submit and Cancel must use the same ScriptLock.

## 15.3 Transaction Lock Scope

The lock must cover the complete registration update sequence:

1. Acquire lock.
2. Recalculate Cycle_Key.
3. Recalculate OPEN / CLOSED state.
4. Read Registrations.
5. Resolve target Profile.
6. Check existing registration and duplicate rows.
7. Write registration status.
8. Perform FIFO promotion if required.
9. Recalculate valid registration count.
10. Recalculate Team_Count.
11. Recalculate Capacity.
12. Check generation trigger.
13. Rebuild automatic roster.
14. Update Team_Board automatic fields.
15. Release lock in a `finally` block.

No Email sending or external notification calls are performed inside the lock.

## 15.4 Lock Failure

If the lock cannot be acquired within 10 seconds:

- Return `LOCK_TIMEOUT`.
- Perform no registration writes.
- Ask the visitor to retry.

## 15.5 Frontend Protection

During Submit or Cancel:

- Disable the relevant action button.
- Display `Submitting...` or `Processing...`.
- Prevent accidental repeated clicks.

Frontend controls are not a substitute for backend idempotency and locking.

## 15.6 Recovery

If the registration write succeeds but Team_Board update fails:

- Keep the successful registration.
- Return registration success.
- Return `REBUILD_REQUIRED` for the team display.
- Allow `rebuildTeams()` to restore the automatic display data.

Do not silently roll back a valid registration merely because the display update failed.

---

# 16. Error Handling

| Error Code | Condition | Expected Handling |
|---|---|---|
| PROFILE_NOT_FOUND | No matching Profile | Show Profile registration link |
| PROFILE_DUPLICATE | Multiple matching Profiles | Stop operation; administrator correction required |
| PROFILE_SOURCE_UNAVAILABLE | Profile source cannot be accessed | Block Submit / Cancel |
| INVALID_EMAIL | Invalid Email format | Request corrected Email |
| SCHEDULE_CONFIG_ERROR | Invalid or incomplete schedule | Block write operations |
| REGISTRATION_NOT_OPEN | Before opening time | Reject Submit / Cancel |
| REGISTRATION_CLOSED | After closing time | Reject Submit / Cancel |
| LOCK_TIMEOUT | ScriptLock timeout | No write; retry later |
| DUPLICATE_REGISTRATION_ROWS | Duplicate logical registration rows | Stop update; administrator correction |
| TEAM_BOARD_ERROR | Automatic display update failed | Preserve registration; return REBUILD_REQUIRED |
| MANUAL_ROSTER_NEEDS_REVIEW | Manual roster does not match ACTIVE roster | Display warning only |

Logs should record:

- Timestamp
- Function name
- Session_Code
- Cycle_Key
- Error code
- Brief technical details

Do not record unnecessary personal information or operator identity.

---

# 17. Deployment and Environment Management

## 17.1 Environments

Maintain separate DEV and PROD environments.

Each environment has its own:

- Apps Script project.
- Application Spreadsheet.
- Profile_Master configuration where appropriate.
- Deployment URL.
- Configuration values.

Development and test operations must not modify production data.

## 17.2 GitHub Collaboration

Recommended branch structure:

- `main`: stable, accepted code.
- `feature/*`: individual developer work.
- Pull Requests: code review and integration.

Only reviewed changes are merged into `main`.

## 17.3 Developer Responsibilities

Suggested initial division:

**Developer A**
- Profile lookup.
- Registration.
- Cancellation.
- Schedule and registration validation.
- Concurrency handling.

**Developer B**
- Automatic team generation.
- Team-count and capacity calculations.
- FIFO waiting list.
- Team_Board generation.
- Manual roster parsing and validation.

Both developers follow the same TDD and shared interface contracts.

## 17.4 Shared DEV Deployment

Only one designated integrator deploys to the shared DEV Apps Script project.

Two developers must not independently push code to the same shared Apps Script deployment at the same time.

## 17.5 Production Release

1. Complete development.
2. Merge reviewed changes.
3. Deploy to DEV.
4. Run acceptance and E2E tests.
5. Obtain final acceptance.
6. Freeze the release.
7. Deploy to PROD.
8. Verify production behavior.

---

# 18. Non-Functional Requirements

## 18.1 Performance

The system is designed for a small user population and approximately 10 concurrent registration requests.

The implementation should avoid unnecessary repeated Sheet reads and writes.

Batch operations should be used where appropriate.

## 18.2 Reliability

- Registration writes must be protected by ScriptLock.
- Duplicate registration must be prevented.
- Automatic display data must be rebuildable.
- Manual team content must be protected.
- Historical registration records must be retained.

## 18.3 Maintainability

- Use clear function boundaries.
- Separate Profile, Schedule, Registration, Team Generation, and Team_Board logic.
- Use header-based column lookup instead of hardcoded column positions.
- Keep error codes consistent.
- Keep business rules in the backend.

## 18.4 Usability

- Mobile-first layout.
- Minimal input and interaction.
- Clear registration status.
- Simple Submit and Cancel actions.
- No login or account-management workflow.
- Support consecutive registration of multiple players.

---

# 19. Security and Trust Model

## 19.1 Intentional Open Access

The application does not require user identity verification.

Anyone with access to the application may perform registration operations for any player.

This includes cancelling another player's registration.

This is an intentional operating decision for the small, familiar community.

## 19.2 Data Integrity Is Still Required

Open access does not remove:

- Email format validation.
- Unique Profile lookup.
- Unique registration key.
- ScriptLock concurrency protection.
- Registration opening and closing enforcement.
- Capacity and FIFO rules.
- Manual_Teams write protection.

## 19.3 Deployment Access

The Web App should be configured for the intended community access model without requiring individual Google account login, subject to the available Google Workspace deployment settings.

The application must not describe Email as a verified identity.

## 19.4 Administrative Responsibilities

Profile_Master maintenance and Manual_Teams editing remain administrator responsibilities.

The public registration interface does not provide direct editing access to these administrative data sources.

---

# 20. Implementation Boundaries

## 20.1 Required in Phase 1

- Profile_Master lookup.
- Player_ID association.
- Open community registration.
- Assisted Profile creation through the existing profile workflow.
- Submit and Cancel.
- Schedule and cycle calculation.
- ACTIVE / WAITLIST / CANCELLED.
- Dynamic two-team/four-team calculation.
- Capacity and FIFO.
- Automatic team generation.
- Team_Board.
- Manual_Teams protection and validation.
- Three-section interface.
- ScriptLock and recovery.
- DEV / PROD separation.

## 20.2 Explicitly Deferred

- User login.
- Email verification.
- Registration ownership.
- Proxy registration tracking.
- Family account management.
- Operator audit history.
- Automatic notifications.
- Complex UI animation.
- Advanced team optimization.
- Automated activity cancellation.
- Additional database or snapshot tables.
- Complex background scheduling.

---

# 21. User Cases

This section defines the expected user-visible behavior and backend outcome.

## UC-01 — View Activity Information

**Actor:** Visitor

**Precondition:** Activity session is configured and enabled.

**Flow:**
1. Visitor opens the Web App.
2. System reads Schedule_Rules.
3. System calculates the current activity cycle and state.
4. System displays activity title, event time, and location.

**Expected Result:** Activity information is displayed.

## UC-02 — Check Player Profile

**Actor:** Visitor

**Flow:**
1. Visitor enters a player's Email.
2. Visitor selects Check Profile.
3. System normalizes Email.
4. System queries Profile_Master.
5. System returns the matching player profile and current registration status.

**Expected Result:** The target player's Profile is displayed.

## UC-03 — Register Self

**Actor:** Player

**Flow:**
1. Player enters their own Email.
2. System displays the Profile.
3. Player selects Submit.
4. Backend validates the registration window.
5. Backend creates or updates the registration.

**Expected Result:** The player's own Player_ID is associated with the registration.

## UC-04 — Cancel Own Registration

**Actor:** Player

**Flow:**
1. Player enters their own Email.
2. System displays the current registration status.
3. Player selects Cancel.
4. Backend processes cancellation.

**Expected Result:** The player's registration becomes CANCELLED, with FIFO promotion if applicable.

## UC-05 — Parent Creates a Profile for a Child

**Actor:** Parent

**Flow:**
1. Parent opens the Profile registration form.
2. Parent enters the child's Email and profile information.
3. The profile workflow checks for an existing normalized Email.
4. A new Player_ID is generated if no Profile exists.
5. The child's independent Profile is saved.

**Expected Result:** The child has an independent Profile and Player_ID.

## UC-06 — Parent Registers a Child

**Actor:** Parent

**Precondition:** The child has an independent Profile.

**Flow:**
1. Parent opens the activity registration page.
2. Parent enters the child's Email.
3. System displays the child's Profile.
4. Parent selects Submit.
5. Backend resolves the child's Player_ID.
6. Backend creates or updates the child's registration.

**Expected Result:** The registration belongs to the child, not the parent.

## UC-07 — Friend Registers Another Friend

**Actor:** Friend

**Flow:**
1. Visitor enters another player's Email.
2. System displays the target player's Profile.
3. Visitor selects Submit.

**Expected Result:** The target player is registered.

## UC-08 — Register Multiple Players

**Actor:** Visitor

**Flow:**
1. Visitor registers Player A.
2. Visitor enters Player B's Email.
3. Visitor checks Player B's Profile.
4. Visitor registers Player B.
5. Visitor repeats for additional players.

**Expected Result:** Each player receives an independent registration associated with the correct Player_ID.

## UC-09 — Cancel Another Player's Registration

**Actor:** Visitor

**Flow:**
1. Visitor enters another player's Email.
2. System displays the player's current registration status.
3. Visitor selects Cancel.
4. Backend processes the cancellation.

**Expected Result:** The target player's registration is cancelled.

No ownership verification is performed.

## UC-10 — Conflicting Submit and Cancel

**Actors:** Two visitors

**Flow:**
1. Visitor A submits a registration for Player X.
2. Visitor B submits a cancellation for Player X.
3. Backend processes the requests according to ScriptLock and normal registration rules.

**Expected Result:** The final state reflects the order in which valid operations are processed.

The system does not track operator identity or resolve interpersonal disputes.

## UC-11 — Profile Not Found

**Actor:** Visitor

**Flow:**
1. Visitor enters an Email.
2. System cannot find a matching Profile.
3. System displays PROFILE_NOT_FOUND.
4. System provides the Profile registration link.
5. Visitor completes the Profile workflow.
6. Visitor returns and checks the Email again.

**Expected Result:** Registration is available after a valid Profile exists.

## UC-12 — Duplicate Profile

**Actor:** Visitor / Administrator

**Flow:**
1. System finds multiple Profiles for the same normalized Email.
2. System returns PROFILE_DUPLICATE.

**Expected Result:** No arbitrary Profile is selected. Administrator correction is required.

## UC-13 — Registration Before Team Generation

**Actor:** Player / Visitor

**Flow:**
1. Activity is OPEN.
2. Generation delay has not elapsed, or minimum player count has not been reached.
3. Visitor submits a registration.

**Expected Result:** Successful registration becomes ACTIVE. WAITLIST is not enabled yet.

## UC-14 — Registration After Team Generation Starts

**Actor:** Player / Visitor

**Flow:**
1. Generation trigger has been satisfied.
2. Visitor submits a registration.
3. Backend calculates current capacity.
4. Backend assigns ACTIVE or WAITLIST.

**Expected Result:** Registration is accepted and assigned according to capacity.

## UC-15 — ACTIVE Cancellation and FIFO Promotion

**Actor:** Visitor

**Flow:**
1. An ACTIVE player cancels.
2. Backend finds the earliest eligible WAITLIST player.
3. Backend promotes that player to ACTIVE.
4. Backend rebuilds automatic teams.

**Expected Result:** FIFO order is respected.

## UC-16 — WAITLIST Cancellation

**Actor:** Visitor

**Flow:**
1. A WAITLIST player cancels.
2. Backend changes the player's status to CANCELLED.

**Expected Result:** No additional promotion is triggered solely by this cancellation.

## UC-17 — Team Count Changes from Two to Four

**Actor:** System

**Flow:**
1. Eligible player count reaches Team_Count_Threshold.
2. Backend recalculates Team_Count.
3. Backend calculates new capacity.
4. Backend reallocates ACTIVE and WAITLIST as required.
5. Backend rebuilds automatic teams.

**Expected Result:** Four teams are generated.

## UC-18 — Team Count Changes from Four to Two

**Actor:** System

**Flow:**
1. Eligible player count falls below Team_Count_Threshold.
2. Backend recalculates Team_Count.
3. Backend recalculates capacity.
4. Backend adjusts registration status if required.
5. Backend rebuilds automatic teams.

**Expected Result:** Two teams are generated.

## UC-19 — Administrator Updates Manual Teams

**Actor:** Administrator

**Flow:**
1. Administrator opens Team_Board.
2. Administrator edits the complete Manual_Teams cell.
3. Visitor refreshes the page.
4. Application reads and validates Manual_Teams.

**Expected Result:** The complete manual arrangement is displayed.

## UC-20 — Manual Roster Becomes Outdated

**Actor:** System / Administrator

**Flow:**
1. A player registers, cancels, or is promoted.
2. System rebuilds automatic roster data.
3. System compares Manual_Teams against the current ACTIVE roster.
4. A mismatch is detected.

**Expected Result:** Warning is displayed. Original Manual_Teams content remains unchanged.

## UC-21 — Activity Closes

**Actor:** System / Visitor

**Flow:**
1. Current time reaches T_close.
2. Backend calculates CLOSED.
3. Registration controls become disabled.
4. Existing rosters and team results remain visible.

**Expected Result:** No further Submit or Cancel operation is accepted.

---

# 22. End-to-End Scenarios

## E2E-01 — Standard Registration

1. Visitor opens the activity page.
2. System displays activity information.
3. Visitor enters a valid Email.
4. System finds the Profile.
5. Visitor submits registration.
6. Backend updates Registrations.
7. Backend rebuilds automatic display data if eligible.
8. Page displays the new registration status.

**Pass Criteria:** One correct registration record exists and the page reflects the resulting state.

## E2E-02 — Parent Registers Child

1. Parent creates a Profile for the child.
2. Profile receives a unique Player_ID.
3. Parent opens the activity page.
4. Parent enters the child's Email.
5. System displays the child's Profile.
6. Parent submits registration.
7. Backend stores the child's Player_ID in Registrations.

**Pass Criteria:** Registration belongs to the child. No parent identity or proxy field is created.

## E2E-03 — One Visitor Registers Multiple Players

1. Visitor registers Player A.
2. Visitor registers Player B.
3. Visitor registers Player C.
4. System independently checks each Profile and registration key.

**Pass Criteria:** Three distinct player registrations exist without cross-association.

## E2E-04 — Concurrent Registration

1. Approximately 10 visitors submit registration requests at nearly the same time.
2. Backend serializes writes through ScriptLock.
3. Each request rechecks the current state and registration key.
4. Team data is rebuilt from the final registration state.

**Pass Criteria:** No lost successful registration, duplicate logical registration, or incorrect capacity allocation.

## E2E-05 — Waiting List and Promotion

1. Automatic generation starts.
2. Capacity is reached.
3. Additional players enter WAITLIST.
4. An ACTIVE player cancels.
5. Earliest WAITLIST player is promoted.
6. Automatic teams are rebuilt.

**Pass Criteria:** Capacity and FIFO order are correct.

## E2E-06 — Dynamic Team Count

1. Eligible player count increases to the configured threshold.
2. System changes from two teams to four.
3. Capacity is recalculated.
4. ACTIVE and WAITLIST are adjusted.
5. Automatic teams are rebuilt.
6. Eligible count later falls below threshold.
7. System returns to two teams.

**Pass Criteria:** Team count always follows the configured threshold. Three teams are never generated.

## E2E-07 — Manual Team Preservation

1. Administrator enters a complete Manual_Teams arrangement.
2. Multiple players register or cancel.
3. System rebuilds automatic team data.
4. System validates Manual_Teams.

**Pass Criteria:** Manual_Teams remains byte-for-byte unchanged by automatic rebuild operations.

## E2E-08 — Registration Deadline

1. Visitor opens the page before closing.
2. Closing time passes.
3. Visitor attempts Submit or Cancel.
4. Backend recalculates the current state.

**Pass Criteria:** Operation is rejected with REGISTRATION_CLOSED.

## E2E-09 — Insufficient Players

1. Generation delay elapses.
2. ACTIVE count remains below Min_Team_Players.
3. System displays insufficient-player message.
4. Additional registrations may arrive before closing.
5. At closing, the minimum is still not met.

**Pass Criteria:** No automatic team generation or automatic activity cancellation. Administrator decision is required.

---

# 23. Acceptance Tests

All acceptance tests must pass before the relevant development phase is frozen.

| ID | Test | Expected Result |
|---|---|---|
| AT-01 | First Submit | One ACTIVE or WAITLIST record according to current phase |
| AT-02 | Repeated Submit for ACTIVE player | Idempotent; no duplicate row |
| AT-03 | ACTIVE player Cancel | Status becomes CANCELLED |
| AT-04 | CANCELLED player re-registers | Existing row reused |
| AT-05 | Profile not found | PROFILE_NOT_FOUND |
| AT-06 | Duplicate Profile Email | PROFILE_DUPLICATE |
| AT-07 | Effective Skill Level | Audit value takes priority |
| AT-08 | Form updates existing Profile | Existing Player_ID retained |
| AT-09 | Parent creates child Profile | Independent Player_ID generated |
| AT-10 | Parent registers child | Child Player_ID stored in registration |
| AT-11 | Visitor registers another friend | Target player is registered |
| AT-12 | Visitor registers multiple players | Separate correct registrations |
| AT-13 | Visitor cancels another player | Target registration cancelled |
| AT-14 | Conflicting Submit / Cancel | ScriptLock and normal rules determine final state |
| AT-15 | Registration before generation trigger | Successful registrations remain ACTIVE |
| AT-16 | Generation trigger reached | Generation starts when minimum ACTIVE is met |
| AT-17 | Generation delay reached but minimum not met | Insufficient-player message |
| AT-18 | Capacity reached after generation | New registration becomes WAITLIST |
| AT-19 | ACTIVE cancellation with WAITLIST | Earliest WAITLIST player promoted |
| AT-20 | WAITLIST cancellation | No promotion triggered solely by cancellation |
| AT-21 | Re-register CANCELLED player | Existing record reused |
| AT-22 | Team count reaches threshold | Four teams |
| AT-23 | Team count falls below threshold | Two teams |
| AT-24 | Team capacity increase | FIFO promotion |
| AT-25 | Team capacity decrease | Excess ACTIVE moved to WAITLIST |
| AT-26 | Snake draft, two teams | A, B, B, A sequence |
| AT-27 | Snake draft, four teams | A, B, C, D, D, C, B, A sequence |
| AT-28 | Skill Total calculation | Sum of ACTIVE players' effective Skill_Level |
| AT-29 | Manual_Teams empty | Not manually adjusted |
| AT-30 | Valid Manual_Teams | Complete roster and Skill Totals displayed |
| AT-31 | Invalid Manual_Teams | Warning displayed; original content retained |
| AT-32 | Automatic rebuild | Only All_Players and Auto_Teams updated |
| AT-33 | Manual_Teams protection | Application never overwrites manual content |
| AT-34 | Team_Board write failure | Registration retained; REBUILD_REQUIRED returned |
| AT-35 | ScriptLock timeout | No write performed |
| AT-36 | Concurrent Submit requests | No lost registration or duplicate logical record |
| AT-37 | Submit after closing | REGISTRATION_CLOSED |
| AT-38 | Cancel after closing | REGISTRATION_CLOSED |
| AT-39 | Cycle change | New Cycle_Key; historical records retained |
| AT-40 | Toronto daylight saving transition | Schedule times remain correct |
| AT-41 | Insufficient players at closing | Administrator decision required |
| AT-42 | Multiple visitors use same player Email | No ownership checks; normal registration rules apply |
| AT-43 | Registration operator fields | No operator or proxy fields stored |
| AT-44 | CLOSED page | All registration controls disabled |

---

# 24. Requirements Traceability

This matrix connects the major requirements to their implementation and acceptance tests.

| Requirement | Design Section | User Cases | Acceptance Tests |
|---|---|---|---|
| Open registration | 4, 7, 19 | UC-03, UC-07, UC-08 | AT-11, AT-12 |
| No authentication | 4, 19 | UC-07, UC-09, UC-10 | AT-13, AT-42 |
| Independent Player Profile | 6 | UC-05, UC-06 | AT-09, AT-10 |
| Parent-assisted Profile creation | 6 | UC-05 | AT-09 |
| Registration on behalf of another player | 7 | UC-06, UC-07 | AT-10, AT-11 |
| Cancel on behalf of another player | 7 | UC-09 | AT-13 |
| No operator tracking | 7, 19 | UC-10 | AT-43 |
| Schedule and cycle calculation | 5 | UC-01 | AT-39, AT-40 |
| Registration opening and closing | 5 | UC-21 | AT-37, AT-38, AT-44 |
| Automatic generation trigger | 8, 9 | UC-13 | AT-15, AT-16, AT-17 |
| Dynamic team count | 8, 9 | UC-17, UC-18 | AT-22, AT-23 |
| Capacity and FIFO | 8 | UC-14, UC-15, UC-16 | AT-18 to AT-25 |
| Automatic team balancing | 9 | UC-17, UC-18 | AT-26 to AT-28 |
| Manual team preservation | 10 | UC-19, UC-20 | AT-29 to AT-33 |
| Concurrency control | 15 | UC-10 | AT-14, AT-35, AT-36 |
| Rebuild recovery | 10, 14, 16 | UC-20 | AT-34 |
| DEV / PROD separation | 17 | Development workflow | Release acceptance |

---

# 25. Development and Acceptance Governance

## 25.1 TDD Authority

This TDD is the design authority.

The Development Roadmap defines implementation order and release milestones.

If a business rule or architecture changes:

1. Update the TDD first.
2. Review the impact on data structures and interfaces.
3. Update the Roadmap if necessary.
4. Implement only after the change is agreed.

## 25.2 MVP-First Implementation

Each major phase follows:

`MVP → Initial Acceptance → Correction → Iteration → Final Acceptance → Freeze`

Each phase must define:

- MVP scope.
- Deferred items.
- Acceptance criteria.
- Initial implementation.
- Practical acceptance.
- Corrections.
- Final acceptance.
- Freeze decision.

## 25.3 Phase Boundaries

The development roadmap remains:

- P1 — Player Profile.
- P2 — Application Foundation.
- P3 — Registration.
- P4 — Automatic Team Generation.
- P5 — Team Board / Web UI.
- P6 — Integration and Production.

P1 may be released independently.

Later phases may proceed iteratively without requiring every subsequent phase to be complete.

## 25.4 Freeze Rule

A phase is frozen only after its acceptance criteria pass.

A frozen phase should not be expanded with unrelated features.

Defects and clarifications may be corrected through the agreed change process.

---

# 26. Revision History

| Version | Summary |
|---|---|
| V1.6 | Simplified data structure, removed team snapshot table, introduced complete Manual_Teams cell |
| V1.6.1–V1.6.4 | Refined capacity, FIFO, registration timing, and team-generation rules |
| V1.6.5 | Established the preceding complete business and technical design baseline, including user cases and data-flow documentation |
| V1.6.7 | Retained the V1.6.5 baseline and consolidated the complete TDD; added Open Community Registration, Independent Player Profile, parent/friend-assisted Profile creation, registration on behalf of another player, and corresponding User Cases, Data Flows, E2E Scenarios, and Acceptance Tests |

**V1.6.7 is the complete standalone design baseline for subsequent implementation.**