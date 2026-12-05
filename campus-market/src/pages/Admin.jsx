import { useState, useEffect, useMemo, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'
import { optimize } from '../utils/image'
import Avatar from '../components/Avatar'

const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'
const fmtPrice = (p) => `${parseFloat(p || 0).toLocaleString('fr-FR')} DH`

const BADGES = {
  en_attente: { label: 'En attente', cls: 'bg-amber-100 text-amber-800' },
  traite: { label: 'Traité', cls: 'bg-green-100 text-green-800' },
  rejete: { label: 'Rejeté', cls: 'bg-gray-100 text-gray-600' },
  actif: { label: 'Actif', cls: 'bg-green-100 text-green-800' },
  bloque: { label: 'Bloqué', cls: 'bg-red-100 text-red-700' },
  admin: { label: 'Admin', cls: 'bg-orange-100 text-orange-800' },
  etudiant: { label: 'Étudiant', cls: 'bg-gray-100 text-gray-600' },
  disponible: { label: 'Disponible', cls: 'bg-green-100 text-green-800' },
  reserve: { label: 'Réservé', cls: 'bg-amber-100 text-amber-800' },
  vendu: { label: 'Vendu', cls: 'bg-gray-200 text-gray-700' },
  acceptee: { label: 'Acceptée', cls: 'bg-green-100 text-green-800' },
  terminee: { label: 'Terminée', cls: 'bg-teal-100 text-teal-800' },
  annulee: { label: 'Annulée', cls: 'bg-red-100 text-red-700' },
}

function Badge({ value }) {
  const b = BADGES[value] || { label: value, cls: 'bg-gray-100 text-gray-600' }
  return <span className={`inline-block px-2.5 py-1 rounded-full text-[11px] font-bold ${b.cls}`}>{b.label}</span>
}

function StatCard({ icon, label, value, hint, accent = 'text-primary bg-primary-tint' }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5 flex items-center gap-4 shadow-sm">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${accent}`}>
        <span className="material-symbols-outlined text-[24px]">{icon}</span>
      </div>
      <div className="min-w-0">
        <p className="font-headline text-[28px] leading-none text-gray-900">{value}</p>
        <p className="text-[13px] font-semibold text-gray-500 mt-1">{label}</p>
        {hint && <p className="text-[11px] text-gray-400 mt-0.5">{hint}</p>}
      </div>
    </div>
  )
}

function Bars({ title, items, total }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
      <h3 className="font-bold text-gray-900 mb-4">{title}</h3>
      {items.length === 0 ? (
        <p className="text-sm text-gray-400">Aucune donnée.</p>
      ) : (
        <div className="space-y-3">
          {items.map(i => (
            <div key={i.label}>
              <div className="flex justify-between text-[13px] font-semibold mb-1">
                <span className="text-gray-700">{i.label}</span>
                <span className="text-gray-400">{i.count}</span>
              </div>
              <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
                <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${total ? (i.count / total) * 100 : 0}%` }} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function Thumb({ src, size = 'w-11 h-11' }) {
  return (
    <div className={`${size} rounded-lg bg-gray-100 overflow-hidden shrink-0 flex items-center justify-center`}>
      {src
        ? <img src={optimize(src, 120)} alt="" className="w-full h-full object-cover" />
        : <span className="material-symbols-outlined text-gray-300 text-[20px]">image</span>}
    </div>
  )
}

function Empty({ text }) {
  return <p className="p-10 text-center text-gray-400 text-sm">{text}</p>
}

const inputCls = "px-4 py-2.5 rounded-full border border-gray-200 bg-white text-[13px] font-semibold text-gray-700 outline-none focus:border-primary"

export default function Admin() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const [tab, setTab] = useState('overview')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [data, setData] = useState({ stats: null, reports: [], users: [], products: [], orders: [] })

  const [toast, setToast] = useState(null)
  const [confirm, setConfirm] = useState(null)

  // Filtres
  const [reportFilter, setReportFilter] = useState('en_attente')
  const [userSearch, setUserSearch] = useState('')
  const [userFilter, setUserFilter] = useState('all')
  const [prodSearch, setProdSearch] = useState('')
  const [prodStatus, setProdStatus] = useState('all')
  const [prodCategory, setProdCategory] = useState('all')
  const [orderFilter, setOrderFilter] = useState('all')

  const notify = (message, type = 'success') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000)
  }

  const load = useCallback(async () => {
    try {
      const [stats, reports, users, products, orders] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/reports'),
        api.get('/admin/users'),
        api.get('/admin/products'),
        api.get('/admin/orders'),
      ])
      setData({ stats: stats.data, reports: reports.data, users: users.data, products: products.data, orders: orders.data })
      setError('')
    } catch (err) {
      setError(err.response?.data?.message || "Impossible de charger les données.")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  // Exécute une action, affiche le résultat, puis recharge les données
  const act = async (fn, successMsg) => {
    try {
      await fn()
      notify(successMsg)
      await load()
    } catch (err) {
      notify(err.response?.data?.message || 'Une erreur est survenue.', 'error')
    }
  }

  const ask = (opts) => setConfirm(opts)

  const deleteProduct = (id, title) =>
    ask({
      title: "Supprimer l'annonce ?",
      message: `« ${title} » sera supprimée définitivement, avec ses photos et ses signalements.`,
      confirmLabel: 'Supprimer',
      danger: true,
      onConfirm: () => act(() => api.delete(`/admin/products/${id}`), 'Annonce supprimée.'),
    })

  const toggleUser = (u) => {
    const block = u.status !== 'bloque'
    ask({
      title: block ? "Bloquer l'utilisateur ?" : "Débloquer l'utilisateur ?",
      message: block
        ? `${u.name} ne pourra plus se connecter. Son compte et ses annonces sont conservés.`
        : `${u.name} pourra de nouveau se connecter.`,
      confirmLabel: block ? 'Bloquer' : 'Débloquer',
      danger: block,
      onConfirm: () => act(() => api.put(`/admin/users/${u.id}/status`, { status: block ? 'bloque' : 'actif' }), block ? 'Utilisateur bloqué.' : 'Utilisateur débloqué.'),
    })
  }

  // ---------- Données filtrées ----------
  const { stats, reports, users, products, orders } = data

  const filteredReports = useMemo(
    () => reports.filter(r => reportFilter === 'all' || r.status === reportFilter),
    [reports, reportFilter]
  )

  const filteredUsers = useMemo(() => {
    const q = userSearch.toLowerCase()
    return users.filter(u =>
      (!q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)) &&
      (userFilter === 'all' || u.status === userFilter || u.role === userFilter)
    )
  }, [users, userSearch, userFilter])

  const categories = useMemo(() => [...new Set(products.map(p => p.category))], [products])

  const filteredProducts = useMemo(() => {
    const q = prodSearch.toLowerCase()
    return products.filter(p =>
      (!q || p.title.toLowerCase().includes(q) || p.seller_name.toLowerCase().includes(q)) &&
      (prodStatus === 'all' || p.status === prodStatus) &&
      (prodCategory === 'all' || p.category === prodCategory)
    )
  }, [products, prodSearch, prodStatus, prodCategory])

  const filteredOrders = useMemo(
    () => orders.filter(o => orderFilter === 'all' || o.status === orderFilter),
    [orders, orderFilter]
  )

  const countBy = (list, key) => {
    const map = {}
    list.forEach(i => { map[i[key]] = (map[i[key]] || 0) + 1 })
    return Object.entries(map).map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count)
  }
  const byStatus = countBy(products, 'status').map(i => ({ ...i, label: BADGES[i.label]?.label || i.label }))
  const byCampus = countBy(products, 'campus')

  const pendingReports = reports.filter(r => r.status === 'en_attente')

  const TABS = [
    { id: 'overview', label: "Vue d'ensemble", icon: 'dashboard' },
    { id: 'reports', label: 'Signalements', icon: 'flag', badge: stats?.reports_pending },
    { id: 'users', label: 'Utilisateurs', icon: 'group' },
    { id: 'products', label: 'Annonces', icon: 'sell' },
    { id: 'orders', label: 'Commandes', icon: 'receipt_long' },
  ]

  if (loading) return <div className="min-h-screen flex items-center justify-center text-gray-500">Chargement de l'administration...</div>

  return (
    <div className="min-h-screen bg-[#F8FAF8] font-sans text-gray-900">

      {/* HEADER */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-primary text-white inline-flex items-center justify-center">
              <span className="material-symbols-outlined text-[22px]">admin_panel_settings</span>
            </span>
            <span className="font-headline text-[20px] text-primary">Campus Market</span>
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-orange-100 text-orange-800 hidden sm:inline">Administration</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="hidden md:block text-sm text-gray-500">{user?.name}</span>
            <Link to="/" className="text-sm font-semibold text-gray-600 hover:text-primary flex items-center gap-1">
              <span className="material-symbols-outlined text-[18px]">storefront</span>
              <span className="hidden sm:inline">Voir le site</span>
            </Link>
            <button onClick={() => { logout(); navigate('/login') }} className="text-sm font-semibold text-gray-500 hover:text-red-600 flex items-center gap-1">
              <span className="material-symbols-outlined text-[18px]">logout</span>
              <span className="hidden sm:inline">Déconnexion</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 lg:px-8 py-8 flex flex-col gap-6">

        <div className="flex items-end justify-between gap-4 flex-wrap">
          <div>
            <h1 className="font-headline text-[34px]">Espace Administrateur</h1>
            <p className="text-gray-500 mt-1">Modérez les annonces, gérez les utilisateurs et suivez l'activité de la plateforme.</p>
          </div>
          <button onClick={load} className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-gray-200 bg-white text-sm font-semibold hover:bg-gray-50">
            <span className="material-symbols-outlined text-[18px]">refresh</span>Actualiser
          </button>
        </div>

        {error && <div className="p-4 rounded-2xl bg-red-50 text-red-700 text-sm font-semibold border border-red-100">{error}</div>}

        {/* ONGLETS */}
        <nav className="flex items-center gap-1 overflow-x-auto bg-white rounded-2xl border border-gray-100 p-1.5 w-full md:w-fit">
          {TABS.map(t => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-[14px] font-semibold transition-all ${
                tab === t.id ? 'bg-primary text-white shadow' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">{t.icon}</span>
              {t.label}
              {t.badge > 0 && (
                <span className={`min-w-5 h-5 px-1.5 rounded-full text-[11px] font-bold flex items-center justify-center ${tab === t.id ? 'bg-white text-primary' : 'bg-red-500 text-white'}`}>
                  {t.badge}
                </span>
              )}
            </button>
          ))}
        </nav>

        {/* ============ VUE D'ENSEMBLE ============ */}
        {tab === 'overview' && stats && (
          <div className="flex flex-col gap-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              <StatCard icon="group" label="Utilisateurs" value={stats.users} hint={`${stats.blocked_users} bloqué(s)`} />
              <StatCard icon="sell" label="Annonces" value={stats.products} hint={`${stats.products_available} disponibles • ${stats.products_sold} vendues`} accent="text-sky-700 bg-sky-50" />
              <StatCard icon="receipt_long" label="Commandes" value={stats.orders} hint={`${stats.orders_pending} en attente`} accent="text-violet-700 bg-violet-50" />
              <StatCard icon="flag" label="Signalements à traiter" value={stats.reports_pending} accent="text-red-700 bg-red-50" />
              <StatCard icon="payments" label="Volume des ventes" value={fmtPrice(stats.sales_volume)} hint="Commandes terminées" accent="text-emerald-700 bg-emerald-50" />
              <StatCard icon="check_circle" label="Annonces vendues" value={stats.products_sold} accent="text-amber-700 bg-amber-50" />
            </div>

            <div className="grid lg:grid-cols-3 gap-4">
              <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 shadow-sm">
                <div className="p-5 border-b border-gray-100 flex items-center justify-between">
                  <h3 className="font-bold">Signalements à traiter</h3>
                  <button onClick={() => setTab('reports')} className="text-sm font-semibold text-primary hover:underline">Tout voir</button>
                </div>
                {pendingReports.length === 0 ? (
                  <Empty text="Aucun signalement en attente. Tout est calme ✅" />
                ) : (
                  <ul className="divide-y divide-gray-100">
                    {pendingReports.slice(0, 5).map(r => (
                      <li key={r.id} className="p-4 flex items-center gap-4">
                        <Thumb src={r.product_image} />
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold truncate">{r.product_title}</p>
                          <p className="text-[13px] text-red-600 font-semibold truncate">{r.reason}</p>
                        </div>
                        <span className="text-xs text-gray-400 shrink-0">{fmtDate(r.created_at)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="flex flex-col gap-4">
                <Bars title="Annonces par statut" items={byStatus} total={products.length} />
                <Bars title="Annonces par campus" items={byCampus} total={products.length} />
              </div>
            </div>
          </div>
        )}

        {/* ============ SIGNALEMENTS ============ */}
        {tab === 'reports' && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-gray-100 flex flex-wrap gap-2">
              {[['en_attente', 'En attente'], ['traite', 'Traités'], ['rejete', 'Rejetés'], ['all', 'Tous']].map(([v, l]) => (
                <button key={v} onClick={() => setReportFilter(v)} className={`px-4 py-2 rounded-full text-[13px] font-semibold transition-all ${reportFilter === v ? 'bg-gray-900 text-white' : 'bg-gray-50 text-gray-600 hover:bg-gray-100'}`}>
                  {l}
                </button>
              ))}
            </div>
            {filteredReports.length === 0 ? <Empty text="Aucun signalement dans cette catégorie." /> : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-gray-50 text-gray-500 text-[12px] uppercase tracking-wide">
                    <tr>
                      <th className="p-4">Annonce</th><th className="p-4">Raison</th><th className="p-4">Vendeur</th>
                      <th className="p-4">Signalé par</th><th className="p-4">Date</th><th className="p-4">Statut</th><th className="p-4">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredReports.map(r => (
                      <tr key={r.id} className="hover:bg-gray-50/60">
                        <td className="p-4">
                          <Link to={`/produit/${r.product_id}`} target="_blank" className="flex items-center gap-3 hover:text-primary">
                            <Thumb src={r.product_image} />
                            <span className="font-semibold max-w-[200px] truncate">{r.product_title}</span>
                          </Link>
                        </td>
                        <td className="p-4 text-red-600 font-semibold max-w-[220px]">{r.reason}</td>
                        <td className="p-4 text-gray-600">{r.seller_name}</td>
                        <td className="p-4 text-gray-600">{r.reporter_name}</td>
                        <td className="p-4 text-gray-500 whitespace-nowrap">{fmtDate(r.created_at)}</td>
                        <td className="p-4"><Badge value={r.status} /></td>
                        <td className="p-4">
                          {r.status === 'en_attente' ? (
                            <div className="flex flex-wrap gap-2">
                              <button onClick={() => deleteProduct(r.product_id, r.product_title)} className="px-3 py-1.5 rounded-full bg-red-600 text-white text-xs font-bold hover:bg-red-700">Retirer l'annonce</button>
                              <button onClick={() => act(() => api.put(`/admin/reports/${r.id}`, { status: 'traite' }), 'Signalement marqué comme traité.')} className="px-3 py-1.5 rounded-full bg-primary text-white text-xs font-bold hover:opacity-90">Traité</button>
                              <button onClick={() => act(() => api.put(`/admin/reports/${r.id}`, { status: 'rejete' }), 'Signalement ignoré.')} className="px-3 py-1.5 rounded-full border border-gray-200 text-gray-600 text-xs font-bold hover:bg-gray-50">Ignorer</button>
                            </div>
                          ) : <span className="text-gray-300">—</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ============ UTILISATEURS ============ */}
        {tab === 'users' && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-gray-100 flex flex-wrap gap-3">
              <div className="relative">
                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-[18px]">search</span>
                <input value={userSearch} onChange={(e) => setUserSearch(e.target.value)} placeholder="Nom ou e-mail..." className={`${inputCls} pl-10 w-64`} />
              </div>
              <select value={userFilter} onChange={(e) => setUserFilter(e.target.value)} className={inputCls}>
                <option value="all">Tous</option>
                <option value="actif">Actifs</option>
                <option value="bloque">Bloqués</option>
                <option value="admin">Administrateurs</option>
              </select>
              <span className="ml-auto self-center text-sm text-gray-400">{filteredUsers.length} utilisateur(s)</span>
            </div>
            {filteredUsers.length === 0 ? <Empty text="Aucun utilisateur trouvé." /> : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-gray-50 text-gray-500 text-[12px] uppercase tracking-wide">
                    <tr>
                      <th className="p-4">Utilisateur</th><th className="p-4">Campus</th><th className="p-4">Annonces</th>
                      <th className="p-4">Signalements reçus</th><th className="p-4">Inscrit le</th><th className="p-4">Rôle</th><th className="p-4">Statut</th><th className="p-4">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredUsers.map(u => (
                      <tr key={u.id} className="hover:bg-gray-50/60">
                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            <Avatar name={u.name} url={u.avatar_url} size="w-10 h-10" width={100} />
                            <div className="min-w-0">
                              <p className="font-semibold truncate">{u.name}</p>
                              <p className="text-xs text-gray-400 truncate">{u.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="p-4 text-gray-600">{u.campus || '—'}</td>
                        <td className="p-4 font-semibold">{u.products_count}</td>
                        <td className="p-4">
                          <span className={`font-semibold ${u.reports_count > 0 ? 'text-red-600' : 'text-gray-400'}`}>{u.reports_count}</span>
                        </td>
                        <td className="p-4 text-gray-500 whitespace-nowrap">{fmtDate(u.created_at)}</td>
                        <td className="p-4"><Badge value={u.role} /></td>
                        <td className="p-4"><Badge value={u.status || 'actif'} /></td>
                        <td className="p-4">
                          {u.role === 'admin' || u.id === user.id ? <span className="text-gray-300">—</span> : (
                            <button onClick={() => toggleUser(u)} className={`px-3 py-1.5 rounded-full text-xs font-bold ${u.status === 'bloque' ? 'bg-primary text-white hover:opacity-90' : 'border border-red-200 text-red-600 hover:bg-red-50'}`}>
                              {u.status === 'bloque' ? 'Débloquer' : 'Bloquer'}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ============ ANNONCES ============ */}
        {tab === 'products' && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-gray-100 flex flex-wrap gap-3">
              <div className="relative">
                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-[18px]">search</span>
                <input value={prodSearch} onChange={(e) => setProdSearch(e.target.value)} placeholder="Titre ou vendeur..." className={`${inputCls} pl-10 w-64`} />
              </div>
              <select value={prodStatus} onChange={(e) => setProdStatus(e.target.value)} className={inputCls}>
                <option value="all">Tous les statuts</option>
                <option value="disponible">Disponible</option>
                <option value="reserve">Réservé</option>
                <option value="vendu">Vendu</option>
              </select>
              <select value={prodCategory} onChange={(e) => setProdCategory(e.target.value)} className={inputCls}>
                <option value="all">Toutes catégories</option>
                {categories.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              <span className="ml-auto self-center text-sm text-gray-400">{filteredProducts.length} annonce(s)</span>
            </div>
            {filteredProducts.length === 0 ? <Empty text="Aucune annonce trouvée." /> : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-gray-50 text-gray-500 text-[12px] uppercase tracking-wide">
                    <tr>
                      <th className="p-4">Annonce</th><th className="p-4">Vendeur</th><th className="p-4">Catégorie</th>
                      <th className="p-4">Prix</th><th className="p-4">Publiée le</th><th className="p-4">Statut</th><th className="p-4">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredProducts.map(p => (
                      <tr key={p.id} className="hover:bg-gray-50/60">
                        <td className="p-4">
                          <Link to={`/produit/${p.id}`} target="_blank" className="flex items-center gap-3 hover:text-primary">
                            <Thumb src={p.image_url} />
                            <span className="font-semibold max-w-[220px] truncate">{p.title}</span>
                          </Link>
                        </td>
                        <td className="p-4 text-gray-600">{p.seller_name}</td>
                        <td className="p-4 text-gray-600">{p.category}</td>
                        <td className="p-4 font-semibold text-primary whitespace-nowrap">{fmtPrice(p.price)}</td>
                        <td className="p-4 text-gray-500 whitespace-nowrap">{fmtDate(p.created_at)}</td>
                        <td className="p-4">
                          <select
                            value={p.status}
                            onChange={(e) => act(() => api.put(`/admin/products/${p.id}/status`, { status: e.target.value }), 'Statut mis à jour.')}
                            className="px-3 py-1.5 rounded-full border border-gray-200 bg-white text-xs font-bold outline-none cursor-pointer"
                          >
                            <option value="disponible">Disponible</option>
                            <option value="reserve">Réservé</option>
                            <option value="vendu">Vendu</option>
                          </select>
                        </td>
                        <td className="p-4">
                          <button onClick={() => deleteProduct(p.id, p.title)} className="px-3 py-1.5 rounded-full border border-red-200 text-red-600 text-xs font-bold hover:bg-red-50">Supprimer</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ============ COMMANDES ============ */}
        {tab === 'orders' && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-gray-100 flex flex-wrap gap-2">
              {[['all', 'Toutes'], ['en_attente', 'En attente'], ['acceptee', 'Acceptées'], ['terminee', 'Terminées'], ['annulee', 'Annulées']].map(([v, l]) => (
                <button key={v} onClick={() => setOrderFilter(v)} className={`px-4 py-2 rounded-full text-[13px] font-semibold transition-all ${orderFilter === v ? 'bg-gray-900 text-white' : 'bg-gray-50 text-gray-600 hover:bg-gray-100'}`}>
                  {l}
                </button>
              ))}
            </div>
            {filteredOrders.length === 0 ? <Empty text="Aucune commande." /> : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-gray-50 text-gray-500 text-[12px] uppercase tracking-wide">
                    <tr><th className="p-4">N°</th><th className="p-4">Article</th><th className="p-4">Acheteur</th><th className="p-4">Vendeur</th><th className="p-4">Montant</th><th className="p-4">Date</th><th className="p-4">Statut</th></tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredOrders.map(o => (
                      <tr key={o.id} className="hover:bg-gray-50/60">
                        <td className="p-4 font-mono text-xs text-gray-400">#CMD-{String(o.id).padStart(4, '0')}</td>
                        <td className="p-4 font-semibold max-w-[220px] truncate">{o.title}</td>
                        <td className="p-4 text-gray-600">{o.buyer_name}</td>
                        <td className="p-4 text-gray-600">{o.seller_name}</td>
                        <td className="p-4 font-semibold text-primary whitespace-nowrap">{fmtPrice(o.price)}</td>
                        <td className="p-4 text-gray-500 whitespace-nowrap">{fmtDate(o.created_at)}</td>
                        <td className="p-4"><Badge value={o.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </main>

      {/* TOAST */}
      {toast && (
        <div className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-[110] px-5 py-3 rounded-full shadow-xl text-sm font-semibold text-white flex items-center gap-2 animate-fade-in ${toast.type === 'error' ? 'bg-red-600' : 'bg-gray-900'}`}>
          <span className="material-symbols-outlined text-[18px]">{toast.type === 'error' ? 'error' : 'check_circle'}</span>
          {toast.message}
        </div>
      )}

      {/* CONFIRMATION */}
      {confirm && (
        <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in" onClick={() => setConfirm(null)}>
          <div className="bg-white rounded-3xl p-7 w-full max-w-md shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className={`w-12 h-12 rounded-full flex items-center justify-center mb-4 ${confirm.danger ? 'bg-red-50 text-red-600' : 'bg-primary-tint text-primary'}`}>
              <span className="material-symbols-outlined">{confirm.danger ? 'warning' : 'help'}</span>
            </div>
            <h3 className="font-bold text-xl mb-2">{confirm.title}</h3>
            <p className="text-gray-500 text-sm leading-relaxed mb-6">{confirm.message}</p>
            <div className="flex justify-end gap-3">
              <button onClick={() => setConfirm(null)} className="px-5 py-2.5 rounded-full border border-gray-200 font-semibold text-gray-600 hover:bg-gray-50">Annuler</button>
              <button
                onClick={() => { const fn = confirm.onConfirm; setConfirm(null); fn() }}
                className={`px-5 py-2.5 rounded-full font-bold text-white ${confirm.danger ? 'bg-red-600 hover:bg-red-700' : 'bg-primary hover:opacity-90'}`}
              >
                {confirm.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}