import { useState, useEffect, useMemo, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../services/api'

/* ---------- Utilitaires ---------- */
const fmtPrice = (v) => Number(v || 0).toLocaleString('fr-FR')
const fmtDate = (d) =>
  new Date(d).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })
const timeAgo = (d) => {
  const s = Math.floor((Date.now() - new Date(d).getTime()) / 1000)
  if (s < 60) return "à l'instant"
  if (s < 3600) return `il y a ${Math.floor(s / 60)} min`
  if (s < 86400) return `il y a ${Math.floor(s / 3600)} h`
  if (s < 86400 * 30) return `il y a ${Math.floor(s / 86400)} j`
  return fmtDate(d)
}
const norm = (s) => String(s || '').toLowerCase()
const PAGE_SIZE = 8

const exportCsv = (filename, rows) => {
  if (!rows.length) return
  const headers = Object.keys(rows[0])
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const csv = [headers.join(';'), ...rows.map((r) => headers.map((h) => esc(r[h])).join(';'))].join('\n')
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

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

const STATUS_COLORS = {
  disponible: '#10b981',
  reserve: '#f59e0b',
  vendu: '#6b7280',
  retire: '#ef4444',
}

/* ---------- Petits composants ---------- */
function Badge({ status }) {
  const [label, cls] = BADGES[status] || [status, 'bg-gray-100 text-gray-600 ring-gray-200']
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ring-1 whitespace-nowrap ${cls}`}>
      {label}
    </span>
  )
}

function Avatar({ name, url, size = 'w-10 h-10' }) {
  if (url) return <img src={url} alt="" className={`${size} rounded-full object-cover shrink-0`} />
  return (
    <div className={`${size} rounded-full bg-gradient-to-br from-primary to-emerald-600 text-white flex items-center justify-center font-bold shrink-0`}>
      {(name || '?').charAt(0).toUpperCase()}
    </div>
  )
}

function Thumb({ url, className = 'w-12 h-12' }) {
  return url ? (
    <img src={url} alt="" className={`${className} rounded-xl object-cover shrink-0 bg-gray-100`} />
  ) : (
    <div className={`${className} rounded-xl bg-gray-100 flex items-center justify-center shrink-0`}>
      <span className="material-symbols-outlined text-gray-300 text-[20px]">image</span>
    </div>
  )
}

function Card({ title, subtitle, action, children, className = '' }) {
  return (
    <section className={`bg-white rounded-3xl border border-gray-100 shadow-[0_2px_12px_rgba(0,69,65,0.05)] min-w-0 ${className}`}>
      {(title || action) && (
        <header className="px-6 pt-6 pb-2 flex items-start justify-between gap-4">
          <div>
            <h3 className="font-bold text-gray-900">{title}</h3>
            {subtitle && <p className="text-xs text-gray-400 font-medium mt-0.5">{subtitle}</p>}
          </div>
          {action}
        </header>
      )}
      <div className="p-6 pt-4">{children}</div>
    </section>
  )
}

function Kpi({ icon, label, value, sub, tone = 'default' }) {
  const featured = tone === 'featured'
  return (
    <div className={`relative overflow-hidden rounded-3xl p-5 border ${
      featured
        ? 'bg-gradient-to-br from-primary via-primary to-emerald-700 text-white border-transparent shadow-xl shadow-primary/20'
        : 'bg-white border-gray-100 shadow-[0_2px_12px_rgba(0,69,65,0.05)]'
    }`}>
      {featured && <div className="absolute -top-10 -right-10 w-32 h-32 rounded-full bg-white/10"></div>}
      <div className={`relative w-11 h-11 rounded-2xl flex items-center justify-center mb-4 ${
        featured ? 'bg-white/15' : 'bg-primary-tint text-primary'
      }`}>
        <span className="material-symbols-outlined text-[22px]">{icon}</span>
      </div>
      <p className={`relative text-xs font-semibold ${featured ? 'text-white/70' : 'text-gray-500'}`}>{label}</p>
      <p className="relative text-[28px] font-extrabold tabular-nums leading-tight mt-0.5 truncate">{value}</p>
      {sub && <p className={`relative text-xs font-medium mt-1 ${featured ? 'text-white/70' : 'text-gray-400'}`}>{sub}</p>}
    </div>
  )
}

/* CORRIGÉ : la légende passe sous le graphique quand la carte est étroite,
   les libellés se tronquent et les chiffres restent toujours visibles */
function Donut({ items, centerLabel }) {
  const total = items.reduce((s, i) => s + i.value, 0)
  let offset = 0
  return (
    <div className="flex flex-col sm:flex-row 2xl:flex-col items-center gap-6">
      <div className="relative w-40 h-40 shrink-0">
        <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
          <circle cx="18" cy="18" r="15.9155" fill="none" stroke="#f3f4f6" strokeWidth="4" />
          {total > 0 &&
            items.map((i) => {
              const pct = (i.value / total) * 100
              const el = (
                <circle
                  key={i.label}
                  cx="18" cy="18" r="15.9155" fill="none"
                  stroke={i.color} strokeWidth="4"
                  strokeDasharray={`${pct} ${100 - pct}`}
                  strokeDashoffset={-offset}
                />
              )
              offset += pct
              return el
            })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-extrabold text-gray-900 tabular-nums">{total}</span>
          <span className="text-[11px] font-semibold text-gray-400">{centerLabel}</span>
        </div>
      </div>
      <ul className="flex-1 min-w-0 w-full flex flex-col gap-2.5">
        {items.map((i) => (
          <li key={i.label} className="flex items-center justify-between gap-3 text-sm">
            <span className="flex items-center gap-2 min-w-0 font-semibold text-gray-700">
              <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: i.color }}></span>
              <span className="truncate">{i.label}</span>
            </span>
            <span className="font-bold text-gray-900 tabular-nums shrink-0">{i.value}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function HBars({ items }) {
  const max = Math.max(1, ...items.map((i) => i.value))
  if (items.length === 0) return <p className="text-sm text-gray-400">Aucune donnée.</p>
  return (
    <ul className="flex flex-col gap-4">
      {items.map((i) => (
        <li key={i.label}>
          <div className="flex justify-between gap-3 text-sm mb-1.5">
            <span className="font-semibold text-gray-700 truncate">{i.label}</span>
            <span className="font-bold text-gray-900 tabular-nums shrink-0">{i.value}</span>
          </div>
          <div className="h-2.5 rounded-full bg-gray-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-primary to-emerald-500 transition-all duration-700"
              style={{ width: `${(i.value / max) * 100}%` }}
            ></div>
          </div>
        </li>
      ))}
    </ul>
  )
}

function Columns({ items }) {
  const max = Math.max(1, ...items.map((i) => i.value))
  return (
    <div className="flex items-end justify-between gap-2 h-40">
      {items.map((i) => (
        <div key={i.label} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
          <span className="text-[11px] font-bold text-gray-500 tabular-nums">{i.value}</span>
          <div
            className="w-full rounded-t-xl bg-gradient-to-t from-primary to-emerald-400 transition-all duration-700 min-h-[4px]"
            style={{ height: `${Math.max(3, (i.value / max) * 100)}%` }}
          ></div>
          <span className="text-[11px] font-semibold text-gray-400 capitalize">{i.label}</span>
        </div>
      ))}
    </div>
  )
}

function Empty({ icon, title, text }) {
  return (
    <div className="py-16 text-center">
      <div className="w-16 h-16 rounded-full bg-primary-tint text-primary flex items-center justify-center mx-auto mb-4">
        <span className="material-symbols-outlined text-[30px]">{icon}</span>
      </div>
      <p className="font-bold text-gray-800">{title}</p>
      {text && <p className="text-sm text-gray-400 mt-1">{text}</p>}
    </div>
  )
}

function Toolbar({ q, setQ, placeholder, children, count, onExport }) {
  return (
    <div className="px-5 py-4 flex flex-col lg:flex-row lg:items-center gap-3 border-b border-gray-100">
      <div className="flex items-center gap-2 flex-1 min-w-0 px-4 py-2.5 rounded-full bg-gray-50 border border-transparent focus-within:bg-white focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/10 transition-all">
        <span className="material-symbols-outlined text-gray-400 text-[20px]">search</span>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={placeholder}
          className="flex-1 bg-transparent outline-none text-sm text-gray-800 placeholder-gray-400 min-w-0"
        />
        {q && (
          <button onClick={() => setQ('')} className="text-gray-400 hover:text-gray-700" aria-label="Effacer">
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {children}
        <span className="text-xs font-semibold text-gray-400 px-2 tabular-nums">{count} résultat(s)</span>
        {onExport && (
          <button onClick={onExport} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-gray-200 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors">
            <span className="material-symbols-outlined text-[18px]">download</span>
            CSV
          </button>
        )}
      </div>
    </div>
  )
}

const selectClass =
  'px-4 py-2.5 rounded-full border border-gray-200 bg-white text-sm font-semibold text-gray-700 outline-none cursor-pointer hover:border-gray-300 focus:border-primary'

function Pagination({ page, setPage, total }) {
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  if (total <= PAGE_SIZE) return null
  const from = (page - 1) * PAGE_SIZE + 1
  const to = Math.min(total, page * PAGE_SIZE)
  return (
    <div className="px-5 py-4 border-t border-gray-100 flex items-center justify-between">
      <p className="text-xs font-semibold text-gray-400">{from}–{to} sur {total}</p>
      <div className="flex items-center gap-1">
        <button
          disabled={page === 1}
          onClick={() => setPage(page - 1)}
          className="w-9 h-9 rounded-full flex items-center justify-center text-gray-600 hover:bg-gray-100 disabled:opacity-30 disabled:hover:bg-transparent"
          aria-label="Page précédente"
        >
          <span className="material-symbols-outlined text-[20px]">chevron_left</span>
        </button>
        <span className="text-sm font-bold text-gray-700 px-2 tabular-nums">{page} / {pages}</span>
        <button
          disabled={page === pages}
          onClick={() => setPage(page + 1)}
          className="w-9 h-9 rounded-full flex items-center justify-center text-gray-600 hover:bg-gray-100 disabled:opacity-30 disabled:hover:bg-transparent"
          aria-label="Page suivante"
        >
          <span className="material-symbols-outlined text-[20px]">chevron_right</span>
        </button>
      </div>
    </div>
  )
}

function DataTable({ headers, children }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse min-w-[820px]">
        <thead>
          <tr className="text-[11px] uppercase tracking-wider text-gray-400">
            {headers.map((h) => (
              <th key={h} className="px-6 py-3.5 font-bold bg-gray-50/70">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100 text-sm">{children}</tbody>
      </table>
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

const TAB_META = {
  overview: { title: "Vue d'ensemble", text: "Suivez l'activité de la plateforme en un coup d'œil." },
  reports: { title: 'Signalements', text: 'Examinez et traitez les annonces signalées par la communauté.' },
  users: { title: 'Utilisateurs', text: 'Consultez les comptes et bloquez les comportements abusifs.' },
  products: { title: 'Annonces', text: 'Modérez les annonces publiées sur le campus.' },
  orders: { title: 'Commandes', text: 'Suivez toutes les transactions entre étudiants.' },
}

/* ---------- Page ---------- */
export default function Admin() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const [tab, setTab] = useState('overview')
  const [stats, setStats] = useState(EMPTY_STATS)
  const [reports, setReports] = useState([])
  const [users, setUsers] = useState([])
  const [products, setProducts] = useState([])
  const [orders, setOrders] = useState([])

  const [errors, setErrors] = useState([])
  const [authError, setAuthError] = useState('')
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [updatedAt, setUpdatedAt] = useState(null)

  const [q, setQ] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [reportFilter, setReportFilter] = useState('en_attente')
  const [page, setPage] = useState(1)

  const [toasts, setToasts] = useState([])
  const [confirm, setConfirm] = useState(null)

  const toast = useCallback((message, type = 'success') => {
    const id = Date.now() + Math.random()
    setToasts((t) => [...t, { id, message, type }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500)
  }, [])

  const load = useCallback(async (silent = false) => {
    if (!localStorage.getItem('token')) {
      setAuthError("Vous n'êtes pas connecté.")
      setLoading(false)
      return
    }
    if (silent) setRefreshing(true)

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
    setUpdatedAt(new Date())
    setLoading(false)
    setRefreshing(false)
  }, [])

  useEffect(() => { load() }, [load])

  // Réinitialise recherche, filtres et page à chaque changement d'onglet
  useEffect(() => {
    setQ(''); setStatusFilter('all'); setCategoryFilter('all'); setPage(1)
  }, [tab])
  useEffect(() => { setPage(1) }, [q, statusFilter, categoryFilter, reportFilter])

  const ask = (options, action) => setConfirm({ ...options, action })

  const run = async (request, successMessage) => {
    try {
      await request()
      toast(successMessage)
      await load(true)
    } catch (error) {
      toast(error.response?.data?.message || 'Une erreur est survenue.', 'error')
    }
  }

  const setReportStatus = (id, status) =>
    run(() => api.put(`/admin/reports/${id}`, { status }), status === 'traite' ? 'Signalement traité.' : 'Signalement rejeté.')

  const deleteFromReport = (r) =>
    ask(
      { title: "Supprimer l'annonce ?", message: `« ${r.product_title} » sera supprimée définitivement avec ses photos.`, confirmLabel: 'Supprimer', tone: 'red' },
      () => run(async () => {
        await api.put(`/admin/reports/${r.id}`, { status: 'traite' })
        await api.delete(`/admin/products/${r.product_id}`)
      }, 'Annonce supprimée.')
    )

  const toggleBlock = (u) => {
    const blocking = u.status !== 'bloque'
    const action = () =>
      run(() => api.put(`/admin/users/${u.id}/status`, { status: blocking ? 'bloque' : 'actif' }),
        blocking ? 'Utilisateur bloqué.' : 'Utilisateur débloqué.')
    if (blocking) {
      ask({ title: `Bloquer ${u.name} ?`, message: 'Cet utilisateur ne pourra plus se connecter ni publier.', confirmLabel: 'Bloquer', tone: 'red' }, action)
    } else {
      action()
    }
  }

  const setProductStatus = (p, status) =>
    run(() => api.put(`/admin/products/${p.id}/status`, { status }), 'Statut mis à jour.')

  const deleteProduct = (p) =>
    ask(
      { title: 'Supprimer cette annonce ?', message: `« ${p.title} » sera supprimée définitivement avec ses photos.`, confirmLabel: 'Supprimer', tone: 'red' },
      () => run(() => api.delete(`/admin/products/${p.id}`), 'Annonce supprimée.')
    )

  /* ----- Données dérivées ----- */
  const categories = useMemo(
    () => [...new Set(products.map((p) => p.category).filter(Boolean))].sort(),
    [products]
  )

  const productsByCategory = useMemo(() => {
    const map = {}
    products.forEach((p) => { map[p.category] = (map[p.category] || 0) + 1 })
    return Object.entries(map).map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value)
  }, [products])

  const productsByStatus = useMemo(() => {
    const count = (s) => products.filter((p) => p.status === s).length
    return [
      { label: 'Disponibles', value: count('disponible'), color: STATUS_COLORS.disponible },
      { label: 'Réservées', value: count('reserve'), color: STATUS_COLORS.reserve },
      { label: 'Vendues', value: count('vendu'), color: STATUS_COLORS.vendu },
    ]
  }, [products])

  const signups7d = useMemo(() => {
    const days = []
    for (let i = 6; i >= 0; i--) {
      const d = new Date()
      d.setHours(0, 0, 0, 0)
      d.setDate(d.getDate() - i)
      days.push(d)
    }
    return days.map((d) => ({
      label: d.toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', ''),
      value: users.filter((u) => {
        const c = new Date(u.created_at)
        return c.getFullYear() === d.getFullYear() && c.getMonth() === d.getMonth() && c.getDate() === d.getDate()
      }).length,
    }))
  }, [users])

  const pendingReports = reports.filter((r) => r.status === 'en_attente')

  const filteredReports = useMemo(
    () => reports.filter((r) => reportFilter === 'all' ? true : reportFilter === 'en_attente' ? r.status === 'en_attente' : r.status !== 'en_attente')
      .filter((r) => !q || [r.product_title, r.reason, r.reporter_name, r.seller_name].some((v) => norm(v).includes(norm(q)))),
    [reports, reportFilter, q]
  )

  const filteredUsers = useMemo(
    () => users
      .filter((u) => statusFilter === 'all' || (statusFilter === 'bloque' ? u.status === 'bloque' : u.status !== 'bloque'))
      .filter((u) => !q || [u.name, u.email, u.campus].some((v) => norm(v).includes(norm(q)))),
    [users, statusFilter, q]
  )

  const filteredProducts = useMemo(
    () => products
      .filter((p) => statusFilter === 'all' || p.status === statusFilter)
      .filter((p) => categoryFilter === 'all' || p.category === categoryFilter)
      .filter((p) => !q || [p.title, p.seller_name].some((v) => norm(v).includes(norm(q)))),
    [products, statusFilter, categoryFilter, q]
  )

  const filteredOrders = useMemo(
    () => orders
      .filter((o) => statusFilter === 'all' || o.status === statusFilter)
      .filter((o) => !q || [o.title, o.buyer_name, o.seller_name, `cmd-${String(o.id).padStart(4, '0')}`].some((v) => norm(v).includes(norm(q)))),
    [orders, statusFilter, q]
  )

  const slice = (list) => list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  const navItems = [
    { id: 'overview', label: "Vue d'ensemble", icon: 'dashboard' },
    { id: 'reports', label: 'Signalements', icon: 'flag', badge: Number(stats.reports_pending) || pendingReports.length },
    { id: 'users', label: 'Utilisateurs', icon: 'group', count: users.length },
    { id: 'products', label: 'Annonces', icon: 'sell', count: products.length },
    { id: 'orders', label: 'Commandes', icon: 'receipt_long', count: orders.length },
  ]

  /* ----- Chargement initial ----- */
  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAF8] flex">
        <div className="hidden lg:block w-72 bg-white border-r border-gray-100"></div>
        <div className="flex-1 p-8 space-y-6">
          <div className="h-12 w-72 bg-white rounded-2xl animate-pulse"></div>
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => <div key={i} className="h-36 bg-white rounded-3xl animate-pulse"></div>)}
          </div>
          <div className="h-72 bg-white rounded-3xl animate-pulse"></div>
        </div>
      </div>
    )
  }

  const meta = TAB_META[tab]

  return (
    <div className="min-h-screen bg-[#F8FAF8] font-sans text-gray-900 lg:flex">

      {/* ===== BARRE LATÉRALE ===== */}
      <aside className="hidden lg:flex w-72 shrink-0 sticky top-0 h-screen flex-col bg-white border-r border-gray-100 p-5">
        <div className="flex items-center gap-3 px-2 mb-8">
          <div className="w-11 h-11 rounded-xl bg-primary text-white flex items-center justify-center shadow-lg shadow-primary/20">
            <span className="material-symbols-outlined text-[24px]">admin_panel_settings</span>
          </div>
          <div>
            <p className="font-headline text-[20px] leading-tight">Campus Market</p>
            <p className="text-[11px] font-bold text-secondary uppercase tracking-wider">Administration</p>
          </div>
        </div>

        <nav className="flex flex-col gap-1">
          {navItems.map((n) => (
            <button
              key={n.id}
              onClick={() => setTab(n.id)}
              className={`flex items-center gap-3 px-4 py-3 rounded-2xl text-[14px] font-semibold transition-all text-left ${
                tab === n.id
                  ? 'bg-primary text-white shadow-lg shadow-primary/20'
                  : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'
              }`}
            >
              <span className="material-symbols-outlined text-[22px]">{n.icon}</span>
              <span className="flex-1">{n.label}</span>
              {n.badge > 0 ? (
                <span className="min-w-[22px] px-1.5 py-0.5 rounded-full bg-red-500 text-white text-[11px] font-bold text-center">{n.badge}</span>
              ) : n.count !== undefined ? (
                <span className={`text-[11px] font-bold tabular-nums ${tab === n.id ? 'text-white/70' : 'text-gray-400'}`}>{n.count}</span>
              ) : null}
            </button>
          ))}
        </nav>

        <div className="mt-auto flex flex-col gap-3">
          <Link to="/" className="flex items-center gap-3 px-4 py-3 rounded-2xl text-[14px] font-semibold text-gray-500 hover:bg-gray-50 hover:text-gray-900 transition-colors">
            <span className="material-symbols-outlined text-[22px]">storefront</span>
            Voir le site
          </Link>
          <div className="p-3 rounded-2xl bg-gray-50 flex items-center gap-3">
            <Avatar name={user?.name} url={user?.avatar_url} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-gray-900 truncate">{user?.name || 'Administrateur'}</p>
              <p className="text-xs text-gray-400 truncate">{user?.email}</p>
            </div>
            <button
              onClick={() => { logout(); navigate('/') }}
              className="w-9 h-9 rounded-full flex items-center justify-center text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
              title="Déconnexion"
              aria-label="Déconnexion"
            >
              <span className="material-symbols-outlined text-[20px]">logout</span>
            </button>
          </div>
        </div>
      </aside>

      <div className="flex-1 min-w-0">

        {/* ===== BARRE MOBILE ===== */}
        <header className="lg:hidden sticky top-0 z-30 bg-white/90 backdrop-blur-lg border-b border-gray-100">
          <div className="px-4 h-16 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-primary text-white flex items-center justify-center">
                <span className="material-symbols-outlined text-[20px]">admin_panel_settings</span>
              </div>
              <span className="font-headline text-[18px]">Admin</span>
            </div>
            <div className="flex items-center gap-1">
              <Link to="/" className="w-10 h-10 rounded-full flex items-center justify-center text-gray-500 hover:bg-gray-100" aria-label="Voir le site">
                <span className="material-symbols-outlined">storefront</span>
              </Link>
              <button onClick={() => { logout(); navigate('/') }} className="w-10 h-10 rounded-full flex items-center justify-center text-gray-500 hover:bg-red-50 hover:text-red-600" aria-label="Déconnexion">
                <span className="material-symbols-outlined">logout</span>
              </button>
            </div>
          </div>
          <nav className="px-3 pb-3 flex gap-1.5 overflow-x-auto">
            {navItems.map((n) => (
              <button
                key={n.id}
                onClick={() => setTab(n.id)}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[13px] font-semibold whitespace-nowrap transition-all ${
                  tab === n.id ? 'bg-primary text-white' : 'bg-gray-100 text-gray-600'
                }`}
              >
                {n.label}
                {n.badge > 0 && <span className="px-1.5 rounded-full bg-red-500 text-white text-[10px] font-bold">{n.badge}</span>}
              </button>
            ))}
          </nav>
        </header>

        <main className="max-w-[1400px] mx-auto px-4 lg:px-10 py-8 lg:py-10 flex flex-col gap-7">

          {/* En-tête */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h1 className="font-headline text-[34px] lg:text-[38px] leading-tight">{meta.title}</h1>
              <p className="text-gray-500 font-medium mt-1">{meta.text}</p>
            </div>
            <div className="flex items-center gap-3">
              {updatedAt && (
                <span className="hidden md:block text-xs font-semibold text-gray-400">
                  Mis à jour à {updatedAt.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                </span>
              )}
              <button
                onClick={() => load(true)}
                disabled={refreshing}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white border border-gray-200 text-sm font-bold text-gray-800 hover:shadow-md transition-all disabled:opacity-60"
              >
                <span className={`material-symbols-outlined text-[20px] ${refreshing ? 'animate-spin' : ''}`}>refresh</span>
                Actualiser
              </button>
            </div>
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
              <span>Impossible de charger : {errors.join(', ')}. Les autres sections restent disponibles.</span>
            </div>
          )}

          {/* ===== VUE D'ENSEMBLE ===== */}
          {tab === 'overview' && (
            <div className="flex flex-col gap-6 animate-fade-in">
              <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
                <Kpi tone="featured" icon="payments" label="Volume de ventes" value={`${fmtPrice(stats.sales_volume)} DH`} sub={`${Number(stats.products_sold)} article(s) vendu(s)`} />
                <Kpi icon="group" label="Utilisateurs" value={Number(stats.users)} sub={`${Number(stats.blocked_users)} bloqué(s)`} />
                <Kpi icon="sell" label="Annonces" value={Number(stats.products)} sub={`${Number(stats.products_available)} disponible(s)`} />
                <Kpi icon="receipt_long" label="Commandes" value={Number(stats.orders)} sub={`${Number(stats.orders_pending)} en attente`} />
              </div>

              {pendingReports.length > 0 && (
                <button
                  onClick={() => { setTab('reports') }}
                  className="flex items-center gap-4 p-5 rounded-3xl bg-gradient-to-r from-red-50 to-orange-50 border border-red-100 text-left hover:shadow-md transition-all"
                >
                  <div className="w-12 h-12 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[24px]">flag</span>
                  </div>
                  <div className="flex-1">
                    <p className="font-bold text-red-700">{pendingReports.length} signalement(s) en attente de traitement</p>
                    <p className="text-sm text-red-600/80">Examinez-les pour garder la plateforme saine.</p>
                  </div>
                  <span className="material-symbols-outlined text-red-400">arrow_forward</span>
                </button>
              )}

              {/* CORRIGÉ : 2 colonnes sur écran moyen, 3 seulement sur très grand écran */}
              <div className="grid grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3 gap-6">
                <Card title="Annonces par statut" subtitle="Répartition actuelle">
                  <Donut items={productsByStatus} centerLabel="annonces" />
                </Card>
                <Card title="Annonces par catégorie" subtitle="Les plus actives">
                  <HBars items={productsByCategory.slice(0, 6)} />
                </Card>
                <Card title="Inscriptions" subtitle="7 derniers jours" className="lg:col-span-2 2xl:col-span-1">
                  <Columns items={signups7d} />
                </Card>
              </div>

              <div className="grid lg:grid-cols-2 gap-6">
                <Card
                  title="Dernières commandes"
                  action={<button onClick={() => setTab('orders')} className="text-xs font-bold text-primary hover:underline">Tout voir</button>}
                >
                  {orders.length === 0 ? (
                    <p className="text-sm text-gray-400 py-6 text-center">Aucune commande pour le moment.</p>
                  ) : (
                    <ul className="flex flex-col divide-y divide-gray-100">
                      {orders.slice(0, 5).map((o) => (
                        <li key={o.id} className="py-3 flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-primary-tint text-primary flex items-center justify-center shrink-0">
                            <span className="material-symbols-outlined text-[20px]">shopping_bag</span>
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold text-sm text-gray-900 truncate">{o.title}</p>
                            <p className="text-xs text-gray-400 truncate">{o.buyer_name} → {o.seller_name} · {timeAgo(o.created_at)}</p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="font-bold text-sm text-primary tabular-nums">{fmtPrice(o.price)} DH</p>
                            <Badge status={o.status} />
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>

                <Card
                  title="Signalements à traiter"
                  action={<button onClick={() => setTab('reports')} className="text-xs font-bold text-primary hover:underline">Tout voir</button>}
                >
                  {pendingReports.length === 0 ? (
                    <div className="py-6 text-center">
                      <span className="material-symbols-outlined text-emerald-500 text-[36px]">verified</span>
                      <p className="text-sm font-semibold text-gray-700 mt-1">Tout est en ordre</p>
                      <p className="text-xs text-gray-400">Aucun signalement en attente.</p>
                    </div>
                  ) : (
                    <ul className="flex flex-col divide-y divide-gray-100">
                      {pendingReports.slice(0, 5).map((r) => (
                        <li key={r.id} className="py-3 flex items-center gap-3">
                          <Thumb url={r.product_image} className="w-10 h-10" />
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold text-sm text-gray-900 truncate">{r.product_title}</p>
                            <p className="text-xs text-red-500 font-semibold truncate">{r.reason}</p>
                          </div>
                          <span className="text-xs text-gray-400 shrink-0">{timeAgo(r.created_at)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>
              </div>
            </div>
          )}

          {/* ===== SIGNALEMENTS ===== */}
          {tab === 'reports' && (
            <div className="flex flex-col gap-5 animate-fade-in">
              <div className="flex flex-col md:flex-row md:items-center gap-3">
                <div className="inline-flex self-start gap-1 bg-white p-1.5 rounded-full border border-gray-100 shadow-sm">
                  {[
                    { id: 'en_attente', label: 'En attente', n: reports.filter((r) => r.status === 'en_attente').length },
                    { id: 'done', label: 'Traités', n: reports.filter((r) => r.status !== 'en_attente').length },
                    { id: 'all', label: 'Tous', n: reports.length },
                  ].map((f) => (
                    <button
                      key={f.id}
                      onClick={() => setReportFilter(f.id)}
                      className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold transition-all ${
                        reportFilter === f.id ? 'bg-gray-900 text-white shadow-md' : 'text-gray-500 hover:text-gray-900'
                      }`}
                    >
                      {f.label}
                      <span className={`text-[11px] font-bold ${reportFilter === f.id ? 'text-white/70' : 'text-gray-400'}`}>{f.n}</span>
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2 flex-1 max-w-md px-4 py-2.5 rounded-full bg-white border border-gray-100 shadow-sm focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/10 transition-all">
                  <span className="material-symbols-outlined text-gray-400 text-[20px]">search</span>
                  <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Annonce, raison, utilisateur..." className="flex-1 bg-transparent outline-none text-sm placeholder-gray-400 min-w-0" />
                </div>
              </div>

              {filteredReports.length === 0 ? (
                <Card><Empty icon="verified" title="Aucun signalement ici" text="Rien à traiter dans cette catégorie." /></Card>
              ) : (
                <div className="flex flex-col gap-4">
                  {slice(filteredReports).map((r) => (
                    <article key={r.id} className="bg-white rounded-3xl border border-gray-100 shadow-[0_2px_12px_rgba(0,69,65,0.05)] p-5 flex flex-col lg:flex-row lg:items-center gap-5">
                      <Thumb url={r.product_image} className="w-full lg:w-24 h-40 lg:h-24" />

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <Badge status={r.status} />
                          <span className="text-xs text-gray-400 font-semibold">{timeAgo(r.created_at)}</span>
                        </div>
                        <Link to={`/produit/${r.product_id}`} className="font-bold text-[17px] text-gray-900 hover:text-primary transition-colors">
                          {r.product_title}
                        </Link>
                        <span className="text-sm font-bold text-primary ml-2 tabular-nums">{fmtPrice(r.product_price)} DH</span>
                        <p className="mt-2 px-3 py-2 rounded-xl bg-red-50 text-red-700 text-sm font-semibold inline-flex items-start gap-2">
                          <span className="material-symbols-outlined text-[18px] shrink-0">flag</span>
                          {r.reason}
                        </p>
                        <p className="text-xs text-gray-400 font-medium mt-2">
                          Signalé par <span className="font-bold text-gray-600">{r.reporter_name}</span> · Vendeur : <span className="font-bold text-gray-600">{r.seller_name}</span>
                        </p>
                      </div>

                      {r.status === 'en_attente' && (
                        <div className="flex lg:flex-col flex-wrap gap-2 lg:w-44 shrink-0">
                          <button onClick={() => deleteFromReport(r)} className={`${btn('red')} flex-1 py-2.5`}>Supprimer l'annonce</button>
                          <button onClick={() => setReportStatus(r.id, 'traite')} className={`${btn('primary')} flex-1 py-2.5`}>Marquer traité</button>
                          <button onClick={() => setReportStatus(r.id, 'rejete')} className={`${btn('gray')} flex-1 py-2.5`}>Rejeter</button>
                        </div>
                      )}
                    </article>
                  ))}
                  <div className="bg-white rounded-3xl border border-gray-100 overflow-hidden">
                    <Pagination page={page} setPage={setPage} total={filteredReports.length} />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ===== UTILISATEURS ===== */}
          {tab === 'users' && (
            <Card className="!p-0 overflow-hidden animate-fade-in">
              <div className="!p-0">
                <Toolbar
                  q={q} setQ={setQ} placeholder="Nom, e-mail ou campus..."
                  count={filteredUsers.length}
                  onExport={() => exportCsv('utilisateurs.csv', filteredUsers.map((u) => ({
                    Nom: u.name, Email: u.email, Campus: u.campus || '', Role: u.role,
                    Statut: u.status, Annonces: u.products_count, Signalements: u.reports_count, Inscrit_le: fmtDate(u.created_at),
                  })))}
                >
                  <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={selectClass}>
                    <option value="all">Tous les statuts</option>
                    <option value="actif">Actifs</option>
                    <option value="bloque">Bloqués</option>
                  </select>
                </Toolbar>

                {filteredUsers.length === 0 ? (
                  <Empty icon="group_off" title="Aucun utilisateur trouvé" text="Modifiez votre recherche ou vos filtres." />
                ) : (
                  <DataTable headers={['Utilisateur', 'Campus', 'Annonces', 'Signalements', 'Inscrit', 'Statut', 'Action']}>
                    {slice(filteredUsers).map((u) => (
                      <tr key={u.id} className="hover:bg-gray-50/60 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <Avatar name={u.name} url={u.avatar_url} />
                            <div className="min-w-0">
                              <p className="font-bold text-gray-900 flex items-center gap-2">
                                {u.name}
                                {u.role === 'admin' && <span className="px-2 py-0.5 rounded-full bg-secondary-container text-on-secondary-container text-[10px] font-bold">ADMIN</span>}
                              </p>
                              <p className="text-xs text-gray-400 truncate">{u.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-gray-600">{u.campus || '—'}</td>
                        <td className="px-6 py-4 text-gray-600 tabular-nums">{u.products_count}</td>
                        <td className="px-6 py-4 tabular-nums">
                          <span className={Number(u.reports_count) > 0 ? 'px-2.5 py-1 rounded-full bg-red-50 text-red-600 font-bold text-xs' : 'text-gray-300'}>
                            {u.reports_count}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-gray-500">{fmtDate(u.created_at)}</td>
                        <td className="px-6 py-4"><Badge status={u.status === 'bloque' ? 'bloque' : 'actif'} /></td>
                        <td className="px-6 py-4">
                          {u.role === 'admin' ? (
                            <span className="text-xs text-gray-300">—</span>
                          ) : (
                            <button onClick={() => toggleBlock(u)} className={btn(u.status === 'bloque' ? 'primary' : 'red')}>
                              {u.status === 'bloque' ? 'Débloquer' : 'Bloquer'}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </DataTable>
                )}
                <Pagination page={page} setPage={setPage} total={filteredUsers.length} />
              </div>
            </Card>
          )}

          {/* ===== ANNONCES ===== */}
          {tab === 'products' && (
            <Card className="!p-0 overflow-hidden animate-fade-in">
              <div className="!p-0">
                <Toolbar
                  q={q} setQ={setQ} placeholder="Titre ou vendeur..."
                  count={filteredProducts.length}
                  onExport={() => exportCsv('annonces.csv', filteredProducts.map((p) => ({
                    Titre: p.title, Vendeur: p.seller_name, Categorie: p.category, Campus: p.campus,
                    Prix_DH: p.price, Statut: p.status, Publiee_le: fmtDate(p.created_at),
                  })))}
                >
                  <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={selectClass}>
                    <option value="all">Tous les statuts</option>
                    <option value="disponible">Disponible</option>
                    <option value="reserve">Réservé</option>
                    <option value="vendu">Vendu</option>
                  </select>
                  <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className={selectClass}>
                    <option value="all">Toutes catégories</option>
                    {categories.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </Toolbar>

                {filteredProducts.length === 0 ? (
                  <Empty icon="inventory_2" title="Aucune annonce trouvée" text="Modifiez votre recherche ou vos filtres." />
                ) : (
                  <DataTable headers={['Annonce', 'Vendeur', 'Catégorie', 'Prix', 'Publiée', 'Statut', 'Actions']}>
                    {slice(filteredProducts).map((p) => (
                      <tr key={p.id} className="hover:bg-gray-50/60 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <Thumb url={p.image_url} />
                            <Link to={`/produit/${p.id}`} className="font-bold text-gray-900 hover:text-primary max-w-[240px] truncate">{p.title}</Link>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-gray-600">{p.seller_name}</td>
                        <td className="px-6 py-4">
                          <span className="px-2.5 py-1 rounded-full bg-primary-tint text-primary text-xs font-bold">{p.category}</span>
                        </td>
                        <td className="px-6 py-4 font-extrabold text-primary tabular-nums">{fmtPrice(p.price)} DH</td>
                        <td className="px-6 py-4 text-gray-500">{fmtDate(p.created_at)}</td>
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
                  </DataTable>
                )}
                <Pagination page={page} setPage={setPage} total={filteredProducts.length} />
              </div>
            </Card>
          )}

          {/* ===== COMMANDES ===== */}
          {tab === 'orders' && (
            <Card className="!p-0 overflow-hidden animate-fade-in">
              <div className="!p-0">
                <Toolbar
                  q={q} setQ={setQ} placeholder="Article, acheteur, vendeur ou n° de commande..."
                  count={filteredOrders.length}
                  onExport={() => exportCsv('commandes.csv', filteredOrders.map((o) => ({
                    Commande: `CMD-${String(o.id).padStart(4, '0')}`, Article: o.title, Acheteur: o.buyer_name,
                    Vendeur: o.seller_name, Montant_DH: o.price, Statut: o.status, Date: fmtDate(o.created_at),
                  })))}
                >
                  <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={selectClass}>
                    <option value="all">Tous les statuts</option>
                    <option value="en_attente">En attente</option>
                    <option value="acceptee">Acceptée</option>
                    <option value="livree">Produit remis</option>
                    <option value="terminee">Terminée</option>
                    <option value="annulee">Annulée</option>
                  </select>
                </Toolbar>

                {filteredOrders.length === 0 ? (
                  <Empty icon="receipt_long" title="Aucune commande trouvée" text="Les transactions apparaîtront ici." />
                ) : (
                  <DataTable headers={['Commande', 'Article', 'Acheteur', 'Vendeur', 'Date', 'Montant', 'Statut']}>
                    {slice(filteredOrders).map((o) => (
                      <tr key={o.id} className="hover:bg-gray-50/60 transition-colors">
                        <td className="px-6 py-4 font-mono text-xs text-gray-400">#CMD-{String(o.id).padStart(4, '0')}</td>
                        <td className="px-6 py-4 font-bold text-gray-900 max-w-[220px] truncate">{o.title}</td>
                        <td className="px-6 py-4">
                          <span className="flex items-center gap-2 text-gray-600"><Avatar name={o.buyer_name} size="w-7 h-7" />{o.buyer_name}</span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="flex items-center gap-2 text-gray-600"><Avatar name={o.seller_name} size="w-7 h-7" />{o.seller_name}</span>
                        </td>
                        <td className="px-6 py-4 text-gray-500">{fmtDate(o.created_at)}</td>
                        <td className="px-6 py-4 font-extrabold text-primary tabular-nums">{fmtPrice(o.price)} DH</td>
                        <td className="px-6 py-4"><Badge status={o.status} /></td>
                      </tr>
                    ))}
                  </DataTable>
                )}
                <Pagination page={page} setPage={setPage} total={filteredOrders.length} />
              </div>
            </Card>
          )}
        </main>
      </div>

      {/* ===== NOTIFICATIONS ===== */}
      <div className="fixed bottom-6 right-6 z-[80] flex flex-col gap-3">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`flex items-center gap-3 pl-4 pr-5 py-3 rounded-2xl shadow-2xl text-sm font-semibold animate-fade-in ${
              t.type === 'error' ? 'bg-red-600 text-white' : 'bg-gray-900 text-white'
            }`}
          >
            <span className="material-symbols-outlined text-[20px]">{t.type === 'error' ? 'error' : 'check_circle'}</span>
            {t.message}
          </div>
        ))}
      </div>

      {/* ===== CONFIRMATION ===== */}
      {confirm && (
        <div
          className="fixed inset-0 z-[90] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setConfirm(null)}
        >
          <div className="w-full max-w-sm bg-white rounded-3xl p-7 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-4 ${
              confirm.tone === 'red' ? 'bg-red-50 text-red-600' : 'bg-primary-tint text-primary'
            }`}>
              <span className="material-symbols-outlined text-[28px]">{confirm.tone === 'red' ? 'warning' : 'help'}</span>
            </div>
            <h3 className="font-headline text-[22px] text-gray-900">{confirm.title}</h3>
            <p className="text-sm text-gray-500 mt-1.5 leading-relaxed">{confirm.message}</p>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setConfirm(null)}
                className="flex-1 py-3 rounded-full border border-gray-200 font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Annuler
              </button>
              <button
                onClick={() => { const a = confirm.action; setConfirm(null); a() }}
                className={`flex-1 py-3 rounded-full font-bold text-white transition-colors ${
                  confirm.tone === 'red' ? 'bg-red-600 hover:bg-red-700' : 'bg-primary hover:bg-primary-container'
                }`}
              >
                {confirm.confirmLabel || 'Confirmer'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}