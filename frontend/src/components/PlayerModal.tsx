import { useEffect, useState } from 'react'
import { api } from '../api/client'
import type { PlayerDetail, TeamFixture } from '../api/client'

const POSITION_LABEL: Record<number, string> = { 1: 'GK', 2: 'DEF', 3: 'MID', 4: 'FWD' }

const FDR_COLORS: Record<number, string> = {
  1: '#257d4a', 2: '#56c25c', 3: '#e7c23a', 4: '#e05e1b', 5: '#a0120c',
}

const COMPONENT_INFO: Record<string, string> = {
  fixture: 'Fixture difficulty', form: 'Recent form', value: 'Points per £m',
  balance: 'Defensive contribution', captaincy: 'Attacking threat (ICT)',
}

interface Props {
  playerId: number
  onClose: () => void
}

export default function PlayerModal({ playerId, onClose }: Props) {
  const [player, setPlayer] = useState<PlayerDetail | null>(null)
  const [fixtures, setFixtures] = useState<TeamFixture[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    api.getPlayer(playerId).then(p => {
      setPlayer(p)
      return api.getTeamFixtures(p.team_id, 5)
    }).then(setFixtures).finally(() => setLoading(false))
  }, [playerId])

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onClose])

  const recentHistory = player?.history.slice(-10).reverse() ?? []

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/50" onClick={onClose}>
      <div
        className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        {loading ? (
          <div className="p-8 text-center text-gray-400">Loading...</div>
        ) : player ? (
          <>
            {/* Header */}
            <div className="bg-[#37003c] text-white p-5 rounded-t-2xl">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-white/60 text-xs">{player.team_name} · {POSITION_LABEL[player.position]}</p>
                  <h2 className="text-2xl font-black">{player.first_name} {player.second_name}</h2>
                  <div className="flex gap-4 mt-2 text-sm">
                    <span className="text-[#00ff87] font-bold">£{player.price}m</span>
                    <span>{player.total_points} pts</span>
                    <span>Form {player.form}</span>
                    <span>{player.selected_by_percent}% sel</span>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-4xl font-black text-[#00ff87]">{player.rating.overall}</div>
                  <div className="text-white/50 text-xs">overall rating</div>
                  <button onClick={onClose} className="mt-2 text-white/50 hover:text-white text-sm">✕ close</button>
                </div>
              </div>
            </div>

            <div className="p-5 space-y-6">
              {/* Rating breakdown */}
              <section>
                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Rating breakdown</h3>
                <div className="space-y-2">
                  {Object.entries(player.rating.components).map(([key, val]) => (
                    <div key={key}>
                      <div className="flex justify-between text-xs mb-0.5">
                        <span className="text-gray-600">{COMPONENT_INFO[key] ?? key}</span>
                        <span className="font-bold text-[#37003c]">{val}</span>
                      </div>
                      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#37003c]"
                          style={{ width: `${val}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Upcoming fixtures */}
              <section>
                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Next 5 fixtures</h3>
                {fixtures.length === 0 ? (
                  <p className="text-sm text-gray-400">No upcoming fixtures found.</p>
                ) : (
                  <div className="flex gap-2 flex-wrap">
                    {fixtures.map((f, i) => (
                      <div key={i} className="flex flex-col items-center gap-1">
                        <span
                          className="w-12 h-8 rounded flex items-center justify-center text-white text-xs font-bold"
                          style={{ backgroundColor: FDR_COLORS[f.fdr] }}
                        >
                          {f.opponent_short}
                        </span>
                        <span className="text-xs text-gray-400">{f.is_home ? 'H' : 'A'}</span>
                        <span className="text-xs text-gray-300">GW{f.gameweek_id}</span>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Season stats */}
              <section>
                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Season stats</h3>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
                  {[
                    { label: 'Goals', value: player.goals_scored },
                    { label: 'Assists', value: player.assists },
                    { label: 'Clean sheets', value: player.clean_sheets },
                    { label: 'Bonus', value: player.bonus },
                    { label: 'Minutes', value: player.minutes },
                    { label: 'Yellow cards', value: player.yellow_cards },
                  ].map(s => (
                    <div key={s.label} className="bg-gray-50 rounded-lg p-2.5 text-center">
                      <p className="text-xl font-black text-[#37003c]">{s.value}</p>
                      <p className="text-xs text-gray-400 leading-tight">{s.label}</p>
                    </div>
                  ))}
                </div>
              </section>

              {/* Recent gameweek history */}
              <section>
                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Last {recentHistory.length} gameweeks</h3>
                {recentHistory.length === 0 ? (
                  <p className="text-sm text-gray-400">No history available.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="text-gray-400 border-b border-gray-100">
                          <th className="text-left py-1.5 pr-3 font-medium">GW</th>
                          <th className="text-center px-2 font-medium">Pts</th>
                          <th className="text-center px-2 font-medium">Mins</th>
                          <th className="text-center px-2 font-medium">G</th>
                          <th className="text-center px-2 font-medium">A</th>
                          <th className="text-center px-2 font-medium">CS</th>
                          <th className="text-center px-2 font-medium">Bon</th>
                          <th className="text-center px-2 font-medium">YC</th>
                          <th className="text-right px-2 font-medium">£</th>
                        </tr>
                      </thead>
                      <tbody>
                        {recentHistory.map((h, i) => (
                          <tr key={i} className={`border-b border-gray-50 ${h.total_points >= 9 ? 'bg-green-50' : h.total_points === 0 && h.minutes === 0 ? 'bg-gray-50 opacity-60' : ''}`}>
                            <td className="py-1.5 pr-3 text-gray-500">{h.gameweek_name.replace('Gameweek ', 'GW')}</td>
                            <td className="px-2 text-center font-black text-[#37003c]">{h.total_points}</td>
                            <td className="px-2 text-center text-gray-500">{h.minutes}</td>
                            <td className="px-2 text-center">{h.goals_scored > 0 ? <span className="text-green-600 font-bold">{h.goals_scored}</span> : <span className="text-gray-300">–</span>}</td>
                            <td className="px-2 text-center">{h.assists > 0 ? <span className="text-blue-500 font-bold">{h.assists}</span> : <span className="text-gray-300">–</span>}</td>
                            <td className="px-2 text-center">{h.clean_sheets > 0 ? <span className="text-emerald-500 font-bold">✓</span> : <span className="text-gray-300">–</span>}</td>
                            <td className="px-2 text-center">{h.bonus > 0 ? <span className="text-yellow-500 font-bold">{h.bonus}</span> : <span className="text-gray-300">–</span>}</td>
                            <td className="px-2 text-center">{h.yellow_cards > 0 ? <span className="text-yellow-400 font-bold">Y</span> : <span className="text-gray-300">–</span>}</td>
                            <td className="px-2 text-right text-gray-400">£{(h.value / 10).toFixed(1)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>
          </>
        ) : (
          <div className="p-8 text-center text-red-400">Failed to load player.</div>
        )}
      </div>
    </div>
  )
}
