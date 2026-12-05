import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import StatusBadge from '../components/StatusBadge'
import { useAuth } from '../context/AuthContext'
import api from '../services/api'

const formatPrice = (v) => parseFloat(v).toLocaleString('fr-FR')
const formatDate = (d) =>
  new Date(d).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })

function StatCard({ icon, label, value, suffix }) {
  return (
    <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-5 flex items-center gap-4">
      <div className="w-12 h-12 rounded-2xl bg-primary-tint text-primary flex items-center justify-center shrink-0">
        <span className="material-symbols-outlined text-[24px]">{icon}</span>
      </div>
      <div className="min-w-0">
        <p className="text-xs font-semibold text-gray-500">{label}</p>
        <p className="text-[24px] font-extrabold text-gray-900 tabular-nums leading-tight truncate">
          {value}
          {suffix && <span className="text-sm font-semibold text-gray-400 ml-1">{suffix}</span>}
        </p>
      </div>
    </div>
  )
}

export default function Dashboard() {
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState('annonces')
  const [annonces, setAnnonces] = useState([])
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)

  const load = async () => {
    try {
      const [resAnnonces, resOrders] = await Promise.all([
        api.get(`/products/user/${user.id}`),
        api.get(`/orders/seller/${user.id}`),
      ])
      setAnnonces(resAnnonces.data)
      setOrders(resOrders.data)
    } catch (error) {
      console.error('Erreur lors du chargement', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (user) load()
  }, [user])

  const pending = orders.filter((o) => o.status === 'en_attente')
  const ventes = orders.filter((o) => ['acceptee', 'livree', 'terminee'].includes(o.status))
  const closed = ventes.filter((o) => o.status === 'terminee')
  const totalEncaisse = closed.reduce((sum, o) => sum + parseFloat(o.price), 0)
  const activeAds = annonces.filter((a) => a.status === 'disponible').length

  const handleDelete = async (id) => {
    if (!window.confirm('Voulez-vous vraiment supprimer cette annonce ?')) return
    try {
      await api.delete(`/products/${id}`)
      setAnnonces(annonces.filter((a) => a.id !== id))
    } catch (error) {
      alert('Erreur lors de la suppression.')
    }
  }

  const updateOrder = async (orderId, status) => {
    try {
      await api.put(`/orders/${orderId}`, { status })
      await load()
    } catch (error) {
      alert('Erreur lors de la mise à jour de la commande.')
    }
  }

  const tabs = [
    { id: 'annonces', label: 'Mes annonces', count: annonces.length },
    { id: 'demandes', label: 'Demandes', count: pending.length, alert: pending.length > 0 },
    { id: 'ventes', label: 'Ventes', count: ventes.length },
  ]

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAF8]">
        <Navbar />
        <div className="max-w-7xl mx-auto px-4 lg:px-8 py-12 space-y-4">
          <div className="h-24 bg-white rounded-3xl animate-pulse"></div>
          <div className="h-96 bg-white rounded-3xl animate-pulse"></div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#F8FAF8] font-sans text-gray-900">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 lg:px-8 py-10 flex flex-col gap-8">

        {/* EN-TÊTE */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="font-headline text-[36px] text-gray-900">Mon espace</h1>
            <p className="text-gray-500 font-medium mt-1">Gérez vos annonces et vos transactions.</p>
          </div>
          <Link
            to="/publier"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-gray-900 text-white font-semibold hover:bg-gray-800 hover:shadow-lg transition-all"
          >
            <span className="material-symbols-outlined text-[20px]">add</span>
            Nouvelle annonce
          </Link>
        </div>

        {/* STATISTIQUES */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard icon="sell" label="Annonces actives" value={activeAds} />
          <StatCard icon="hourglass_top" label="Demandes en attente" value={pending.length} />
          <StatCard icon="task_alt" label="Ventes clôturées" value={closed.length} />
          <StatCard icon="payments" label="Total encaissé" value={totalEncaisse.toLocaleString('fr-FR')} suffix="DH" />
        </div>

        {/* ONGLETS */}
        <nav className="inline-flex self-start items-center gap-1 bg-white p-1.5 rounded-full border border-gray-100 shadow-sm">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-5 py-2 rounded-full text-[14px] font-semibold transition-all ${
                activeTab === tab.id ? 'bg-gray-900 text-white shadow-md' : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              {tab.label}
              <span className={`min-w-[22px] px-1.5 py-0.5 rounded-full text-[11px] font-bold text-center ${
                tab.alert
                  ? 'bg-red-500 text-white'
                  : activeTab === tab.id ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-500'
              }`}>
                {tab.count}
              </span>
            </button>
          ))}
        </nav>

        {/* ===== ONGLET : MES ANNONCES ===== */}
        {activeTab === 'annonces' && (
          <div className="flex flex-col gap-4 animate-fade-in">
            {annonces.length === 0 ? (
              <div className="bg-white border border-gray-100 rounded-3xl p-16 text-center shadow-sm">
                <div className="w-20 h-20 rounded-full bg-primary-tint text-primary flex items-center justify-center mx-auto mb-5">
                  <span className="material-symbols-outlined text-[40px]">inventory_2</span>
                </div>
                <p className="text-lg font-semibold text-gray-800">Vous n'avez publié aucune annonce</p>
                <p className="text-gray-500 mt-1">Vendez vos affaires inutilisées en quelques clics.</p>
                <Link to="/publier" className="inline-block mt-6 px-6 py-3 rounded-full bg-primary text-white font-semibold hover:bg-primary-container transition-colors">
                  Publier ma première annonce
                </Link>
              </div>
            ) : (
              annonces.map((annonce) => (
                <div
                  key={annonce.id}
                  className="bg-white rounded-3xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow p-4 flex flex-col sm:flex-row sm:items-center gap-4"
                >
                  <Link to={`/produit/${annonce.id}`} className="w-full sm:w-24 h-40 sm:h-24 rounded-2xl overflow-hidden bg-gray-50 shrink-0">
                    {annonce.image_url ? (
                      <img src={annonce.image_url} alt={annonce.title} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <span className="material-symbols-outlined text-3xl text-gray-300">image</span>
                      </div>
                    )}
                  </Link>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1.5">
                      <StatusBadge status={annonce.status} />
                      <span className="text-xs font-semibold text-gray-400">{annonce.category}</span>
                    </div>
                    <Link to={`/produit/${annonce.id}`} className="block font-semibold text-[17px] text-gray-900 hover:text-primary truncate transition-colors">
                      {annonce.title}
                    </Link>
                    <p className="text-primary font-extrabold mt-0.5 tabular-nums">{formatPrice(annonce.price)} DH</p>
                  </div>

                  <div className="flex items-center gap-2 sm:justify-end">
                    <Link
                      to={`/modifier-annonce/${annonce.id}`}
                      className="px-5 py-2 rounded-full border border-gray-200 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
                    >
                      Modifier
                    </Link>
                    <button
                      onClick={() => handleDelete(annonce.id)}
                      className="px-4 py-2 rounded-full text-sm font-semibold text-red-600 hover:bg-red-50 transition-colors"
                    >
                      Supprimer
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* ===== ONGLET : DEMANDES ===== */}
        {activeTab === 'demandes' && (
          <div className="flex flex-col gap-4 animate-fade-in">
            {pending.length === 0 ? (
              <div className="bg-white border border-gray-100 rounded-3xl p-16 text-center shadow-sm">
                <div className="w-20 h-20 rounded-full bg-primary-tint text-primary flex items-center justify-center mx-auto mb-5">
                  <span className="material-symbols-outlined text-[40px]">inbox</span>
                </div>
                <p className="text-lg font-semibold text-gray-800">Aucune demande en attente</p>
                <p className="text-gray-500 mt-1">Les demandes d'achat de vos articles apparaîtront ici.</p>
              </div>
            ) : (
              pending.map((o) => (
                <div key={o.id} className="bg-white rounded-3xl border border-gray-100 shadow-sm p-4 flex flex-col sm:flex-row sm:items-center gap-4">
                  <div className="w-full sm:w-20 h-32 sm:h-20 rounded-2xl overflow-hidden bg-gray-50 shrink-0">
                    {o.image_url ? (
                      <img src={o.image_url} alt={o.title} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <span className="material-symbols-outlined text-3xl text-gray-300">image</span>
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-[16px] text-gray-900 truncate">{o.title}</p>
                    <p className="text-sm text-gray-500 mt-0.5">
                      Demande de <span className="font-semibold text-gray-700">{o.buyer_name}</span> · {formatDate(o.created_at)}
                    </p>
                    <p className="text-primary font-extrabold mt-0.5 tabular-nums">{formatPrice(o.price)} DH</p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Link
                      to={`/messagerie?contact=${o.buyer_id}`}
                      className="w-10 h-10 rounded-full border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-gray-50 transition-colors"
                      title="Contacter l'acheteur"
                    >
                      <span className="material-symbols-outlined text-[20px]">chat</span>
                    </Link>
                    <button
                      onClick={() => updateOrder(o.id, 'annulee')}
                      className="px-5 py-2.5 rounded-full bg-red-50 text-red-600 text-sm font-semibold hover:bg-red-100 transition-colors"
                    >
                      Refuser
                    </button>
                    <button
                      onClick={() => updateOrder(o.id, 'acceptee')}
                      className="px-5 py-2.5 rounded-full bg-primary text-white text-sm font-semibold hover:bg-primary-container hover:shadow-lg transition-all"
                    >
                      Accepter
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* ===== ONGLET : VENTES ===== */}
        {activeTab === 'ventes' && (
          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden animate-fade-in">
            {ventes.length === 0 ? (
              <div className="p-16 text-center">
                <div className="w-20 h-20 rounded-full bg-primary-tint text-primary flex items-center justify-center mx-auto mb-5">
                  <span className="material-symbols-outlined text-[40px]">receipt_long</span>
                </div>
                <p className="text-lg font-semibold text-gray-800">Aucune vente pour le moment</p>
                <p className="text-gray-500 mt-1">Vos ventes acceptées et terminées s'afficheront ici.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[760px]">
                  <thead>
                    <tr className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                      <th className="px-6 py-4 font-bold">Commande</th>
                      <th className="px-6 py-4 font-bold">Article</th>
                      <th className="px-6 py-4 font-bold">Acheteur</th>
                      <th className="px-6 py-4 font-bold">Date</th>
                      <th className="px-6 py-4 font-bold">Montant</th>
                      <th className="px-6 py-4 font-bold">Statut</th>
                      <th className="px-6 py-4 font-bold text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-sm">
                    {ventes.map((v) => (
                      <tr key={v.id} className="hover:bg-gray-50/60 transition-colors">
                        <td className="px-6 py-4 font-mono text-xs text-gray-400">#CMD-{String(v.id).padStart(4, '0')}</td>
                        <td className="px-6 py-4 font-semibold text-gray-900">{v.title}</td>
                        <td className="px-6 py-4 text-gray-600">{v.buyer_name}</td>
                        <td className="px-6 py-4 text-gray-500">{formatDate(v.created_at)}</td>
                        <td className="px-6 py-4 font-bold text-primary tabular-nums">{formatPrice(v.price)} DH</td>
                        <td className="px-6 py-4"><StatusBadge status={v.status} /></td>
                        <td className="px-6 py-4 text-right">
                          {v.status === 'acceptee' && (
                            <button
                              onClick={() => updateOrder(v.id, 'livree')}
                              className="px-4 py-2 rounded-full bg-primary text-white text-xs font-bold hover:bg-primary-container transition-colors"
                            >
                              Marquer comme remis
                            </button>
                          )}
                          {v.status === 'livree' && (
                            <span className="text-xs font-semibold text-gray-400">En attente de confirmation</span>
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
      </main>
    </div>
  )
}