import { useState, useEffect } from 'react'
import { api } from '../api/client'
import type { TransferSuggestion } from '../api/client'
import { useTeamId } from '../hooks/useTeamId'

const POSITION_LABEL: Record<number, string> = { 1: 'GK', 2: 'DEF', 3: 'MID', 4: 'FWD' }

export default function TransfersPage() {
  const { teamId, setTeamId } = useTeamId()
  const [input, setInput] = useState(teamId ? String(teamId) : '')
  const [budget, setBudget] = useState('0')
  const [suggestions, setSuggestions] = useState<TransferSuggestion[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (teamId) fetchSuggestions(teamId, parseFloat(budget) || 0)
  }, [])

  async function fetchSuggestions(id: number, b: number) {
    setLoading(true)
    setError(null)
    try {
      const result = await api.getTransfers(id, b)
      setSuggestions(result)
      setTeamId(id)
    } catch {
      setError('Could not load transfer suggestions. Check your team ID.')
    } finally {
      setLoading(false)
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const id = parseInt(input, 10)
    const b = parseFloat(budget) || 0
    if (!isNaN(id) && id > 0) fetchSuggestions(id, b)
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-[#37003c] mb-6">Transfer Suggestions</h1>

      <form onSubmit={handleSubmit} className="flex gap-2 mb-8 flex-wrap">
        <input
          type="number"
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder="FPL team ID"
          className="border border-gray-300 rounded px-4 py-2 w-48 focus:outline-none focus:ring-2 focus:ring-[#37003c] text-sm"
        />
        <div className="flex items-center gap-1.5">
          <span className="text-sm text-gray-500">Budget</span>
          <input
            type="number"
            step="0.1"
            min="0"
            value={budget}
            onChange={e => setBudget(e.target.value)}
            className="border border-gray-300 rounded px-3 py-2 w-24 focus:outline-none focus:ring-2 focus:ring-[#37003c] text-sm"
          />
          <span className="text-sm text-gray-500">£m</span>
        </div>
        <button
          type="submit"
          className="bg-[#37003c] text-[#00ff87] font-semibold px-5 py-2 rounded hover:opacity-90 transition text-sm"
        >
          Get Suggestions
        </button>
      </form>

      {loading && <p className="text-gray-500">Analysing your squad...</p>}
      {error && <p className="text-red-500">{error}</p>}

      {!loading && suggestions.length === 0 && !error && (
        <p className="text-gray-400">No suggestions available — your squad looks great!</p>
      )}

      <div className="space-y-4">
        {suggestions.map((s, i) => (
          <div key={i} className="bg-white rounded-xl shadow p-5">
            <div className="flex items-center gap-4">
              <div className="flex-1">
                <p className="text-xs text-gray-400 mb-1">Sell</p>
                <p className="font-bold text-red-500 text-lg">{s.sell.player.web_name}</p>
                <p className="text-xs text-gray-400">
                  {s.sell.player.team_short} · {POSITION_LABEL[s.sell.player.position]} · £{s.sell.player.price}m
                </p>
                <p className="text-sm text-gray-600 mt-1">Rating: <span className="font-semibold">{s.sell.overall}</span></p>
              </div>

              <div className="text-center px-4">
                <div className="text-2xl text-gray-300">→</div>
                <div className="text-xs font-bold text-[#00ff87] bg-[#37003c] px-2 py-0.5 rounded-full mt-1">
                  +{s.gain}
                </div>
              </div>

              <div className="flex-1 text-right">
                <p className="text-xs text-gray-400 mb-1">Buy</p>
                <p className="font-bold text-green-600 text-lg">{s.buy.player.web_name}</p>
                <p className="text-xs text-gray-400">
                  {s.buy.player.team_short} · {POSITION_LABEL[s.buy.player.position]} · £{s.buy.player.price}m
                </p>
                <p className="text-sm text-gray-600 mt-1">Rating: <span className="font-semibold">{s.buy.overall}</span></p>
              </div>
            </div>

            <div className="grid grid-cols-5 gap-2 mt-4 text-xs text-center">
              {Object.entries(s.buy.components).map(([key, val]) => (
                <div key={key} className="bg-gray-50 rounded p-1.5">
                  <p className="text-gray-400 capitalize">{key}</p>
                  <p className="font-bold text-[#37003c]">{val}</p>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
