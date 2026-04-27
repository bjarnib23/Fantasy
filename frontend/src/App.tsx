import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Navbar from './components/Navbar'
import TeamPage from './pages/TeamPage'
import PlayersPage from './pages/PlayersPage'
import FixturesPage from './pages/FixturesPage'
import TransfersPage from './pages/TransfersPage'

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-[#f8f9fa]">
        <Navbar />
        <Routes>
          <Route path="/" element={<TeamPage />} />
          <Route path="/players" element={<PlayersPage />} />
          <Route path="/fixtures" element={<FixturesPage />} />
          <Route path="/transfers" element={<TransfersPage />} />
        </Routes>
      </div>
    </BrowserRouter>
  )
}
