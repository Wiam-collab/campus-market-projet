import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Avatar from './Avatar'

export default function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const isActive = (path) => location.pathname === path
  const linkCls = (path) =>
    `px-5 py-2 rounded-full text-[14px] font-semibold transition-all ${
      isActive(path) ? 'bg-white text-primary shadow-sm' : 'text-gray-500 hover:text-gray-900'
    }`

  return (
    <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-lg border-b border-gray-100">
      <div className="max-w-7xl mx-auto px-4 lg:px-8 h-20 flex items-center justify-between gap-4">

        {/* Logo */}
        <Link to="/" className="flex items-center gap-2.5 shrink-0 group">
          <div className="w-10 h-10 rounded-xl bg-primary text-white flex items-center justify-center shadow-lg shadow-primary/20 group-hover:scale-105 transition-transform duration-300">
            <span className="material-symbols-outlined text-[22px]">storefront</span>
          </div>
          <span className="font-headline text-[22px] text-gray-900 tracking-tight">Campus Market</span>
        </Link>

        {/* Liens centraux */}
        <nav className="hidden md:flex items-center gap-1 bg-gray-50/50 p-1.5 rounded-full border border-gray-100">
          <Link to="/" className={linkCls('/')}>Explorer</Link>

          {user && (
            <>
              <Link to="/dashboard" className={linkCls('/dashboard')}>Mon Espace</Link>
              <Link to="/commandes" className={linkCls('/commandes')}>Commandes</Link>
              <Link to="/favoris" className={linkCls('/favoris')}>Favoris</Link>
              <Link to="/messagerie" className={linkCls('/messagerie')}>Messages</Link>
              {user.role === 'admin' && (
                <Link to="/admin" className={`${linkCls('/admin')} flex items-center gap-1`}>
                  <span className="material-symbols-outlined text-[16px]">admin_panel_settings</span>
                  Administration
                </Link>
              )}
            </>
          )}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            to={user ? '/publier' : '/login'}
            className="hidden sm:flex items-center gap-2 px-5 py-2.5 rounded-full bg-gray-900 text-white font-semibold text-[14px] hover:bg-gray-800 hover:shadow-lg transition-all duration-300"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            Vendre un article
          </Link>

          {user ? (
            <div className="flex items-center gap-3 pl-3 border-l border-gray-200">
              <Link to="/profil" className="flex items-center gap-2 group" title="Mon profil">
                <Avatar
                  name={user.name}
                  url={user.avatar_url}
                  size="w-10 h-10"
                  className="ring-2 ring-transparent group-hover:ring-primary/30 transition-all"
                />
                <span className="hidden xl:block text-sm font-semibold text-gray-700 max-w-[120px] truncate">{user.name}</span>
              </Link>
              <button
                onClick={() => { logout(); navigate('/') }}
                className="text-[13px] font-semibold text-gray-400 hover:text-red-500 transition-colors hidden lg:block"
              >
                Déconnexion
              </button>
            </div>
          ) : (
            <Link to="/login" className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center text-gray-600 hover:bg-gray-200 transition-colors" title="Connexion">
              <span className="material-symbols-outlined text-[20px]">person</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  )
}