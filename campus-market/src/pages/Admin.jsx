import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../services/api'

const fmtPrice = (v) => Number(v || 0).toLocaleString('fr-FR')
const fmtDate = (d) =>
  new Date(d).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })

const BADGES = {
  disponible: ['Disponible', 'bg-emerald-50 text-emerald-700 ring-emerald-200'],
  reserve: ['Réservé', 'bg-amber-50 text-amber-700 ring-amber-200'],
  vendu: ['Vendu', 'bg-gray-100 text-gray-600 ring-gray-200'],
  retire: ['Retiré', 'bg-red-50 text-red-700 ring-red-200'],
  actif: ['Actif', 'bg-emerald-50 text-emerald-700 ring-emerald-200'],
  bloque: ['Bloqué', 'bg-red-50 text-red-700 ring-red-200'],
  en_attente: ['En attente', 'bg-amber-50 text-amber-700 ring-amber-200'],
  traite: ['Traité', 'bg-emerald-50 text-emerald-700 ring-emerald-200'],
  rejete: ['Rejeté', 'bg-gray-100 text-gray-600 ring-gray-200'],
  acceptee: ['Acceptée', 'bg-sky-50 text-sky-700 ring-sky-200'],
  livree: ['Produit remis', 'bg-indigo-50 text-indigo-700 ring-indigo-200'],
  terminee: ['Terminée', 'bg-emerald-50 text-emerald-700 ring-emerald-200'],
  annulee: ['Annulée', 'bg-red-50 text-red-700 ring-red-200'],
}

function Badge({ status }) {
  const [label, cls] = BADGES[status] || [status, 'bg-gray-100 text-gray-600 ring-gray-200']
  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold ring-1 whitespace-nowrap ${cls}`}>
      {label}
    </span>
  )
}

function Avatar({ name, url }) {
  if (url) return <img src={url} alt="" className="w-9 h-9 rounded-full object-cover shrink-0" />
  return (
    <div className="w-9 h-9 rounded-full bg-primary-tint text-primary flex items-center justify-center font-bold shrink-0">
      {(name || '?').charAt(0).toUpperCase()}
    </div>
  )
}

function StatCard({ icon, label, value, sub }) {
  return (
    <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-5 flex items-center gap-4">
      <div className="w-12 h-12 rounded-2xl bg-primary-tint text-primary flex items-center justify-center shrink-0">
        <span className="material-symbols-outlined text-[24px]">{icon}</span>
      </div>
      <div className="min-w-0">
        <p className="text-xs font-semibold text-gray-500">{label}</p>
        <p className="text-[24px] font-extrabold text-gray-900 tabular-nums leading-tight truncate">{value}</p>
        {sub && <p className="text-xs text-gray-400 font-medium">{sub}</p>}
      </div>
    </div>
  )
}

function Table({ headers, children, empty, isEmpty }) {
  return (
    <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden animate-fade-in">
      {isEmpty ? (
        <p className="p-12 text-center text-gray-400 font-medium">{empty}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[760px]">
            <thead>
              <tr className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                {headers.map((h) => <th key={h} className="px-6 py-4 font-bold">{h}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm">{children}</tbody>
          </table>
        </div>
      )}
    </div>
  )
}

const btn = (tone) => {
  const tones = {
    primary: 'bg-primary text-white hover:bg-primary-container',
    red: 'bg-red-50 text-red-600 hover:bg-red-100',
    gray: 'bg-gray-100 text-gray-700 hover:bg-gray-200',
  }
  return `px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors ${tones[tone]}`
}

const EMPTY_STATS = {
  users: 0, blocked_users: 0, products: 0, products_available: 0, products_sold: 0,
  orders: 0, orders_pending: 0, reports_pending: 0, sales_volume: 0,
}

export default function Admin() {
  const { logout } = useAuth()
  const navigate = useNavigate()

  const [activeTab, setActiveTab] = useState('stats')
  const [stats, setStats] = useState(EMPTY_STATS)
  const [reports, setReports] = useState([])
  const [users, setUsers] = useState([])
  const [products, setProducts] = useState([])
  const [orders, setOrders] = useState([])
  const [reportFilter, setReportFilter] = useState('en_attente')
  const [errors, setErrors] = useState([])
  const [authError, setAuthError] = useState('')
  const [loading, setLoading] = useState(true)

  // Chaque requête est indépendante : une erreur ne vide pas les autres onglets
  const load = async () => {
    if (!localStorage.getItem('token')) {
      setAuthError("Vous n'êtes pas connecté. Veuillez vous reconnecter.")
      setLoading(false)
      return
    }

    const jobs = [
      ['Statistiques', api.get('/admin/stats'), (d) => setStats({ ...EMPTY_STATS, ...d })],
      ['Signalements', api.get('/admin/reports'), setReports],
      ['Utilisateurs', api.get('/admin/users'), setUsers],
      ['Annonces', api.get('/admin/products'), setProducts],
      ['Commandes', api.get('/admin/orders'), setOrders],
    ]
    const results = await Promise.allSettled(jobs.map((j) => j[1]))

    const failed = []
    let denied = ''
    results.forEach((res, i) => {
      if (res.status === 'fulfilled') {
        jobs[i][2](res.value.data)
      } else {
        failed.push(jobs[i][0])
        const code = res.reason?.response?.status
        if (code === 401 || code === 403) denied = res.reason.response.data?.message || 'Accès refusé.'
      }
    })
    setErrors(failed)
    setAuthError(denied)
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const run = async (request, confirmText) => {
    if (confirmText && !window.confirm(confirmText)) return
    try {
      await request()
      await load()
    } catch (error) {
      alert(error.response?.data?.message || 'Une erreur est survenue.')
    }
  }

  const setReportStatus = (id, status) => run(() => api.put(`/admin/reports/${id}`, { status }))

  const deleteFromReport = (r) =>
    run(async () => {
      await api.put(`/admin/reports/${r.id}`, { status: 'traite' })
      await api.delete(`/admin/products/${r.product_id}`)
    }, `Supprimer définitivement l'annonce « ${r.product_title} » ?`)

  const toggleBlock = (u) =>
    run(
      () => api.put(`/admin/users/${u.id}/status`, { status: u.status === 'bloque' ? 'actif' : 'bloque' }),
      u.status === 'bloque' ? null : `Bloquer ${u.name} ? Il ne pourra plus se connecter.`
    )

  const setProductStatus = (p, status) => run(() => api.put(`/admin/products/${p.id}/status`, { status }))

  const deleteProduct = (p) =>
    run(() => api.delete(`/admin/products/${p.id}`), `Supprimer définitivement « ${p.title} » ?`)

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAF8] flex items-center justify-center text-gray-400 font-medium">
        Chargement du tableau de bord...
      </div>
    )
  }

  const pendingReports = Number(stats.reports_pending)
  const tabs = [
    { id: 'stats', label: 'Statistiques', icon: 'monitoring' },
    { id: 'reports', label: 'Signalements', icon: 'flag', badge: pendingReports },
    { id: 'users', label: 'Utilisateurs', icon: 'group' },
    { id: 'products', label: 'Annonces', icon: 'sell' },
    { id: 'orders', label: 'Commandes', icon: 'receipt_long' },
  ]

  const visibleReports = reports.filter((r) =>
    reportFilter === 'all' ? true : reportFilter === 'en_attente' ? r.status === 'en_attente' : r.status !== 'en_attente'
  )

  return (
    <div className="min-h-screen bg-[#F8FAF8] font-sans text-gray-900">
      <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-lg border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 lg:px-8 h-20 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary text-white flex items-center justify-center shadow-lg shadow-primary/20">
              <span className="material-symbols-outlined text-[22px]">admin_panel_settings</span>
            </div>
            <span className="font-headline text-[22px] tracking-tight">Campus Market</span>
            <span className="hidden sm:inline px-3 py-1 rounded-full bg-secondary-container text-on-secondary-container text-[11px] font-bold">
              Administration
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/" className="px-4 py-2 rounded-full border border-gray-200 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors">
              Voir le site
            </Link>
            <button
              onClick={() => { logout(); navigate('/') }}
              className="px-4 py-2 rounded-full text-sm font-semibold text-gray-500 hover:text-red-600 hover:bg-red-50 transition-colors"
            >
              Déconnexion
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 lg:px-8 py-10 flex flex-col gap-8">
        <div>
          <h1 className="font-headline text-[36px]">Espace administrateur</h1>
          <p className="text-gray-500 font-medium mt-1">Modérez la plateforme et suivez son activité.</p>
        </div>

        {authError && (
          <div className="p-4 rounded-2xl bg-red-50 text-red-700 text-sm font-semibold flex items-start gap-2">
            <span className="material-symbols-outlined text-[20px] shrink-0">lock</span>
            <span>{authError} Déconnectez-vous puis reconnectez-vous avec le compte administrateur.</span>
          </div>
        )}

        {!authError && errors.length > 0 && (
          <div className="p-4 rounded-2xl bg-amber-50 text-amber-800 text-sm font-semibold flex items-start gap-2">
            <span className="material-symbols-outlined text-[20px] shrink-0">warning</span>
            <span>Impossible de charger : {errors.join(', ')}. Les autres onglets restent disponibles.</span>
          </div>
        )}

        <nav className="flex items-center gap-1 bg-white p-1.5 rounded-full border border-gray-100 shadow-sm self-start max-w-full overflow-x-auto">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-[14px] font-semibold whitespace-nowrap transition-all ${
                activeTab === t.id ? 'bg-gray-900 text-white shadow-md' : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">{t.icon}</span>
              {t.label}
              {t.badge > 0 && (
                <span className="min-w-[20px] px-1.5 py-0.5 rounded-full bg-red-500 text-white text-[11px] font-bold text-center">
                  {t.badge}
                </span>
              )}
            </button>
          ))}
        </nav>

        {/* STATISTIQUES */}
        {activeTab === 'stats' && (
          <div className="flex flex-col gap-6 animate-fade-in">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard icon="group" label="Utilisateurs" value={Number(stats.users)} sub={`${Number(stats.blocked_users)} bloqué(s)`} />
              <StatCard icon="sell" label="Annonces" value={Number(stats.products)} sub={`${Number(stats.products_available)} disponible(s)`} />
              <StatCard icon="receipt_long" label="Commandes" value={Number(stats.orders)} sub={`${Number(stats.orders_pending)} en attente`} />
              <StatCard icon="payments" label="Volume de ventes" value={`${fmtPrice(stats.sales_volume)} DH`} sub={`${Number(stats.products_sold)} article(s) vendu(s)`} />
            </div>

            {pendingReports > 0 && (
              <button
                onClick={() => setActiveTab('reports')}
                className="flex items-center gap-4 p-5 rounded-3xl bg-red-50 border border-red-100 text-left hover:bg-red-100/70 transition-colors"
              >
                <div className="w-12 h-12 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[24px]">flag</span>
                </div>
                <div className="flex-1">
                  <p className="font-bold text-red-700">{pendingReports} signalement(s) en attente de traitement</p>
                  <p className="text-sm text-red-600/80">Cliquez pour les consulter.</p>
                </div>
                <span className="material-symbols-outlined text-red-400">arrow_forward</span>
              </button>
            )}
          </div>
        )}

        {/* SIGNALEMENTS */}
        {activeTab === 'reports' && (
          <div className="flex flex-col gap-4">
            <div className="inline-flex self-start gap-1 bg-white p-1 rounded-full border border-gray-100">
              {[
                { id: 'en_attente', label: 'En attente' },
                { id: 'done', label: 'Traités' },
                { id: 'all', label: 'Tous' },
              ].map((f) => (
                <button
                  key={f.id}
                  onClick={() => setReportFilter(f.id)}
                  className={`px-4 py-1.5 rounded-full text-sm font-semibold transition-all ${
                    reportFilter === f.id ? 'bg-primary text-white' : 'text-gray-500 hover:text-gray-900'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <Table
              headers={['Annonce signalée', 'Raison', 'Signalé par', 'Vendeur', 'Date', 'Statut', 'Actions']}
              isEmpty={visibleReports.length === 0}
              empty="Aucun signalement dans cette catégorie."
            >
              {visibleReports.map((r) => (
                <tr key={r.id} className="hover:bg-gray-50/60 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      {r.product_image && <img src={r.product_image} alt="" className="w-11 h-11 rounded-xl object-cover shrink-0" />}
                      <div>
                        <Link to={`/produit/${r.product_id}`} className="font-semibold text-gray-900 hover:text-primary">
                          {r.product_title}
                        </Link>
                        <p className="text-xs text-gray-400 font-medium">{fmtPrice(r.product_price)} DH</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-red-600 font-semibold max-w-[220px]">{r.reason}</td>
                  <td className="px-6 py-4 text-gray-600">{r.reporter_name}</td>
                  <td className="px-6 py-4 text-gray-600">{r.seller_name}</td>
                  <td className="px-6 py-4 text-gray-500">{fmtDate(r.created_at)}</td>
                  <td className="px-6 py-4"><Badge status={r.status} /></td>
                  <td className="px-6 py-4">
                    {r.status === 'en_attente' ? (
                      <div className="flex flex-wrap gap-2">
                        <button onClick={() => deleteFromReport(r)} className={btn('red')}>Supprimer l'annonce</button>
                        <button onClick={() => setReportStatus(r.id, 'traite')} className={btn('primary')}>Marquer traité</button>
                        <button onClick={() => setReportStatus(r.id, 'rejete')} className={btn('gray')}>Rejeter</button>
                      </div>
                    ) : (
                      <span className="text-xs text-gray-400 font-medium">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </Table>
          </div>
        )}

        {/* UTILISATEURS */}
        {activeTab === 'users' && (
          <Table
            headers={['Étudiant', 'E-mail', 'Campus', 'Annonces', 'Signalements', 'Inscrit le', 'Statut', 'Action']}
            isEmpty={users.length === 0}
            empty="Aucun utilisateur."
          >
            {users.map((u) => (
              <tr key={u.id} className="hover:bg-gray-50/60 transition-colors">
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <Avatar name={u.name} url={u.avatar_url} />
                    <div>
                      <p className="font-semibold text-gray-900">{u.name}</p>
                      {u.role === 'admin' && <span className="text-[11px] font-bold text-secondary">ADMIN</span>}
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 text-gray-600">{u.email}</td>
                <td className="px-6 py-4 text-gray-600">{u.campus || '—'}</td>
                <td className="px-6 py-4 text-gray-600 tabular-nums">{u.products_count}</td>
                <td className="px-6 py-4 tabular-nums">
                  <span className={Number(u.reports_count) > 0 ? 'font-bold text-red-600' : 'text-gray-400'}>{u.reports_count}</span>
                </td>
                <td className="px-6 py-4 text-gray-500">{fmtDate(u.created_at)}</td>
                <td className="px-6 py-4"><Badge status={u.status === 'bloque' ? 'bloque' : 'actif'} /></td>
                <td className="px-6 py-4">
                  {u.role === 'admin' ? (
                    <span className="text-xs text-gray-400 font-medium">—</span>
                  ) : (
                    <button onClick={() => toggleBlock(u)} className={btn(u.status === 'bloque' ? 'primary' : 'red')}>
                      {u.status === 'bloque' ? 'Débloquer' : 'Bloquer'}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </Table>
        )}

        {/* ANNONCES */}
        {activeTab === 'products' && (
          <Table
            headers={['Annonce', 'Vendeur', 'Catégorie', 'Campus', 'Prix', 'Statut', 'Actions']}
            isEmpty={products.length === 0}
            empty="Aucune annonce."
          >
            {products.map((p) => (
              <tr key={p.id} className="hover:bg-gray-50/60 transition-colors">
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    {p.image_url ? (
                      <img src={p.image_url} alt="" className="w-11 h-11 rounded-xl object-cover shrink-0" />
                    ) : (
                      <div className="w-11 h-11 rounded-xl bg-gray-100 shrink-0"></div>
                    )}
                    <Link to={`/produit/${p.id}`} className="font-semibold text-gray-900 hover:text-primary">{p.title}</Link>
                  </div>
                </td>
                <td className="px-6 py-4 text-gray-600">{p.seller_name}</td>
                <td className="px-6 py-4 text-gray-600">{p.category}</td>
                <td className="px-6 py-4 text-gray-600">{p.campus}</td>
                <td className="px-6 py-4 font-bold text-primary tabular-nums">{fmtPrice(p.price)} DH</td>
                <td className="px-6 py-4"><Badge status={p.status} /></td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2">
                    <select
                      value={['disponible', 'reserve', 'vendu'].includes(p.status) ? p.status : ''}
                      onChange={(e) => e.target.value && setProductStatus(p, e.target.value)}
                      className="px-3 py-1.5 rounded-full border border-gray-200 bg-white text-xs font-bold text-gray-700 outline-none cursor-pointer"
                    >
                      {!['disponible', 'reserve', 'vendu'].includes(p.status) && <option value="">{p.status}</option>}
                      <option value="disponible">Disponible</option>
                      <option value="reserve">Réservé</option>
                      <option value="vendu">Vendu</option>
                    </select>
                    <button onClick={() => deleteProduct(p)} className={btn('red')}>Supprimer</button>
                  </div>
                </td>
              </tr>
            ))}
          </Table>
        )}

        {/* COMMANDES */}
        {activeTab === 'orders' && (
          <Table
            headers={['Commande', 'Article', 'Acheteur', 'Vendeur', 'Date', 'Montant', 'Statut']}
            isEmpty={orders.length === 0}
            empty="Aucune commande."
          >
            {orders.map((o) => (
              <tr key={o.id} className="hover:bg-gray-50/60 transition-colors">
                <td className="px-6 py-4 font-mono text-xs text-gray-400">#CMD-{String(o.id).padStart(4, '0')}</td>
                <td className="px-6 py-4 font-semibold text-gray-900">{o.title}</td>
                <td className="px-6 py-4 text-gray-600">{o.buyer_name}</td>
                <td className="px-6 py-4 text-gray-600">{o.seller_name}</td>
                <td className="px-6 py-4 text-gray-500">{fmtDate(o.created_at)}</td>
                <td className="px-6 py-4 font-bold text-primary tabular-nums">{fmtPrice(o.price)} DH</td>
                <td className="px-6 py-4"><Badge status={o.status} /></td>
              </tr>
            ))}
          </Table>
        )}
      </main>
    </div>
  )
}