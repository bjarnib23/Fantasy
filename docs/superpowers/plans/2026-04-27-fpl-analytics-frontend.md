# FPL Analytics — Frontend Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a responsive React SPA that consumes the Django REST API and renders the team dashboard, player analytics, transfer recommender, fixture calendar, and gameweek summary with FPL branding.

**Architecture:** Vite + React 18, Tailwind CSS for styling, React Query for data fetching/caching, React Router for navigation. Team ID persisted in `localStorage`. All API calls go through a central `src/api/fpl.js` module.

**Tech Stack:** React 18, Vite, Tailwind CSS, @tanstack/react-query, react-router-dom, axios, recharts, vitest, @testing-library/react

---

## File Map

```
frontend/
├── package.json
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
├── index.html
├── src/
│   ├── main.jsx
│   ├── App.jsx
│   ├── api/
│   │   └── fpl.js             # All API calls to Django
│   ├── hooks/
│   │   └── useTeamId.js       # localStorage Team ID hook
│   ├── components/
│   │   ├── Nav.jsx
│   │   ├── FDRChip.jsx        # FDR 1–5 coloured badge
│   │   ├── ScoreCard.jsx      # Sub-score card with progress bar
│   │   └── PlayerRow.jsx      # Squad table row
│   └── pages/
│       ├── Home.jsx
│       ├── Dashboard.jsx
│       ├── PlayerDetail.jsx
│       ├── Transfers.jsx
│       ├── FixtureCalendar.jsx
│       └── GameweekSummary.jsx
```

---

## Task 9: React Project Setup + Shared Components

**Files:**
- Create: all files listed above

- [ ] **Step 1: Scaffold Vite React project**

```bash
cd /Users/bjarnianton/Projects/Fantasy
npm create vite@latest frontend -- --template react
cd frontend
npm install
npm install react-router-dom @tanstack/react-query axios recharts
npm install -D tailwindcss postcss autoprefixer vitest @testing-library/react @testing-library/jest-dom jsdom
npx tailwindcss init -p
```

- [ ] **Step 2: Configure Tailwind — write `tailwind.config.js`**

```js
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        fpl: {
          purple: '#37003c',
          green: '#00ff87',
        },
        fdr: {
          1: '#257d4a',
          2: '#56c25c',
          3: '#e7c23a',
          4: '#e05e1b',
          5: '#a0120c',
        },
      },
    },
  },
  plugins: [],
}
```

- [ ] **Step 3: Configure Vite for tests — write `vite.config.js`**

```js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test-setup.js',
  },
  server: {
    proxy: {
      '/api': 'http://localhost:8000',
    },
  },
})
```

- [ ] **Step 4: Create test setup file**

```js
// src/test-setup.js
import '@testing-library/jest-dom'
```

- [ ] **Step 5: Add CSS entry in `src/index.css`**

```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

- [ ] **Step 6: Write `src/api/fpl.js`**

```js
import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
})

export const getTeam = (fplId) => api.get(`/team/${fplId}/`).then(r => r.data)
export const getTeamRating = (fplId) => api.get(`/team/${fplId}/rating/`).then(r => r.data)
export const getTransfers = (fplId) => api.get(`/team/${fplId}/transfers/`).then(r => r.data)
export const getPlayer = (id) => api.get(`/player/${id}/`).then(r => r.data)
export const getFixtures = () => api.get('/fixtures/').then(r => r.data)
export const getGameweek = (fplId) => api.get(`/gameweek/${fplId}/`).then(r => r.data)
```

- [ ] **Step 7: Write `src/hooks/useTeamId.js`**

```js
import { useState } from 'react'

const KEY = 'fpl_team_id'

export function useTeamId() {
  const [teamId, setTeamIdState] = useState(() => localStorage.getItem(KEY) || '')

  function setTeamId(id) {
    localStorage.setItem(KEY, id)
    setTeamIdState(id)
  }

  function clearTeamId() {
    localStorage.removeItem(KEY)
    setTeamIdState('')
  }

  return { teamId, setTeamId, clearTeamId }
}
```

- [ ] **Step 8: Write `src/components/FDRChip.jsx`**

```jsx
const FDR_CLASSES = {
  1: 'bg-[#257d4a] text-white',
  2: 'bg-[#56c25c] text-white',
  3: 'bg-[#e7c23a] text-gray-800',
  4: 'bg-[#e05e1b] text-white',
  5: 'bg-[#a0120c] text-white',
}

export function FDRChip({ fdr, opponent, venue }) {
  if (fdr === null || fdr === undefined) {
    return (
      <span className="inline-flex flex-col items-center rounded px-1.5 py-0.5 text-xs font-bold bg-gray-200 text-gray-500">
        <span>-</span>
        {opponent && <span className="text-[0.6rem]">BGW</span>}
      </span>
    )
  }

  const classes = FDR_CLASSES[fdr] || FDR_CLASSES[3]
  return (
    <span className={`inline-flex flex-col items-center rounded px-1.5 py-0.5 text-xs font-bold ${classes}`}>
      <span>{fdr}</span>
      {opponent && (
        <span className="text-[0.6rem] opacity-85">
          {opponent}{venue ? `(${venue})` : ''}
        </span>
      )}
    </span>
  )
}
```

- [ ] **Step 9: Write `src/components/ScoreCard.jsx`**

```jsx
function scoreColor(score) {
  if (score >= 80) return 'text-green-500'
  if (score >= 60) return 'text-amber-500'
  return 'text-red-500'
}

function barColor(score) {
  if (score >= 80) return 'bg-[#00ff87]'
  if (score >= 60) return 'bg-amber-400'
  return 'bg-red-400'
}

export function ScoreCard({ label, score, explanation }) {
  const rounded = Math.round(score)
  return (
    <div className="bg-white border border-gray-200 rounded-lg p-3 text-center">
      <div className={`text-xl font-bold ${scoreColor(score)}`}>{rounded}</div>
      <div className="text-xs text-gray-400 uppercase tracking-wide mt-0.5">{label}</div>
      <div className="mt-1.5 h-1 bg-gray-100 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all ${barColor(score)}`}
          style={{ width: `${rounded}%` }}
        />
      </div>
      {explanation && (
        <div className="mt-1 text-xs text-gray-500 leading-tight">{explanation}</div>
      )}
    </div>
  )
}
```

- [ ] **Step 10: Write `src/components/Nav.jsx`**

```jsx
import { NavLink } from 'react-router-dom'

const links = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/transfers', label: 'Transfers' },
  { to: '/fixtures', label: 'Fixtures' },
  { to: '/gameweek', label: 'Gameweek' },
]

export function Nav({ gameweek, onChangeTeam }) {
  return (
    <nav className="bg-[#37003c] px-4 py-3 flex items-center justify-between">
      <div className="flex items-center gap-6">
        <span className="text-[#00ff87] font-bold tracking-widest text-sm">
          FPL ANALYTICS
        </span>
        <div className="hidden sm:flex gap-5">
          {links.map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `text-sm transition-colors ${
                  isActive
                    ? 'text-white border-b-2 border-[#00ff87] pb-0.5'
                    : 'text-white/55 hover:text-white/80'
                }`
              }
            >
              {label}
            </NavLink>
          ))}
        </div>
      </div>
      <div className="flex items-center gap-3">
        {gameweek && (
          <span className="text-[#00ff87] text-sm">GW {gameweek}</span>
        )}
        <button
          onClick={onChangeTeam}
          className="text-white/50 text-xs hover:text-white/80 transition-colors"
        >
          Change team
        </button>
      </div>
    </nav>
  )
}
```

- [ ] **Step 11: Write `src/App.jsx`**

```jsx
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useTeamId } from './hooks/useTeamId'
import { Home } from './pages/Home'
import { Dashboard } from './pages/Dashboard'
import { PlayerDetail } from './pages/PlayerDetail'
import { Transfers } from './pages/Transfers'
import { FixtureCalendar } from './pages/FixtureCalendar'
import { GameweekSummary } from './pages/GameweekSummary'

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 5 * 60 * 1000 } },
})

function AppRoutes() {
  const { teamId } = useTeamId()
  if (!teamId) return <Routes><Route path="*" element={<Home />} /></Routes>
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/player/:id" element={<PlayerDetail />} />
      <Route path="/transfers" element={<Transfers />} />
      <Route path="/fixtures" element={<FixtureCalendar />} />
      <Route path="/gameweek" element={<GameweekSummary />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </QueryClientProvider>
  )
}
```

- [ ] **Step 12: Write `src/main.jsx`**

```jsx
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
```

- [ ] **Step 13: Write component tests**

```js
// src/components/FDRChip.test.jsx
import { render, screen } from '@testing-library/react'
import { FDRChip } from './FDRChip'

test('renders FDR number', () => {
  render(<FDRChip fdr={2} opponent="BRE" venue="H" />)
  expect(screen.getByText('2')).toBeInTheDocument()
  expect(screen.getByText('BRE(H)')).toBeInTheDocument()
})

test('renders blank chip when fdr is null', () => {
  render(<FDRChip fdr={null} opponent="BGW" />)
  expect(screen.getByText('-')).toBeInTheDocument()
})
```

```js
// src/components/ScoreCard.test.jsx
import { render, screen } from '@testing-library/react'
import { ScoreCard } from './ScoreCard'

test('renders score and label', () => {
  render(<ScoreCard label="Fixture" score={78} />)
  expect(screen.getByText('78')).toBeInTheDocument()
  expect(screen.getByText('Fixture')).toBeInTheDocument()
})
```

- [ ] **Step 14: Run component tests**

```bash
cd /Users/bjarnianton/Projects/Fantasy/frontend
npx vitest run
```

Expected: `2 passed`

- [ ] **Step 15: Confirm dev server starts**

```bash
npm run dev
```

Expected: `VITE ready in Xms — Local: http://localhost:5173/`

- [ ] **Step 16: Commit**

```bash
cd /Users/bjarnianton/Projects/Fantasy
git add frontend/
git commit -m "feat: react project scaffold, shared components, api client"
```

---

## Task 10: Home Page

**Files:**
- Create: `frontend/src/pages/Home.jsx`

- [ ] **Step 1: Write the test**

```js
// frontend/src/pages/Home.test.jsx
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { Home } from './Home'

const mockSetTeamId = vi.fn()
vi.mock('../hooks/useTeamId', () => ({
  useTeamId: () => ({ teamId: '', setTeamId: mockSetTeamId, clearTeamId: vi.fn() }),
}))

test('renders team ID input and submit button', () => {
  render(<MemoryRouter><Home /></MemoryRouter>)
  expect(screen.getByPlaceholderText(/team id/i)).toBeInTheDocument()
  expect(screen.getByRole('button', { name: /analyse/i })).toBeInTheDocument()
})

test('calls setTeamId on submit', () => {
  render(<MemoryRouter><Home /></MemoryRouter>)
  fireEvent.change(screen.getByPlaceholderText(/team id/i), { target: { value: '123456' } })
  fireEvent.click(screen.getByRole('button', { name: /analyse/i }))
  expect(mockSetTeamId).toHaveBeenCalledWith('123456')
})
```

- [ ] **Step 2: Run test to confirm failure**

```bash
npx vitest run src/pages/Home.test.jsx
```

Expected: `FAIL — cannot find module './Home'`

- [ ] **Step 3: Write `src/pages/Home.jsx`**

```jsx
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTeamId } from '../hooks/useTeamId'

export function Home() {
  const [input, setInput] = useState('')
  const { setTeamId } = useTeamId()
  const navigate = useNavigate()

  function handleSubmit(e) {
    e.preventDefault()
    if (!input.trim()) return
    setTeamId(input.trim())
    navigate('/dashboard')
  }

  return (
    <div className="min-h-screen bg-[#37003c] flex items-center justify-center px-4">
      <div className="w-full max-w-md text-center">
        <h1 className="text-[#00ff87] text-4xl font-bold tracking-widest mb-2">
          FPL ANALYTICS
        </h1>
        <p className="text-white/60 mb-10 text-sm">
          Data-driven insights for your Fantasy Premier League team
        </p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <input
            type="text"
            inputMode="numeric"
            placeholder="Enter your Team ID"
            value={input}
            onChange={e => setInput(e.target.value)}
            className="w-full px-4 py-3 rounded-lg text-gray-900 text-center text-lg font-medium
                       focus:outline-none focus:ring-2 focus:ring-[#00ff87]"
          />
          <button
            type="submit"
            className="w-full bg-[#00ff87] text-[#37003c] font-bold py-3 rounded-lg
                       text-lg hover:bg-[#00e87a] transition-colors"
          >
            Analyse My Team
          </button>
        </form>

        <p className="text-white/40 text-xs mt-6">
          Find your Team ID in the FPL app under Points → the number in the URL
        </p>
      </div>
    </div>
  )
}
```

- [ ] **Step 4: Run test**

```bash
npx vitest run src/pages/Home.test.jsx
```

Expected: `2 passed`

- [ ] **Step 5: Commit**

```bash
cd /Users/bjarnianton/Projects/Fantasy
git add frontend/
git commit -m "feat: home page with team id input"
```

---

## Task 11: Team Dashboard

**Files:**
- Create: `frontend/src/pages/Dashboard.jsx`
- Create: `frontend/src/components/PlayerRow.jsx`

- [ ] **Step 1: Write `src/components/PlayerRow.jsx`**

```jsx
import { useNavigate } from 'react-router-dom'
import { FDRChip } from './FDRChip'

const POSITION_LABEL = { 1: 'GK', 2: 'DEF', 3: 'MID', 4: 'FWD' }

function scoreColor(score) {
  if (score >= 80) return 'text-green-500'
  if (score >= 60) return 'text-amber-500'
  return 'text-red-500'
}

export function PlayerRow({ player }) {
  const navigate = useNavigate()
  const fdrs = player.next_fixtures || []

  return (
    <tr
      className="border-b border-gray-100 hover:bg-gray-50 cursor-pointer transition-colors"
      onClick={() => navigate(`/player/${player.id}`)}
    >
      <td className="px-3 py-2">
        <div className="flex items-center gap-2">
          <span className="text-[0.6rem] bg-[#37003c] text-[#00ff87] rounded px-1 py-0.5 font-medium">
            {POSITION_LABEL[player.position]}
          </span>
          <span className="font-semibold text-sm text-gray-900">{player.web_name}</span>
          <span className="text-xs text-gray-400">{player.team_short}</span>
          {player.multiplier === 2 && (
            <span className="text-[0.6rem] bg-[#00ff87] text-[#37003c] rounded px-1 font-bold">C</span>
          )}
          {player.multiplier === 3 && (
            <span className="text-[0.6rem] bg-[#00ff87] text-[#37003c] rounded px-1 font-bold">TC</span>
          )}
        </div>
      </td>
      <td className="px-2 py-2 text-center text-xs text-gray-700">£{player.now_cost?.toFixed(1)}m</td>
      <td className="px-2 py-2 text-center text-xs text-gray-700">{player.form?.toFixed(1)}</td>
      <td className="px-2 py-2 text-center text-xs text-gray-700">{player.total_points}</td>
      <td className="px-2 py-2">
        <div className="flex gap-1 justify-center">
          {fdrs.slice(0, 3).map((fdr, i) => {
            if (fdr === null) return <FDRChip key={i} fdr={null} />
            if (Array.isArray(fdr)) return <FDRChip key={i} fdr={fdr[0]} />
            return <FDRChip key={i} fdr={fdr} />
          })}
        </div>
      </td>
      <td className={`px-3 py-2 text-center text-sm font-bold ${scoreColor(player.player_score)}`}>
        {Math.round(player.player_score)}
      </td>
    </tr>
  )
}
```

- [ ] **Step 2: Write `src/pages/Dashboard.jsx`**

```jsx
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { useTeamId } from '../hooks/useTeamId'
import { getTeam, getTeamRating } from '../api/fpl'
import { Nav } from '../components/Nav'
import { ScoreCard } from '../components/ScoreCard'
import { PlayerRow } from '../components/PlayerRow'

const SCORE_LABELS = [
  { key: 'fixture', label: 'Fixture' },
  { key: 'form', label: 'Form' },
  { key: 'value', label: 'Value' },
  { key: 'balance', label: 'Balance' },
  { key: 'captaincy', label: 'Captaincy' },
]

export function Dashboard() {
  const { teamId, clearTeamId } = useTeamId()
  const navigate = useNavigate()

  const { data: team, isLoading: teamLoading, error: teamError } = useQuery({
    queryKey: ['team', teamId],
    queryFn: () => getTeam(teamId),
  })

  const { data: rating, isLoading: ratingLoading } = useQuery({
    queryKey: ['rating', teamId],
    queryFn: () => getTeamRating(teamId),
  })

  function handleChangeTeam() {
    clearTeamId()
    navigate('/')
  }

  if (teamLoading || ratingLoading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Nav onChangeTeam={handleChangeTeam} />
        <div className="flex items-center justify-center h-64">
          <div className="text-gray-400">Loading your team...</div>
        </div>
      </div>
    )
  }

  if (teamError) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Nav onChangeTeam={handleChangeTeam} />
        <div className="flex flex-col items-center justify-center h-64 gap-3">
          <div className="text-red-500">Could not load team. Check your Team ID.</div>
          <button onClick={handleChangeTeam} className="text-[#37003c] underline text-sm">
            Try a different ID
          </button>
        </div>
      </div>
    )
  }

  const starters = team?.players?.filter(p => !p.is_sub) || []
  const bench = team?.players?.filter(p => p.is_sub) || []

  return (
    <div className="min-h-screen bg-gray-50">
      <Nav gameweek={team?.gameweek} onChangeTeam={handleChangeTeam} />

      <div className="max-w-5xl mx-auto px-4 py-6 space-y-5">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-[#37003c]">{team?.team_name}</h1>
            <p className="text-sm text-gray-400">
              Overall Rank: {team?.overall_rank?.toLocaleString()}
            </p>
          </div>
          {rating && (
            <div className="bg-[#37003c] rounded-xl px-6 py-3 text-center">
              <div className="text-3xl font-bold text-[#00ff87] leading-none">
                {Math.round(rating.team_rating)}
              </div>
              <div className="text-[0.65rem] text-white/60 uppercase tracking-wider mt-0.5">
                Team Rating
              </div>
            </div>
          )}
        </div>

        {/* Sub-scores */}
        {rating?.breakdown && (
          <div className="grid grid-cols-5 gap-2">
            {SCORE_LABELS.map(({ key, label }) => (
              <ScoreCard
                key={key}
                label={label}
                score={rating.breakdown[key]}
              />
            ))}
          </div>
        )}

        {/* FDR Legend */}
        <div className="flex items-center gap-2 text-xs flex-wrap">
          <span className="text-gray-400 uppercase tracking-wide">FDR:</span>
          {[1, 2, 3, 4, 5].map(n => (
            <span
              key={n}
              className="rounded px-2 py-0.5 font-bold text-xs"
              style={{
                background: ['#257d4a','#56c25c','#e7c23a','#e05e1b','#a0120c'][n-1],
                color: n === 3 ? '#333' : '#fff',
              }}
            >
              {n} {['Very Easy','Easy','Medium','Hard','Very Hard'][n-1]}
            </span>
          ))}
        </div>

        {/* Squad table */}
        <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#37003c] text-white/60 text-[0.68rem] uppercase tracking-wide">
                <th className="text-left px-3 py-2">Player</th>
                <th className="px-2 py-2">Price</th>
                <th className="px-2 py-2">Form</th>
                <th className="px-2 py-2">Pts</th>
                <th className="px-2 py-2">Next 3 FDR</th>
                <th className="px-3 py-2">Score</th>
              </tr>
            </thead>
            <tbody>
              {starters.map(p => <PlayerRow key={p.id} player={p} />)}
              <tr>
                <td colSpan={6} className="px-3 py-1 bg-gray-100 text-[0.68rem] text-gray-400 uppercase tracking-wide">
                  Bench
                </td>
              </tr>
              {bench.map(p => (
                <tr key={p.id} className="border-b border-gray-100 opacity-60">
                  <td colSpan={6}><PlayerRow player={p} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Start dev server and verify dashboard renders with real data**

```bash
# In terminal 1 — backend
cd /Users/bjarnianton/Projects/Fantasy/backend
source venv/bin/activate && python manage.py runserver

# In terminal 2 — frontend
cd /Users/bjarnianton/Projects/Fantasy/frontend
npm run dev
```

Open http://localhost:5173, enter your Team ID, verify the dashboard loads with ratings and squad table.

- [ ] **Step 4: Commit**

```bash
cd /Users/bjarnianton/Projects/Fantasy
git add frontend/
git commit -m "feat: team dashboard with rating sub-scores and squad table"
```

---

## Task 12: Player Detail Page

**Files:**
- Create: `frontend/src/pages/PlayerDetail.jsx`

- [ ] **Step 1: Write `src/pages/PlayerDetail.jsx`**

```jsx
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import { useTeamId } from '../hooks/useTeamId'
import { getPlayer } from '../api/fpl'
import { Nav } from '../components/Nav'
import { FDRChip } from '../components/FDRChip'

const POSITION_LABEL = { 1: 'GK', 2: 'DEF', 3: 'MID', 4: 'FWD' }

export function PlayerDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { clearTeamId } = useTeamId()

  const { data: player, isLoading, error } = useQuery({
    queryKey: ['player', id],
    queryFn: () => getPlayer(id),
  })

  if (isLoading) return (
    <div className="min-h-screen bg-gray-50">
      <Nav onChangeTeam={() => { clearTeamId(); navigate('/') }} />
      <div className="flex items-center justify-center h-64 text-gray-400">Loading...</div>
    </div>
  )

  if (error || !player) return (
    <div className="min-h-screen bg-gray-50">
      <Nav onChangeTeam={() => { clearTeamId(); navigate('/') }} />
      <div className="flex items-center justify-center h-64 text-red-400">Player not found.</div>
    </div>
  )

  const chartData = (player.history || []).map(h => ({
    gw: h.gameweek,
    pts: h.total_points,
  }))

  return (
    <div className="min-h-screen bg-gray-50">
      <Nav onChangeTeam={() => { clearTeamId(); navigate('/') }} />

      <div className="max-w-3xl mx-auto px-4 py-6 space-y-5">

        {/* Back */}
        <button onClick={() => navigate(-1)} className="text-sm text-[#37003c] hover:underline">
          ← Back
        </button>

        {/* Player header */}
        <div className="bg-[#37003c] rounded-xl p-5 text-white">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-xs opacity-60 uppercase tracking-wide mb-1">
                {POSITION_LABEL[player.position]} · {player.team}
              </div>
              <h1 className="text-2xl font-bold">
                {player.first_name} {player.second_name}
              </h1>
              <div className="text-[#00ff87] text-lg font-semibold mt-1">
                £{player.now_cost?.toFixed(1)}m
              </div>
            </div>
            <div className="text-right">
              <div className="text-3xl font-bold text-[#00ff87]">{player.total_points}</div>
              <div className="text-xs opacity-60">Total pts</div>
            </div>
          </div>
        </div>

        {/* Key stats */}
        <div className="grid grid-cols-4 gap-3">
          {[
            { label: 'Goals', value: player.goals_scored },
            { label: 'Assists', value: player.assists },
            { label: 'Clean Sheets', value: player.clean_sheets },
            { label: 'Bonus', value: player.bonus },
            { label: 'ICT Index', value: player.ict_index?.toFixed(1) },
            { label: 'Owned by', value: `${player.selected_by_percent?.toFixed(1)}%` },
            { label: 'Home avg', value: `${player.home_avg_points} pts` },
            { label: 'Away avg', value: `${player.away_avg_points} pts` },
          ].map(({ label, value }) => (
            <div key={label} className="bg-white border border-gray-200 rounded-lg p-3 text-center">
              <div className="text-lg font-bold text-[#37003c]">{value}</div>
              <div className="text-xs text-gray-400">{label}</div>
            </div>
          ))}
        </div>

        {/* Defensive stats for GK/DEF */}
        {(player.position === 1 || player.position === 2) && (
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: 'Goals Conceded', value: player.goals_conceded },
              { label: 'Saves', value: player.saves },
              { label: 'Yellow Cards', value: player.yellow_cards },
            ].map(({ label, value }) => (
              <div key={label} className="bg-white border border-gray-200 rounded-lg p-3 text-center">
                <div className="text-lg font-bold text-[#37003c]">{value}</div>
                <div className="text-xs text-gray-400">{label}</div>
              </div>
            ))}
          </div>
        )}

        {/* Next 5 fixtures */}
        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <h2 className="text-sm font-semibold text-[#37003c] mb-3 uppercase tracking-wide">
            Next 5 Fixtures
          </h2>
          <div className="flex gap-2">
            {(player.next_fixtures || []).map((fdr, i) => {
              if (fdr === null) return <FDRChip key={i} fdr={null} />
              if (Array.isArray(fdr)) return fdr.map((f, j) => <FDRChip key={`${i}-${j}`} fdr={f} />)
              return <FDRChip key={i} fdr={fdr} />
            })}
          </div>
        </div>

        {/* Points trend chart */}
        {chartData.length > 0 && (
          <div className="bg-white border border-gray-200 rounded-lg p-4">
            <h2 className="text-sm font-semibold text-[#37003c] mb-4 uppercase tracking-wide">
              Points This Season
            </h2>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={chartData}>
                <XAxis dataKey="gw" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="pts"
                  stroke="#37003c"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Click a player in the dashboard and verify the detail page loads**

Open http://localhost:5173/dashboard, click any player, verify the detail page shows stats and chart.

- [ ] **Step 3: Commit**

```bash
cd /Users/bjarnianton/Projects/Fantasy
git add frontend/
git commit -m "feat: player detail page with stats, chart, and next fixtures"
```

---

## Task 13: Transfer Recommender Page

**Files:**
- Create: `frontend/src/pages/Transfers.jsx`

- [ ] **Step 1: Write `src/pages/Transfers.jsx`**

```jsx
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { useTeamId } from '../hooks/useTeamId'
import { getTransfers } from '../api/fpl'
import { Nav } from '../components/Nav'
import { FDRChip } from '../components/FDRChip'

function scoreColor(score) {
  if (score >= 80) return 'text-green-500'
  if (score >= 60) return 'text-amber-500'
  return 'text-red-500'
}

export function Transfers() {
  const { teamId, clearTeamId } = useTeamId()
  const navigate = useNavigate()

  const { data, isLoading, error } = useQuery({
    queryKey: ['transfers', teamId],
    queryFn: () => getTransfers(teamId),
  })

  if (isLoading) return (
    <div className="min-h-screen bg-gray-50">
      <Nav onChangeTeam={() => { clearTeamId(); navigate('/') }} />
      <div className="flex items-center justify-center h-64 text-gray-400">
        Analysing your squad...
      </div>
    </div>
  )

  if (error) return (
    <div className="min-h-screen bg-gray-50">
      <Nav onChangeTeam={() => { clearTeamId(); navigate('/') }} />
      <div className="flex items-center justify-center h-64 text-red-400">
        Failed to load transfer suggestions.
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-gray-50">
      <Nav onChangeTeam={() => { clearTeamId(); navigate('/') }} />

      <div className="max-w-4xl mx-auto px-4 py-6 space-y-5">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-[#37003c]">Transfer Suggestions</h1>
          <span className="text-sm text-gray-500">
            ITB: £{data?.itb?.toFixed(1)}m
          </span>
        </div>

        {(data?.suggestions || []).map((suggestion, i) => (
          <div key={i} className="bg-white border border-red-200 rounded-xl overflow-hidden">
            {/* Sell header */}
            <div className="bg-red-50 border-b border-red-200 px-4 py-3 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="bg-red-500 text-white text-xs font-bold rounded px-2 py-0.5">
                  SELL
                </span>
                <div>
                  <span className="font-semibold text-gray-900">{suggestion.sell.web_name}</span>
                  <span className="text-xs text-gray-400 ml-2">
                    {suggestion.sell.team_short} · £{(suggestion.sell.now_cost / 10).toFixed(1)}m
                  </span>
                </div>
              </div>
              <div className="text-right">
                <div className={`text-sm font-bold ${scoreColor(suggestion.sell.player_score)}`}>
                  Score: {Math.round(suggestion.sell.player_score)}/100
                </div>
              </div>
            </div>

            {/* Replacements */}
            <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-gray-100">
              {suggestion.replacements.map((rep, j) => (
                <div
                  key={j}
                  className="p-4 cursor-pointer hover:bg-gray-50 transition-colors"
                  onClick={() => navigate(`/player/${rep.id}`)}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <div className="font-semibold text-gray-900">{rep.web_name}</div>
                      <div className="text-xs text-gray-400">
                        {rep.team_short} · £{(rep.now_cost / 10).toFixed(1)}m
                      </div>
                    </div>
                    <div
                      className={`rounded-lg px-2 py-1 text-sm font-bold text-white ${
                        rep.player_score >= 80 ? 'bg-green-500' : 'bg-amber-500'
                      }`}
                    >
                      {Math.round(rep.player_score)}
                    </div>
                  </div>

                  <div className="flex gap-1 mb-2">
                    {(rep.next_fixtures || []).slice(0, 3).map((fdr, k) => (
                      fdr === null
                        ? <FDRChip key={k} fdr={null} />
                        : Array.isArray(fdr)
                          ? <FDRChip key={k} fdr={fdr[0]} />
                          : <FDRChip key={k} fdr={fdr} />
                    ))}
                  </div>

                  <div className="text-xs text-gray-400">
                    Form: {rep.form?.toFixed(1)} ·{' '}
                    Save: £{((suggestion.sell.now_cost + (data?.itb || 0) * 10 - rep.now_cost) / 10).toFixed(1)}m
                  </div>

                  <div className="flex gap-2 mt-1.5">
                    {j === 0 && (
                      <span className="text-[0.68rem] text-green-600 font-semibold">★ Top pick</span>
                    )}
                    {rep.is_differential && (
                      <span className="text-[0.68rem] text-indigo-500 font-semibold">
                        ◆ Differential ({rep.selected_by_percent?.toFixed(1)}% own)
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Verify in browser**

Open http://localhost:5173/transfers — confirm 3 transfer suggestions appear with replacements, FDR chips, and top pick tags.

- [ ] **Step 3: Commit**

```bash
cd /Users/bjarnianton/Projects/Fantasy
git add frontend/
git commit -m "feat: transfer recommender page"
```

---

## Task 14: Fixture Calendar Page

**Files:**
- Create: `frontend/src/pages/FixtureCalendar.jsx`

- [ ] **Step 1: Write `src/pages/FixtureCalendar.jsx`**

```jsx
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { useTeamId } from '../hooks/useTeamId'
import { getFixtures } from '../api/fpl'
import { Nav } from '../components/Nav'

const FDR_BG = {
  1: { background: '#257d4a', color: '#fff' },
  2: { background: '#56c25c', color: '#fff' },
  3: { background: '#e7c23a', color: '#333' },
  4: { background: '#e05e1b', color: '#fff' },
  5: { background: '#a0120c', color: '#fff' },
}

function FixtureCell({ entry }) {
  if (!entry) return <td className="px-1 py-1 text-center" />

  if (entry.blank) {
    return (
      <td className="px-1 py-1 text-center">
        <span className="text-xs text-gray-300">-</span>
      </td>
    )
  }

  if (entry.double && entry.matches) {
    return (
      <td className="px-1 py-1 text-center">
        <div className="flex flex-col gap-0.5 items-center">
          {entry.matches.map((m, i) => (
            <span
              key={i}
              className="rounded text-[0.65rem] font-bold px-1 py-0.5 leading-tight"
              style={FDR_BG[m.fdr] || FDR_BG[3]}
            >
              {m.fdr}
              <span className="text-[0.55rem] ml-0.5 opacity-80">
                {m.opponent}({m.venue})
              </span>
            </span>
          ))}
        </div>
      </td>
    )
  }

  return (
    <td className="px-1 py-1 text-center">
      <span
        className="rounded text-[0.65rem] font-bold px-1.5 py-0.5"
        style={FDR_BG[entry.fdr] || FDR_BG[3]}
      >
        {entry.fdr}
        <span className="text-[0.55rem] ml-0.5 opacity-80">
          {entry.opponent}({entry.venue})
        </span>
      </span>
    </td>
  )
}

export function FixtureCalendar() {
  const { clearTeamId } = useTeamId()
  const navigate = useNavigate()
  const [posFilter, setPosFilter] = useState('all')

  const { data, isLoading, error } = useQuery({
    queryKey: ['fixtures'],
    queryFn: getFixtures,
  })

  if (isLoading) return (
    <div className="min-h-screen bg-gray-50">
      <Nav onChangeTeam={() => { clearTeamId(); navigate('/') }} />
      <div className="flex items-center justify-center h-64 text-gray-400">
        Loading fixtures...
      </div>
    </div>
  )

  if (error) return (
    <div className="min-h-screen bg-gray-50">
      <Nav onChangeTeam={() => { clearTeamId(); navigate('/') }} />
      <div className="flex items-center justify-center h-64 text-red-400">
        Failed to load fixtures.
      </div>
    </div>
  )

  const { gameweeks = [], clubs = [] } = data || {}

  // Detect blanks and doubles for callout banners
  const blanks = []
  const doubles = []
  clubs.forEach(club => {
    club.gameweeks.forEach((entry, i) => {
      const gw = gameweeks[i]
      if (!gw) return
      if (entry?.blank) blanks.push({ gw: gw.name, club: club.short_name })
      if (entry?.double) doubles.push({ gw: gw.name, club: club.short_name })
    })
  })

  const uniqueBlankGWs = [...new Set(blanks.map(b => b.gw))]
  const uniqueDoubleGWs = [...new Set(doubles.map(d => d.gw))]

  return (
    <div className="min-h-screen bg-gray-50">
      <Nav onChangeTeam={() => { clearTeamId(); navigate('/') }} />

      <div className="max-w-full px-4 py-6 space-y-4">
        <h1 className="text-xl font-bold text-[#37003c]">Fixture Difficulty Calendar</h1>

        {/* Filters + legend */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs text-gray-400 uppercase tracking-wide">Filter:</span>
          {['all', 'GK', 'DEF', 'MID', 'FWD'].map(pos => (
            <button
              key={pos}
              onClick={() => setPosFilter(pos)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                posFilter === pos
                  ? 'bg-[#37003c] text-[#00ff87]'
                  : 'bg-white border border-gray-200 text-gray-700 hover:border-gray-400'
              }`}
            >
              {pos === 'all' ? 'All' : pos}
            </button>
          ))}
          <div className="ml-auto flex gap-1.5 items-center">
            {[1, 2, 3, 4, 5].map(n => (
              <span
                key={n}
                className="rounded text-[0.65rem] font-bold px-1.5 py-0.5"
                style={FDR_BG[n]}
              >
                {n}
              </span>
            ))}
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#37003c]">
                <th className="text-left px-3 py-2 text-white/60 text-xs uppercase tracking-wide font-medium min-w-[90px]">
                  Club
                </th>
                {gameweeks.map(gw => (
                  <th key={gw.id} className="px-1 py-2 text-white/60 text-xs text-center min-w-[70px]">
                    {gw.name.replace('Gameweek ', 'GW')}
                  </th>
                ))}
                <th className="px-3 py-2 text-[#00ff87] text-xs text-center font-semibold">Avg</th>
              </tr>
            </thead>
            <tbody>
              {clubs.map((club, i) => (
                <tr
                  key={club.id}
                  className={`border-t border-gray-100 ${i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}
                >
                  <td className="px-3 py-1.5 font-semibold text-[#37003c] text-sm">
                    {club.short_name}
                  </td>
                  {club.gameweeks.map((entry, j) => (
                    <FixtureCell key={j} entry={entry} />
                  ))}
                  <td className="px-3 py-1.5 text-center font-bold text-xs">
                    <span className={
                      club.avg_fdr <= 2.5 ? 'text-green-500' :
                      club.avg_fdr <= 3.5 ? 'text-amber-500' : 'text-red-500'
                    }>
                      {club.avg_fdr?.toFixed(1)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Callout banners */}
        <div className="flex gap-3 flex-wrap">
          {uniqueBlankGWs.map(gw => (
            <div key={gw} className="bg-amber-50 border border-amber-300 rounded-lg px-4 py-2 text-sm text-amber-800">
              <strong>⚠️ Blank {gw}:</strong>{' '}
              {blanks.filter(b => b.gw === gw).map(b => b.club).join(', ')} have no fixture
            </div>
          ))}
          {uniqueDoubleGWs.map(gw => (
            <div key={gw} className="bg-blue-50 border border-blue-300 rounded-lg px-4 py-2 text-sm text-blue-800">
              <strong>⚡ Double {gw}:</strong>{' '}
              {doubles.filter(d => d.gw === gw).map(d => d.club).join(', ')} play twice
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Verify in browser**

Open http://localhost:5173/fixtures — confirm the calendar table renders with all clubs, FDR chips, average column, and any blank/double callouts.

- [ ] **Step 3: Commit**

```bash
cd /Users/bjarnianton/Projects/Fantasy
git add frontend/
git commit -m "feat: fixture difficulty calendar with blank/double GW callouts"
```

---

## Task 15: Gameweek Summary Page

**Files:**
- Create: `frontend/src/pages/GameweekSummary.jsx`

- [ ] **Step 1: Write `src/pages/GameweekSummary.jsx`**

```jsx
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { useTeamId } from '../hooks/useTeamId'
import { getGameweek, getTeam } from '../api/fpl'
import { Nav } from '../components/Nav'

export function GameweekSummary() {
  const { teamId, clearTeamId } = useTeamId()
  const navigate = useNavigate()

  const { data: gw, isLoading: gwLoading } = useQuery({
    queryKey: ['gameweek', teamId],
    queryFn: () => getGameweek(teamId),
  })

  const { data: team, isLoading: teamLoading } = useQuery({
    queryKey: ['team', teamId],
    queryFn: () => getTeam(teamId),
  })

  const isLoading = gwLoading || teamLoading

  if (isLoading) return (
    <div className="min-h-screen bg-gray-50">
      <Nav onChangeTeam={() => { clearTeamId(); navigate('/') }} />
      <div className="flex items-center justify-center h-64 text-gray-400">Loading...</div>
    </div>
  )

  const starters = (team?.players || []).filter(p => !p.is_sub)
  const bench = (team?.players || []).filter(p => p.is_sub)

  const bestPlayer = starters.length
    ? starters.reduce((a, b) => a.total_points > b.total_points ? a : b)
    : null
  const worstPlayer = starters.length
    ? starters.reduce((a, b) => a.total_points < b.total_points ? a : b)
    : null
  const benchPts = gw?.points_on_bench || 0
  const captain = starters.find(p => p.multiplier === 2 || p.multiplier === 3)

  return (
    <div className="min-h-screen bg-gray-50">
      <Nav gameweek={gw?.gameweek} onChangeTeam={() => { clearTeamId(); navigate('/') }} />

      <div className="max-w-3xl mx-auto px-4 py-6 space-y-5">
        <h1 className="text-xl font-bold text-[#37003c]">
          {gw?.gameweek || 'Gameweek'} Summary
        </h1>

        {/* Score vs average */}
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-[#37003c] rounded-xl p-4 text-center col-span-1">
            <div className="text-3xl font-bold text-[#00ff87]">{gw?.gw_points || 0}</div>
            <div className="text-xs text-white/60 mt-1">Your Points</div>
          </div>
          <div className="bg-white border border-gray-200 rounded-xl p-4 text-center">
            <div className="text-3xl font-bold text-gray-700">{gw?.average_points || 0}</div>
            <div className="text-xs text-gray-400 mt-1">GW Average</div>
          </div>
          <div className="bg-white border border-gray-200 rounded-xl p-4 text-center">
            <div className="text-3xl font-bold text-gray-700">{gw?.highest_score || 0}</div>
            <div className="text-xs text-gray-400 mt-1">Highest Score</div>
          </div>
        </div>

        {/* Highlights */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {bestPlayer && (
            <div className="bg-white border border-green-200 rounded-xl p-4">
              <div className="text-xs text-green-600 font-semibold uppercase tracking-wide mb-1">
                Best Performer
              </div>
              <div className="font-bold text-gray-900">{bestPlayer.web_name}</div>
              <div className="text-sm text-gray-500">{bestPlayer.team_short}</div>
              <div className="text-2xl font-bold text-green-500 mt-1">
                {bestPlayer.total_points} pts
              </div>
            </div>
          )}
          {worstPlayer && (
            <div className="bg-white border border-red-100 rounded-xl p-4">
              <div className="text-xs text-red-400 font-semibold uppercase tracking-wide mb-1">
                Worst Performer
              </div>
              <div className="font-bold text-gray-900">{worstPlayer.web_name}</div>
              <div className="text-sm text-gray-500">{worstPlayer.team_short}</div>
              <div className="text-2xl font-bold text-red-400 mt-1">
                {worstPlayer.total_points} pts
              </div>
            </div>
          )}
          <div className="bg-white border border-amber-100 rounded-xl p-4">
            <div className="text-xs text-amber-500 font-semibold uppercase tracking-wide mb-1">
              Points on Bench
            </div>
            <div className="text-2xl font-bold text-amber-500 mt-1">{benchPts} pts</div>
            <div className="text-xs text-gray-400 mt-1">
              {bench.map(p => p.web_name).join(', ')}
            </div>
          </div>
        </div>

        {/* Captain comparison */}
        {captain && (
          <div className="bg-white border border-gray-200 rounded-xl p-4">
            <div className="text-sm font-semibold text-[#37003c] mb-3">Captain</div>
            <div className="flex items-center justify-between">
              <div>
                <div className="font-bold text-gray-900">{captain.web_name} (C)</div>
                <div className="text-sm text-gray-400">{captain.team_short}</div>
              </div>
              <div className="text-2xl font-bold text-[#37003c]">
                {captain.total_points * (captain.multiplier || 1)} pts
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Verify in browser**

Open http://localhost:5173/gameweek — confirm score vs average, best/worst performer, and bench points render correctly.

- [ ] **Step 3: Commit**

```bash
cd /Users/bjarnianton/Projects/Fantasy
git add frontend/
git commit -m "feat: gameweek summary page"
```

---

## Task 16: Mobile Responsiveness QA

- [ ] **Step 1: Open Chrome DevTools → toggle device toolbar → iPhone 14 Pro (390px)**

Walk through every page and check for:
- Nav: hamburger or collapsed state (the current Nav hides links on `sm:` — verify)
- Dashboard: 5 sub-score cards — verify they don't overflow at 390px (use `grid-cols-3` + `grid-cols-2` breakpoints if needed)
- Squad table: verify horizontal scroll works
- Fixture calendar: verify horizontal scroll on the table

- [ ] **Step 2: Fix any overflow issues in Dashboard sub-scores**

If the 5 score cards overflow on mobile, update the grid in `Dashboard.jsx`:

```jsx
// Replace the 5-col grid with responsive columns
<div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
```

- [ ] **Step 3: Add mobile nav links**

In `Nav.jsx`, add a mobile menu. Replace `hidden sm:flex` div with:

```jsx
{/* Desktop nav */}
<div className="hidden sm:flex gap-5">
  {links.map(({ to, label }) => (
    <NavLink key={to} to={to} className={({ isActive }) =>
      `text-sm transition-colors ${isActive ? 'text-white border-b-2 border-[#00ff87] pb-0.5' : 'text-white/55 hover:text-white/80'}`
    }>{label}</NavLink>
  ))}
</div>
{/* Mobile nav — horizontal scroll */}
<div className="flex sm:hidden gap-4 overflow-x-auto">
  {links.map(({ to, label }) => (
    <NavLink key={to} to={to} className={({ isActive }) =>
      `text-xs whitespace-nowrap transition-colors ${isActive ? 'text-white border-b-2 border-[#00ff87] pb-0.5' : 'text-white/55'}`
    }>{label}</NavLink>
  ))}
</div>
```

- [ ] **Step 4: Verify all pages on mobile**

Check each page at 390px width. Fix any layout issues found.

- [ ] **Step 5: Commit**

```bash
cd /Users/bjarnianton/Projects/Fantasy
git add frontend/
git commit -m "fix: mobile responsive layout for nav and dashboard"
```

---

## Task 17: Deployment

- [ ] **Step 1: Create `frontend/.env.production`**

```
VITE_API_URL=https://your-render-app.onrender.com/api
```

- [ ] **Step 2: Deploy Django backend to Render**

1. Push the `backend/` directory to a GitHub repo
2. Create a new Render Web Service pointing to the repo
3. Set environment variables: `SECRET_KEY`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT`, `CORS_ALLOWED_ORIGINS` (your Vercel URL)
4. Set build command: `pip install -r requirements.txt && python manage.py migrate`
5. Set start command: `gunicorn fplanalytics.wsgi`
6. Add `gunicorn` to `requirements.txt`

- [ ] **Step 3: Add Supabase PostgreSQL credentials to Render env vars**

Get connection details from Supabase Dashboard → Project Settings → Database.

- [ ] **Step 4: Create Render Cron Job**

In Render, create a Cron Job with:
- Command: `python manage.py sync_fpl`
- Schedule: `0 7 * * 2,4` (Tuesdays and Fridays at 7am UTC — after FPL deadline days)

- [ ] **Step 5: Deploy React frontend to Vercel**

```bash
cd /Users/bjarnianton/Projects/Fantasy/frontend
npm run build
```

Then connect the `frontend/` directory to Vercel via the Vercel dashboard or CLI:
```bash
npx vercel --prod
```

Set `VITE_API_URL` in Vercel's environment variables to your Render backend URL.

- [ ] **Step 6: Run `python manage.py sync_fpl` manually on Render**

From the Render shell, run the sync once to populate the DB before testing.

- [ ] **Step 7: Test the live deployment**

Open the Vercel URL, enter your real Team ID, verify all 6 pages work end-to-end.

- [ ] **Step 8: Add `.gitignore` entries**

```
# backend/
backend/venv/
backend/.env
backend/__pycache__/
backend/*.pyc

# frontend/
frontend/node_modules/
frontend/dist/
frontend/.env.local

# visual companion
.superpowers/
```

- [ ] **Step 9: Commit**

```bash
cd /Users/bjarnianton/Projects/Fantasy
git add .
git commit -m "chore: deployment config and gitignore"
```

---

*Frontend complete. The full FPL Analytics Platform is now deployed and ready to use.*
