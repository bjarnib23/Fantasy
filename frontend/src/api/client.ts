const BASE = '/api'

async function request<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`)
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`)
  return res.json() as Promise<T>
}

export type Position = 1 | 2 | 3 | 4

export interface Team {
  id: number
  name: string
  short_name: string
}

export interface RatedPlayer {
  player: {
    id: number
    web_name: string
    first_name: string
    second_name: string
    position: Position
    price: number
    total_points: number
    form: number
    selected_by_percent: number
    ict_index: number
    team_short: string
  }
  overall: number
  components: {
    fixture: number
    form: number
    value: number
    balance: number
    captaincy: number
  }
}

export interface TeamResponse {
  entry: {
    id: number
    name: string
    player_first_name: string
    player_last_name: string
    summary_overall_points: number
    summary_overall_rank: number
  }
  picks: Array<{ element: number; position: number; multiplier: number; is_captain: boolean }>
  ratings: RatedPlayer[]
}

export interface TransferSuggestion {
  sell: RatedPlayer
  buy: RatedPlayer
  gain: number
}

export interface PlayerListItem {
  id: number
  web_name: string
  position: Position
  price: number
  total_points: number
  form: number
  selected_by_percent: number
  ict_index: number
  team_id: number
  team_short: string
}

export interface PlayerDetail {
  id: number
  first_name: string
  second_name: string
  web_name: string
  position: Position
  price: number
  total_points: number
  form: number
  selected_by_percent: number
  ict_index: number
  influence: number
  creativity: number
  threat: number
  goals_scored: number
  assists: number
  clean_sheets: number
  bonus: number
  minutes: number
  goals_conceded: number
  saves: number
  yellow_cards: number
  red_cards: number
  team_id: number
  team_name: string
  team_short: string
  history: Array<{
    gameweek_name: string
    total_points: number
    minutes: number
    goals_scored: number
    assists: number
    clean_sheets: number
    bonus: number
    value: number
    goals_conceded: number
    saves: number
    yellow_cards: number
    red_cards: number
  }>
  rating: {
    overall: number
    components: Record<string, number>
  }
}

export interface Fixture {
  id: number
  gameweek_id: number
  gameweek_name: string
  home_team_name: string
  home_team_short: string
  away_team_name: string
  away_team_short: string
  team_h_difficulty: number
  team_a_difficulty: number
  kickoff_time: string | null
  finished: boolean
  team_h_score: number | null
  team_a_score: number | null
}

export interface TeamFixture {
  gameweek_id: number
  gameweek_name: string
  opponent_short: string
  is_home: boolean
  fdr: number
  fdr_color: string
  kickoff_time: string | null
}

export interface Gameweek {
  id: number
  name: string
  deadline_time: string | null
  is_current: boolean
  is_finished: boolean
  average_entry_score: number
  highest_score: number
}

export const api = {
  getTeam: (id: number) => request<TeamResponse>(`/team/${id}/`),
  getTransfers: (id: number, budget: number) =>
    request<TransferSuggestion[]>(`/transfers/${id}/?budget=${budget}`),
  getPlayer: (id: number) => request<PlayerDetail>(`/players/${id}/`),
  getPlayers: (params?: { position?: number; team?: number }) => {
    const qs = new URLSearchParams()
    if (params?.position) qs.set('position', String(params.position))
    if (params?.team) qs.set('team', String(params.team))
    return request<PlayerListItem[]>(`/players/${qs.toString() ? '?' + qs : ''}`)
  },
  getFixtures: (gameweek?: number) =>
    request<Fixture[]>(`/fixtures/${gameweek ? '?gameweek=' + gameweek : ''}`),
  getTeamFixtures: (teamId: number, next = 5) =>
    request<TeamFixture[]>(`/fixtures/team/${teamId}/?next=${next}`),
  getGameweeks: () => request<Gameweek[]>('/gameweeks/'),
  getCurrentGameweek: () => request<Gameweek>('/gameweeks/current/'),
}
