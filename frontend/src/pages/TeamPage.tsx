import { useState, useEffect } from 'react'
import { api } from '../api/client'
import type { TeamResponse } from '../api/client'
import { useTeamId } from '../hooks/useTeamId'
import RatingBar from '../components/RatingBar'

const POSITION_LABEL: Record<number, string> = { 1: 'GK', 2: 'DEF', 3: 'MID', 4: 'FWD' }
const COMPONENT_COLORS: Record<string, string> = {
  fixture: 'bg-blue-500',
  form: 'bg-[#00ff87]',
  value: 'bg-yellow-400',
  balance: 'bg-purple-500',
  captaincy: 'bg-red-400',
}

export default function TeamPage() {
  const { teamId, setTeamId } = useTeamId()
  const [input, setInput] = useState(teamId ? String(teamId) : '')
  const [data, setData] = useState<TeamResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (teamId) fetchTeam(teamId)
  }, [])

  async function fetchTeam(id: number) {
    setLoading(true)
    setError(null)
    try {
      const result = await api.getTeam(id)
      setData(result)
      setTeamId(id)
    } catch {
      setError('Team not found. Check your FPL team ID.')
    } finally {
      setLoading(false)
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const id = parseInt(input, 10)
    if (!isNaN(id) && id > 0) fetchTeam(id)
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-[#37003c] mb-6">My Team</h1>

      <form onSubmit={handleSubmit} className="flex gap-2 mb-8">
        <input
          type="number"
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder="Enter your FPL team ID"
          className="border border-gray-300 rounded px-4 py-2 w-64 focus:outline-none focus:ring-2 focus:ring-[#37003c]"
        />
        <button
          type="submit"
          className="bg-[#37003c] text-[#00ff87] font-semibold px-5 py-2 rounded hover:opacity-90 transition"
        >
          Load Team
        </button>
      </form>

      {loading && <p className="text-gray-500">Loading...</p>}
      {error && <p className="text-red-500">{error}</p>}

      {data && (
        <>
          <div className="bg-white rounded-xl shadow p-5 mb-6">
            <h2 className="text-lg font-bold text-[#37003c]">{data.entry.name}</h2>
            <p className="text-gray-500 text-sm">{data.entry.player_first_name} {data.entry.player_last_name}</p>
            <div className="flex gap-6 mt-3 text-sm">
              <div>
                <span className="text-gray-400">Points</span>
                <p className="font-bold text-xl text-[#37003c]">{data.entry.summary_overall_points}</p>
              </div>
              <div>
                <span className="text-gray-400">Overall Rank</span>
                <p className="font-bold text-xl text-[#37003c]">{data.entry.summary_overall_rank?.toLocaleString()}</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {data.ratings.map(({ player, overall, components }) => {
              const pick = data.picks.find(p => p.element === player.id)
              return (
                <div key={player.id} className="bg-white rounded-xl shadow p-4">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <p className="font-bold text-[#37003c]">{player.web_name}</p>
                      <p className="text-xs text-gray-400">{player.team_short} · {POSITION_LABEL[player.position]}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-black text-[#37003c]">{overall}</p>
                      {pick?.is_captain && (
                        <span className="text-xs bg-[#00ff87] text-[#37003c] font-bold px-1.5 py-0.5 rounded">C</span>
                      )}
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    {Object.entries(components).map(([key, val]) => (
                      <RatingBar key={key} label={key} value={val} color={COMPONENT_COLORS[key]} />
                    ))}
                  </div>
                  <div className="flex justify-between mt-3 text-xs text-gray-400">
                    <span>£{player.price}m</span>
                    <span>{player.total_points} pts</span>
                    <span>{player.form} form</span>
                  </div>
                </div>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}
