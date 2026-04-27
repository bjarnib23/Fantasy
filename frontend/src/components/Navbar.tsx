import { Link, useLocation } from 'react-router-dom'

const NAV = [
  { to: '/', label: 'My Team' },
  { to: '/players', label: 'Players' },
  { to: '/fixtures', label: 'Fixtures' },
  { to: '/transfers', label: 'Transfers' },
]

export default function Navbar() {
  const { pathname } = useLocation()
  return (
    <nav className="bg-[#37003c] text-white shadow-md">
      <div className="max-w-6xl mx-auto px-4 flex items-center gap-6 h-14">
        <span className="font-bold text-[#00ff87] text-lg tracking-tight">FPL Analytics</span>
        <div className="flex gap-1 ml-4">
          {NAV.map(({ to, label }) => (
            <Link
              key={to}
              to={to}
              className={`px-3 py-1.5 rounded text-sm font-medium transition-colors ${
                pathname === to
                  ? 'bg-[#00ff87] text-[#37003c]'
                  : 'text-white/80 hover:text-white hover:bg-white/10'
              }`}
            >
              {label}
            </Link>
          ))}
        </div>
      </div>
    </nav>
  )
}
