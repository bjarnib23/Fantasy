import { useState } from 'react'

const KEY = 'fpl_team_id'

export function useTeamId() {
  const [teamId, setTeamIdState] = useState<number | null>(() => {
    const saved = localStorage.getItem(KEY)
    return saved ? parseInt(saved, 10) : null
  })

  const setTeamId = (id: number | null) => {
    if (id === null) {
      localStorage.removeItem(KEY)
    } else {
      localStorage.setItem(KEY, String(id))
    }
    setTeamIdState(id)
  }

  return { teamId, setTeamId }
}
