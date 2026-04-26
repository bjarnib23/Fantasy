# FPL Analytics Platform — Design Spec

**Date:** 2026-04-26  
**Status:** Approved

---

## 1. Overview

A full-stack web application that connects to the official Fantasy Premier League API to help FPL managers make smarter decisions throughout the season. Users enter their FPL Team ID, get a detailed team rating broken down into five weighted categories, and receive data-driven insights on transfers, captaincy, and squad balance — all updated automatically each gameweek.

**Goals:** Portfolio project + personal use + public sharing with the FPL community.

---

## 2. Tech Stack

| Layer | Technology | Hosting |
|---|---|---|
| Frontend | React, Tailwind CSS, React Query, React Router, Recharts | Vercel (free) |
| Backend | Django, Django REST Framework | Render (free) |
| Database | PostgreSQL | Supabase (free) |
| Cron | Render Cron Job | Render (free) |

---

## 3. Architecture

**Hybrid data strategy (Option C):**

- A **cron job** runs after each gameweek and fetches all shared FPL data (players, fixtures, teams, gameweeks) from the FPL API, storing it in PostgreSQL. Django serves all shared data from its own DB — fast and queryable.
- **User-specific data** (team picks, transfer history, gameweek scores) is fetched live from the FPL API per request using the user's Team ID, cached briefly (~5 minutes).
- The rating algorithm runs on-the-fly by joining DB data with live pick data.
- **Team ID** is stored in `localStorage` so users never need to re-enter it. Changing it is always possible.

### FPL API Endpoints Used

| Endpoint | How Used |
|---|---|
| `/bootstrap-static/` | Cron — all players, teams, gameweek info |
| `/fixtures/` | Cron — all fixtures and FDR ratings |
| `/entry/{team_id}/` | Live — user team metadata and rank |
| `/entry/{team_id}/event/{gw}/picks/` | Live — user's picks for current GW |
| `/element-summary/{player_id}/` | Live — individual player history per request |

### Django REST API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/team/{fpl_id}/` | Full squad data with player details |
| GET | `/api/team/{fpl_id}/rating/` | Full team rating breakdown |
| GET | `/api/team/{fpl_id}/transfers/` | Transfer suggestions |
| GET | `/api/player/{id}/` | Individual player analytics |
| GET | `/api/fixtures/` | Full fixture calendar data |
| GET | `/api/gameweek/{fpl_id}/` | Gameweek summary for user's team |

---

## 4. Data Models

All models live in the `fpl_data` Django app and are refreshed by the cron job.

### `Gameweek`
`id, name, deadline_time, is_current, is_finished, average_entry_score, highest_score`

### `PremTeam`
`id, name, short_name, strength_overall_home, strength_overall_away, strength_attack_home, strength_attack_away, strength_defence_home, strength_defence_away`

### `Player`
`id, first_name, second_name, web_name, team (FK→PremTeam), position, now_cost, total_points, form, selected_by_percent, transfers_in_event, transfers_out_event, ict_index, influence, creativity, threat, goals_scored, assists, clean_sheets, bonus, minutes, goals_conceded, saves, yellow_cards, red_cards, own_goals, penalties_saved, penalties_missed`

### `Fixture`
`id, gameweek (FK→Gameweek), home_team (FK→PremTeam), away_team (FK→PremTeam), team_h_difficulty, team_a_difficulty, kickoff_time, finished, is_blank, is_double`

> `is_blank` and `is_double` are computed by the cron job: a club has a blank when they have 0 fixtures in a gameweek, a double when they have 2+.

### `PlayerHistory`
`id, player (FK→Player), gameweek (FK→Gameweek), total_points, minutes, goals_scored, assists, clean_sheets, bonus, value, goals_conceded, saves, yellow_cards, red_cards, own_goals, penalties_saved, penalties_missed`

---

## 5. Django Apps

| App | Responsibility |
|---|---|
| `fpl_data` | FPL API fetching, cron logic, all shared models |
| `teams` | Team import, rating algorithm |
| `players` | Player analytics endpoint |
| `transfers` | Transfer recommendation engine |
| `fixtures` | Fixture calendar endpoint |

---

## 6. Rating Algorithm

Each player in the starting 11 is scored 0–100 across five dimensions, then combined with weighted averages. Team Rating = average of all 11 starting players' scores.

**Player Score = (Fixture × 0.30) + (Form × 0.25) + (Value × 0.20) + (Balance × 0.15) + (Captaincy × 0.10)**

### Fixture Score (30%)
- Looks at each player's next 5 gameweek FDR ratings (scale 1–5, lower = easier)
- Inverts and normalises: FDR 1 → 100, FDR 5 → 0
- Weighted so nearer gameweeks count more
- Penalises blank gameweeks; rewards double gameweeks

### Form Score (25%)
- Points scored in last 4 gameweeks via `PlayerHistory`
- Weighted: most recent GW counts most, oldest counts least
- Normalised across all players in the same position

### Value Score (20%)
- Points per million: `total_points / (now_cost / 10)`
- Normalised across all players in the same position
- Highlights overpriced underperformers and cheap overperformers

### Squad Balance Score (15%)
- Applied at team level, distributed equally across all 11 starters
- Penalises over-reliance on one PL club (>3 players from same club)
- Penalises poor positional spread (too many of one position on bench vs starting 11)
- Penalises excessive budget concentration in one position
- Considers bench strength relative to starting 11

### Captaincy Score (10%)
- Identifies the best captaincy option: highest combined Fixture + Form score
- Rates how strong the team's top captaincy option is relative to all players in the game
- Flags if no reliable captain option exists (top candidate scores below threshold)

---

## 7. Frontend Pages

### Design System
- **Colours:** FPL purple `#37003c`, FPL green `#00ff87`, light grey background `#f8f9fa`
- **FDR colours:** 1 = `#257d4a`, 2 = `#56c25c`, 3 = `#e7c23a`, 4 = `#e05e1b`, 5 = `#a0120c`
- **Score colours:** ≥80 green, 60–79 amber, <60 red
- Fully responsive — mobile and desktop

### Home (`/`)
Clean landing page with Team ID input. On submit, saves to `localStorage` and navigates to `/dashboard`. If Team ID already in `localStorage`, auto-redirects to `/dashboard` with option to change team.

### Team Dashboard (`/dashboard`)
- Nav bar with all pages
- Team header: name, Team ID, overall rank, current GW
- Overall rating badge (out of 100) in FPL purple/green
- 5 sub-score cards: Fixture, Form, Value, Balance, Captaincy — each with score, progress bar, and one-line explanation
- Squad table: position badge, player name, club, price, form, total points, next 3 FDR chips (coloured 1–5 with opponent + H/A), individual player score
- Sorted by position (GK → DEF → MID → FWD), bench separated

### Player Detail (`/player/:id`)
- Points trend line chart over the season (Recharts)
- Form rating based on last 4 GWs
- Next 5 fixtures as FDR chips
- Key stats: goals, assists, clean sheets, bonus, ICT, saves, goals conceded
- Ownership % and trend
- Home vs away points breakdown

### Transfer Recommender (`/transfers`)
- Shows ITB and free transfers available
- 3 weakest players (lowest individual scores), each with reason for flag
- For each: 3 replacement suggestions within available budget, ranked by score
- Each suggestion shows: name, club, price, form, next 3 FDR chips, budget saving
- **★ Top pick** tag on highest-scoring suggestion
- **◆ Differential** tag on players owned by <10% of managers

### Fixture Calendar (`/fixtures`)
- Table of all 20 PL clubs × next 8 gameweeks
- Each cell: FDR number + opponent abbreviation + H/A, coloured 1–5
- Sorted by average FDR across the 8 GWs (easiest runs at top)
- Position filter buttons (All / GK / DEF / MID / FWD)
- Blank and Double Gameweek callout banners below the table

### Gameweek Summary (`/gameweek`)
- Team score vs average score
- Best and worst performers from your squad
- Points left on bench
- Your captain's points vs the most captained player's points

---

## 8. Persistence

- Team ID stored in `localStorage` key `fpl_team_id`
- No user accounts or authentication required
- React Query handles caching of API responses in-memory during the session

---

## 9. Deployment

| Layer | Platform | Notes |
|---|---|---|
| React Frontend | Vercel | Auto-deploy from main branch |
| Django Backend | Render | Free tier web service |
| PostgreSQL | Supabase | Free tier |
| Cron Job | Render Cron Job | Runs after each GW deadline |

---

## 10. Development Phases

| Phase | What Gets Built | Est. Time |
|---|---|---|
| 1 | Django setup + FPL API integration + cron fetcher + data models | 1–2 weeks |
| 2 | Rating algorithm + team rating endpoint | 1–2 weeks |
| 3 | All remaining REST API endpoints | 1 week |
| 4 | React frontend — home + dashboard | 1–2 weeks |
| 5 | Transfer recommender + fixture calendar + player detail | 1–2 weeks |
| 6 | Gameweek summary + polish + responsive QA | 1 week |
| 7 | Deployment (Vercel + Render + Supabase) | 3–5 days |

**Total estimated time:** 8–12 weeks at a comfortable pace.
