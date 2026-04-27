import { useState, useEffect } from 'react'
import { api } from '../api/client'
import type { TeamResponse, RatedPlayer } from '../api/client'
import { useTeamId } from '../hooks/useTeamId'
import PlayerModal from '../components/PlayerModal'

const POSITION_LABEL: Record<number, string> = { 1: 'GK', 2: 'DEF', 3: 'MID', 4: 'FWD' }
const POSITION_ORDER = [1, 2, 3, 4]

const COMPONENT_INFO: Record<string, { label: string; description: string; color: string }> = {
  fixture:   { label: 'Fixture',   description: 'Upcoming fixture difficulty (lower FDR = better)',   color: 'bg-blue-500' },
  form:      { label: 'Form',      description: 'Recent points per game over last 5 GWs',              color: 'bg-emerald-500' },
  value:     { label: 'Value',     description: 'Points scored per £m of cost',                        color: 'bg-yellow-400' },
  balance:   { label: 'Balance',   description: 'Defensive contribution: clean sheets, saves, bonus',  color: 'bg-purple-500' },
  captaincy: { label: 'Captaincy', description: 'Season-long attacking threat (ICT index)',             color: 'bg-red-400' },
}

function PlayerCard({ rated, pick, onSelect }: { rated: RatedPlayer; pick?: { is_captain: boolean; is_vice_captain?: boolean; multiplier: number }; onSelect: (id: number) => void }) {
  const [expanded, setExpanded] = useState(false)
  const { player, overall, components } = rated
  const isCaptain = pick?.is_captain
  const isVC = pick?.multiplier === 1 && !pick?.is_captain

  const weakest = Object.entries(components).sort((a, b) => a[1] - b[1])[0]
  const strongest = Object.entries(components).sort((a, b) => b[1] - a[1])[0]

  return (
    <div className={`bg-white rounded-xl border-2 transition-all ${expanded ? 'border-[#37003c]' : 'border-gray-100'} shadow-sm`}>
      <button className="w-full text-left p-3" onClick={() => setExpanded(e => !e)}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-[#37003c] text-sm">{player.web_name}</span>
                {isCaptain && <span className="text-xs bg-[#37003c] text-[#00ff87] font-bold px-1.5 py-0.5 rounded">C</span>}
                {isVC && <span className="text-xs bg-gray-200 text-gray-600 font-bold px-1.5 py-0.5 rounded">V</span>}
              </div>
              <div className="text-xs text-gray-400">{player.team_short} · {POSITION_LABEL[player.position]} · £{player.price}m</div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-2xl font-black text-[#37003c]">{overall}</div>
            <div className="text-xs text-gray-400">{player.total_points} pts</div>
          </div>
        </div>

        {/* Mini rating bar */}
        <div className="mt-2 h-1.5 bg-gray-100 rounded-full overflow-hidden flex gap-0.5">
          {Object.entries(components).map(([key, val]) => (
            <div
              key={key}
              className={COMPONENT_INFO[key].color}
              style={{ width: `${val / Object.keys(components).length}%` }}
            />
          ))}
        </div>

        {!expanded && (
          <div className="mt-1.5 flex justify-between items-center text-xs text-gray-400">
            <span className="flex gap-3">
              <span>↑ {COMPONENT_INFO[strongest[0]].label} {strongest[1]}</span>
              <span className="text-orange-400">↓ {COMPONENT_INFO[weakest[0]].label} {weakest[1]}</span>
            </span>
            <button
              onClick={e => { e.stopPropagation(); onSelect(player.id) }}
              className="text-[#37003c] font-semibold hover:underline"
            >
              Details →
            </button>
          </div>
        )}
      </button>

      {expanded && (
        <div className="px-3 pb-3 border-t border-gray-50 pt-2 space-y-2">
          {Object.entries(components).map(([key, val]) => {
            const info = COMPONENT_INFO[key]
            return (
              <div key={key}>
                <div className="flex justify-between text-xs mb-0.5">
                  <span className="font-medium text-gray-700">{info.label}</span>
                  <span className="font-bold text-[#37003c]">{val}</span>
                </div>
                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div className={`${info.color} h-full rounded-full`} style={{ width: `${val}%` }} />
                </div>
                <p className="text-xs text-gray-400 mt-0.5">{info.description}</p>
              </div>
            )
          })}
          <div className="flex gap-4 pt-1 text-xs text-gray-500 border-t border-gray-50 mt-2">
            <span>Form: <strong>{player.form}</strong></span>
            <span>Sel: <strong>{player.selected_by_percent}%</strong></span>
            <span>ICT: <strong>{player.ict_index}</strong></span>
          </div>
        </div>
      )}
    </div>
  )
}

export default function TeamPage() {
  const { teamId, setTeamId } = useTeamId()
  const [input, setInput] = useState(teamId ? String(teamId) : '')
  const [data, setData] = useState<TeamResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [selectedPlayerId, setSelectedPlayerId] = useState<number | null>(null)

  useEffect(() => { if (teamId) fetchTeam(teamId) }, [])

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

  const starters = data?.picks.slice(0, 11) ?? []
  const bench = data?.picks.slice(11) ?? []

  function getRated(elementId: number) {
    return data?.ratings.find(r => r.player.id === elementId)
  }

  function renderGroup(picks: typeof starters, position: number) {
    const group = picks.filter(p => {
      const rated = getRated(p.element)
      return rated?.player.position === position
    })
    if (!group.length) return null
    return (
      <div key={position} className="space-y-2">
        <p className="text-xs font-bold text-gray-400 tracking-widest uppercase">{POSITION_LABEL[position]}</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {group.map(pick => {
            const rated = getRated(pick.element)
            if (!rated) return null
            return <PlayerCard key={pick.element} rated={rated} pick={pick} onSelect={setSelectedPlayerId} />
          })}
        </div>
      </div>
    )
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
          className="border border-gray-300 rounded px-4 py-2 w-64 focus:outline-none focus:ring-2 focus:ring-[#37003c] text-sm"
        />
        <button type="submit" className="bg-[#37003c] text-[#00ff87] font-semibold px-5 py-2 rounded hover:opacity-90 transition text-sm">
          Load Team
        </button>
      </form>

      {loading && <p className="text-gray-500">Loading...</p>}
      {error && <p className="text-red-500">{error}</p>}

      {data && (
        <>
          {/* Summary bar */}
          <div className="bg-[#37003c] text-white rounded-xl p-4 mb-6 flex flex-wrap gap-6">
            <div>
              <p className="text-white/50 text-xs">Team</p>
              <p className="font-bold text-lg">{data.entry.name}</p>
              <p className="text-white/60 text-xs">{data.entry.player_first_name} {data.entry.player_last_name}</p>
            </div>
            <div>
              <p className="text-white/50 text-xs">Overall Points</p>
              <p className="font-black text-2xl text-[#00ff87]">{data.entry.summary_overall_points}</p>
            </div>
            <div>
              <p className="text-white/50 text-xs">Overall Rank</p>
              <p className="font-black text-2xl text-[#00ff87]">{data.entry.summary_overall_rank?.toLocaleString()}</p>
            </div>
          </div>

          <div className="mb-2">
            <h2 className="text-sm font-bold text-[#37003c] uppercase tracking-widest mb-3">Starting XI</h2>
            <p className="text-xs text-gray-400 mb-4">Click any player to see full rating breakdown. ↑ = strongest component, ↓ = weakest.</p>
            <div className="space-y-4">
              {POSITION_ORDER.map(pos => renderGroup(starters, pos))}
            </div>
          </div>

          <div className="mt-8">
            <h2 className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-3">Bench</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {bench.map((pick, i) => {
                const rated = getRated(pick.element)
                if (!rated) return null
                return (
                  <div key={pick.element} className="relative">
                    <span className="absolute -top-1.5 -left-1.5 bg-gray-300 text-gray-600 text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center z-10">{i + 1}</span>
                    <PlayerCard rated={rated} pick={pick} onSelect={setSelectedPlayerId} />
                  </div>
                )
              })}
            </div>
          </div>
        </>
      )}

      {selectedPlayerId && (
        <PlayerModal playerId={selectedPlayerId} onClose={() => setSelectedPlayerId(null)} />
      )}
    </div>
  )
}
