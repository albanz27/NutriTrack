import { HashRouter, NavLink, Route, Routes } from 'react-router-dom'
import { Icons, ToastHost } from './components/ui'
import { useStore } from './lib/store'
import Onboarding from './pages/Onboarding'
import ProfilePage from './pages/ProfilePage'
import Progress from './pages/Progress'
import Recipes from './pages/Recipes'
import Today from './pages/Today'

// ─────────────────────────────────────────────────────────────
// COMPONENTE PRINCIPALE
// Se non hai ancora un profilo mostriamo il questionario,
// altrimenti l'app con le 4 schede. Il "router" decide quale
// pagina mostrare in base all'indirizzo (es. #/ricette).
// ─────────────────────────────────────────────────────────────

const TABS = [
  { to: '/', label: 'Oggi', icon: Icons.today },
  { to: '/andamento', label: 'Andamento', icon: Icons.chart },
  { to: '/ricette', label: 'Ricette', icon: Icons.book },
  { to: '/profilo', label: 'Profilo', icon: Icons.person },
]

export default function App() {
  const { profile } = useStore()

  if (!profile) return <Onboarding />

  return (
    <HashRouter>
      <div className="app">
        <nav className="tabbar">
          {TABS.map((t) => (
            <NavLink key={t.to} to={t.to} end className={({ isActive }) => `tab ${isActive ? 'active' : ''}`}>
              {t.icon}
              <span>{t.label}</span>
            </NavLink>
          ))}
        </nav>
        <main className="main">
          <Routes>
            <Route path="/" element={<Today />} />
            <Route path="/andamento" element={<Progress />} />
            <Route path="/ricette" element={<Recipes />} />
            <Route path="/profilo" element={<ProfilePage />} />
          </Routes>
        </main>
      </div>
      <ToastHost />
    </HashRouter>
  )
}
