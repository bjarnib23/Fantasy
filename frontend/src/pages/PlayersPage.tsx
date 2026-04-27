import { useState, useEffect } from 'react'
import { api } from '../api/client'
import type { PlayerListItem } from '../api/client'
import PlayerModal from '../components/PlayerModal'

const POSITIONS = [
  { value: '', label: 'All' },
  { value: '1', label: 'GK' },
  { value: '2', label: 'DEF' },
  { value: '3', label: 'MID' },
  { value: '4', label: 'FWD' },
]

const POSITION_LABEL: Record<number, string> = { 1: 'GK', 2: 'DEF', 3: 'MID', 4: 'FWD' }

export default function PlayersPage() {
  const [players, setPlayers] = useState<PlayerListItem[]>([])
  const [position, setPosition] = useState('')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [selectedPlayerId, setSelectedPlayerId] = useState<number | null>(null)

  useEffect(() => {
    setLoading(true)
    api.getPlayers(position ? { position: parseInt(position) } : {})
      .then(setPlayers)
      .finally(() => setLoading(false))
  }, [position])

  const filtered = players.filter(p =>
    p.web_name.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-[#37003c] mb-6">Players</h1>

      <div className="flex gap-3 mb-6 flex-wrap">
        <input
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search player..."
          className="border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#37003c]"
        />
        <div className="flex gap-1">
          {POSITIONS.map(p => (
            <button
              key={p.value}
              onClick={() => setPosition(p.value)}
              className={`px-3 py-2 rounded text-sm font-medium transition-colors ${
                position === p.value
                  ? 'bg-[#37003c] text-[#00ff87]'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <p className="text-gray-500">Loading...</p>
      ) : (
        <div className="bg-white rounded-xl shadow overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-[#37003c] text-white">
              <tr>
                <th className="text-left px-4 py-3">Player</th>
                <th className="px-3 py-3">Pos</th>
                <th className="px-3 py-3">Price</th>
                <th className="px-3 py-3">Pts</th>
                <th className="px-3 py-3">Form</th>
                <th className="px-3 py-3">Sel%</th>
                <th className="px-3 py-3">ICT</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p, i) => (
                <tr
                  key={p.id}
                  className={`cursor-pointer hover:bg-purple-50 transition-colors ${i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}
                  onClick={() => setSelectedPlayerId(p.id)}
                >
                  <td className="px-4 py-2.5 font-medium text-[#37003c]">
                    {p.web_name}
                    <span className="text-gray-400 text-xs ml-2">{p.team_short}</span>
                  </td>
                  <td className="px-3 py-2.5 text-center text-gray-500">{POSITION_LABEL[p.position]}</td>
                  <td className="px-3 py-2.5 text-center">£{p.price}m</td>
                  <td className="px-3 py-2.5 text-center font-bold text-[#37003c]">{p.total_points}</td>
                  <td className="px-3 py-2.5 text-center">{p.form}</td>
                  <td className="px-3 py-2.5 text-center">{p.selected_by_percent}%</td>
                  <td className="px-3 py-2.5 text-center">{p.ict_index}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <p className="text-center text-gray-400 py-8">No players found.</p>
          )}
        </div>
      )}

      {selectedPlayerId && (
        <PlayerModal playerId={selectedPlayerId} onClose={() => setSelectedPlayerId(null)} />
      )}
    </div>
  )
}
