import { useState, useEffect } from 'react'
import { api } from '../api/client'
import type { TransferSuggestion } from '../api/client'
import { useTeamId } from '../hooks/useTeamId'
import PlayerModal from '../components/PlayerModal'

const POSITION_LABEL: Record<number, string> = { 1: 'GK', 2: 'DEF', 3: 'MID', 4: 'FWD' }

const COMPONENT_INFO: Record<string, { label: string; description: string }> = {
  fixture:   { label: 'Fixture',   description: 'Upcoming difficulty' },
  form:      { label: 'Form',      description: 'Recent points/game' },
  value:     { label: 'Value',     description: 'Points per £m' },
  balance:   { label: 'Balance',   description: 'Defensive contribution' },
  captaincy: { label: 'Captaincy', description: 'ICT index (attacking threat)' },
}

function ComponentRow({ label, sell, buy, description }: { label: string; sell: number; buy: number; description: string }) {
  const diff = buy - sell
  const improved = diff > 2
  const worse = diff < -2
  return (
    <div className="flex items-center gap-3 py-1.5 border-b border-gray-50 last:border-0">
      <div className="w-20 text-xs text-gray-500 shrink-0">
        <p className="font-medium text-gray-700">{label}</p>
        <p className="text-gray-400 leading-tight">{description}</p>
      </div>
      <div className="flex-1 flex items-center gap-2">
        <span className="text-xs font-bold text-red-400 w-7 text-right">{sell}</span>
        <div className="flex-1 relative h-3 bg-gray-100 rounded-full overflow-hidden">
          <div className="absolute left-0 top-0 h-full bg-red-200 rounded-full" style={{ width: `${sell}%` }} />
          <div className="absolute left-0 top-0 h-full bg-emerald-400 rounded-full opacity-70" style={{ width: `${buy}%` }} />
        </div>
        <span className="text-xs font-bold text-emerald-600 w-7">{buy}</span>
        <span className={`text-xs font-bold w-10 text-right ${improved ? 'text-emerald-600' : worse ? 'text-red-400' : 'text-gray-400'}`}>
          {diff > 0 ? `+${diff}` : diff}
        </span>
      </div>
    </div>
  )
}

function SuggestionCard({ s, onSelect }: { s: TransferSuggestion; onSelect: (id: number) => void }) {
  const priceDiff = s.buy.player.price - s.sell.player.price

  const weakComponents = Object.entries(s.sell.components)
    .filter(([k]) => Object.entries(s.buy.components).find(([bk]) => bk === k)?.[1]! - s.sell.components[k as keyof typeof s.sell.components] > 5)
    .map(([k]) => COMPONENT_INFO[k].label)

  const strongComponents = Object.entries(s.buy.components)
    .filter(([k]) => s.buy.components[k as keyof typeof s.buy.components] - (s.sell.components[k as keyof typeof s.sell.components] ?? 0) > 5)
    .map(([k]) => COMPONENT_INFO[k].label)

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
      {/* Header */}
      <div className="flex">
        <div className="flex-1 bg-red-50 p-4 border-r border-gray-100">
          <p className="text-xs font-bold text-red-400 uppercase tracking-wide mb-1">Sell</p>
          <button onClick={() => onSelect(s.sell.player.id)} className="text-xl font-black text-[#37003c] hover:underline text-left">{s.sell.player.web_name}</button>
          <p className="text-xs text-gray-400">{s.sell.player.team_short} · {POSITION_LABEL[s.sell.player.position]}</p>
          <div className="flex gap-3 mt-2 text-xs text-gray-500">
            <span>£{s.sell.player.price}m</span>
            <span>{s.sell.player.total_points} pts</span>
            <span>Form {s.sell.player.form}</span>
          </div>
          <div className="mt-2">
            <span className="text-3xl font-black text-red-300">{s.sell.overall}</span>
            <span className="text-xs text-gray-400 ml-1">rating</span>
          </div>
        </div>

        <div className="flex-1 bg-emerald-50 p-4">
          <p className="text-xs font-bold text-emerald-500 uppercase tracking-wide mb-1">Buy</p>
          <button onClick={() => onSelect(s.buy.player.id)} className="text-xl font-black text-[#37003c] hover:underline text-left">{s.buy.player.web_name}</button>
          <p className="text-xs text-gray-400">{s.buy.player.team_short} · {POSITION_LABEL[s.buy.player.position]}</p>
          <div className="flex gap-3 mt-2 text-xs text-gray-500">
            <span>£{s.buy.player.price}m</span>
            <span>{s.buy.player.total_points} pts</span>
            <span>Form {s.buy.player.form}</span>
          </div>
          <div className="mt-2">
            <span className="text-3xl font-black text-emerald-500">{s.buy.overall}</span>
            <span className="text-xs text-gray-400 ml-1">rating</span>
            <span className="ml-2 text-sm font-bold text-[#37003c] bg-[#00ff87] px-2 py-0.5 rounded-full">+{s.gain}</span>
          </div>
        </div>
      </div>

      {/* Reasoning */}
      <div className="px-4 py-3 bg-gray-50 border-t border-gray-100">
        <p className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-1">Why this transfer?</p>
        <p className="text-sm text-gray-700">
          {weakComponents.length > 0
            ? <><span className="text-red-400 font-semibold">{s.sell.player.web_name}</span> is weak on <strong>{weakComponents.join(', ')}</strong>. </>
            : <><span className="text-red-400 font-semibold">{s.sell.player.web_name}</span> has a below-average overall rating. </>
          }
          {strongComponents.length > 0
            ? <><span className="text-emerald-600 font-semibold">{s.buy.player.web_name}</span> significantly outperforms on <strong>{strongComponents.join(', ')}</strong>.</>
            : <><span className="text-emerald-600 font-semibold">{s.buy.player.web_name}</span> is a consistent upgrade across multiple areas.</>
          }
          {priceDiff !== 0 && (
            <span className="text-gray-400"> Cost difference: <strong className={priceDiff > 0 ? 'text-red-400' : 'text-emerald-500'}>{priceDiff > 0 ? '+' : ''}£{priceDiff.toFixed(1)}m</strong>.</span>
          )}
        </p>
      </div>

      {/* Component comparison */}
      <div className="px-4 py-3">
        <p className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-2">Component breakdown</p>
        <div className="text-xs text-gray-400 flex gap-3 mb-2">
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-200 inline-block" />{s.sell.player.web_name}</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-400 inline-block opacity-70" />{s.buy.player.web_name}</span>
        </div>
        {Object.entries(COMPONENT_INFO).map(([key, info]) => (
          <ComponentRow
            key={key}
            label={info.label}
            description={info.description}
            sell={s.sell.components[key as keyof typeof s.sell.components]}
            buy={s.buy.components[key as keyof typeof s.buy.components]}
          />
        ))}
      </div>
    </div>
  )
}

export default function TransfersPage() {
  const { teamId, setTeamId } = useTeamId()
  const [input, setInput] = useState(teamId ? String(teamId) : '')
  const [budget, setBudget] = useState('0')
  const [suggestions, setSuggestions] = useState<TransferSuggestion[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [selectedPlayerId, setSelectedPlayerId] = useState<number | null>(null)

  useEffect(() => {
    if (teamId) fetchSuggestions(teamId, 0)
  }, [])

  async function fetchSuggestions(id: number, b: number) {
    setLoading(true)
    setError(null)
    try {
      const result = await api.getTransfers(id, b)
      setSuggestions(result)
      setTeamId(id)
    } catch {
      setError('Could not load suggestions. Check your team ID.')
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
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-[#37003c] mb-2">Transfer Suggestions</h1>
      <p className="text-sm text-gray-400 mb-6">Top 5 upgrades for your squad, ranked by rating gain. Each suggestion shows exactly why the swap is recommended.</p>

      <form onSubmit={handleSubmit} className="flex gap-2 mb-8 flex-wrap items-end">
        <div>
          <label className="text-xs text-gray-500 block mb-1">FPL Team ID</label>
          <input
            type="number"
            value={input}
            onChange={e => setInput(e.target.value)}
            className="border border-gray-300 rounded px-4 py-2 w-44 focus:outline-none focus:ring-2 focus:ring-[#37003c] text-sm"
          />
        </div>
        <div>
          <label className="text-xs text-gray-500 block mb-1">Available budget (£m)</label>
          <input
            type="number"
            step="0.1"
            min="0"
            value={budget}
            onChange={e => setBudget(e.target.value)}
            className="border border-gray-300 rounded px-3 py-2 w-28 focus:outline-none focus:ring-2 focus:ring-[#37003c] text-sm"
          />
        </div>
        <button type="submit" className="bg-[#37003c] text-[#00ff87] font-semibold px-5 py-2 rounded hover:opacity-90 transition text-sm">
          Analyse Squad
        </button>
      </form>

      {loading && <p className="text-gray-500">Analysing your squad...</p>}
      {error && <p className="text-red-500">{error}</p>}
      {!loading && !error && suggestions.length === 0 && teamId && (
        <p className="text-gray-400">No upgrades found — your squad looks strong!</p>
      )}

      <div className="space-y-6">
        {suggestions.map((s, i) => (
          <div key={i}>
            <p className="text-xs font-bold text-gray-400 mb-2">#{i + 1} suggestion</p>
            <SuggestionCard s={s} onSelect={setSelectedPlayerId} />
          </div>
        ))}
      </div>

      {selectedPlayerId && (
        <PlayerModal playerId={selectedPlayerId} onClose={() => setSelectedPlayerId(null)} />
      )}
    </div>
  )
}
