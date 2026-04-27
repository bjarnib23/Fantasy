import { useState, useEffect } from 'react'
import { api } from '../api/client'
import type { Fixture, Gameweek } from '../api/client'
import FdrBadge from '../components/FdrBadge'

const FDR_COLORS: Record<number, string> = {
  1: '#257d4a', 2: '#56c25c', 3: '#e7c23a', 4: '#e05e1b', 5: '#a0120c',
}

export default function FixturesPage() {
  const [fixtures, setFixtures] = useState<Fixture[]>([])
  const [gameweeks, setGameweeks] = useState<Gameweek[]>([])
  const [selectedGw, setSelectedGw] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([api.getGameweeks(), api.getCurrentGameweek()])
      .then(([gws, current]) => {
        setGameweeks(gws)
        setSelectedGw(current.id)
      })
      .catch(() => api.getGameweeks().then(gws => { setGameweeks(gws); if (gws.length) setSelectedGw(gws[0].id) }))
  }, [])

  useEffect(() => {
    if (selectedGw === null) return
    setLoading(true)
    api.getFixtures(selectedGw)
      .then(setFixtures)
      .finally(() => setLoading(false))
  }, [selectedGw])

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-[#37003c] mb-6">Fixtures</h1>

      <div className="flex gap-1 flex-wrap mb-6">
        {gameweeks.map(gw => (
          <button
            key={gw.id}
            onClick={() => setSelectedGw(gw.id)}
            className={`px-3 py-1.5 rounded text-sm font-medium transition-colors ${
              selectedGw === gw.id
                ? 'bg-[#37003c] text-[#00ff87]'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            GW{gw.id}
          </button>
        ))}
      </div>

      {/* FDR legend */}
      <div className="flex items-center gap-2 mb-4 text-xs text-gray-500">
        <span className="font-medium">FDR:</span>
        {[1,2,3,4,5].map(n => (
          <span key={n} className="flex items-center gap-1">
            <span className="inline-block w-5 h-5 rounded text-white text-xs font-bold flex items-center justify-center" style={{ backgroundColor: FDR_COLORS[n] }}>{n}</span>
          </span>
        ))}
        <span className="ml-1">difficulty rating (1 = easiest, 5 = hardest)</span>
      </div>

      {loading ? (
        <p className="text-gray-500">Loading...</p>
      ) : (
        <div className="space-y-2">
          {fixtures.map(f => (
            <div key={f.id} className="bg-white rounded-xl shadow p-3 flex items-center gap-3">
              {/* Home team */}
              <div className="flex-1 flex items-center justify-end gap-2">
                <span className="font-semibold text-[#37003c] text-sm">{f.home_team_short}</span>
                <FdrBadge fdr={f.team_h_difficulty} color={FDR_COLORS[f.team_h_difficulty] ?? '#e7c23a'} />
              </div>

              {/* Middle */}
              <div className="text-center w-20">
                {f.finished && f.team_h_score != null ? (
                  <div className="text-lg font-black text-[#37003c]">
                    {f.team_h_score} – {f.team_a_score}
                  </div>
                ) : (
                  <>
                    <div className="text-xs text-gray-500 font-medium">
                      {f.kickoff_time
                        ? new Date(f.kickoff_time).toLocaleString('en-GB', { hour: '2-digit', minute: '2-digit' })
                        : 'TBC'}
                    </div>
                    <div className="text-xs text-gray-300">vs</div>
                    <div className="text-xs text-gray-400">
                      {f.kickoff_time
                        ? new Date(f.kickoff_time).toLocaleString('en-GB', { day: 'numeric', month: 'short' })
                        : ''}
                    </div>
                  </>
                )}
              </div>

              {/* Away team */}
              <div className="flex-1 flex items-center gap-2">
                <FdrBadge fdr={f.team_a_difficulty} color={FDR_COLORS[f.team_a_difficulty] ?? '#e7c23a'} />
                <span className="font-semibold text-[#37003c] text-sm">{f.away_team_short}</span>
              </div>
            </div>
          ))}
          {fixtures.length === 0 && <p className="text-gray-400">No fixtures for this gameweek.</p>}
        </div>
      )}
    </div>
  )
}
