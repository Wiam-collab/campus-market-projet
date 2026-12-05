import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import StatusBadge from '../components/StatusBadge'
import { useAuth } from '../context/AuthContext'
import api from '../services/api'

const STEPS = [
  { key: 'en_attente', label: 'En attente' },
  { key: 'acceptee', label: 'Acceptée' },
  { key: 'livree', label: 'Remis' },
  { key: 'terminee', label: 'Terminée' },
]

const formatDate = (d) =>
  new Date(d).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })

function Stepper({ status }) {
  const current = STEPS.findIndex((s) => s.key === status)
  return (
    <div className="flex items-center w-full">
      {STEPS.map((step, i) => {
        const done = i <= current
        return (
          <div key={step.key} className="flex items-center flex-1 last:flex-none">
            <div className="flex flex-col items-center gap-1.5">
              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                done ? 'bg-primary text-white' : 'bg-gray-100 text-gray-400'
              }`}>
                {done && i < current ? (
                  <span className="material-symbols-outlined text-[16px]">check</span>
                ) : (
                  i + 1
                )}
              </div>
              <span className={`text-[11px] font-semibold whitespace-nowrap ${done ? 'text-primary' : 'text-gray-400'}`}>
                {step.label}
              </span>
            </div>
            {i < STEPS.length - 1 && (
              <div className={`flex-1 h-0.5 mx-2 mb-5 rounded ${i < current ? 'bg-primary' : 'bg-gray-100'}`}></div>
            )}
          </div>
        )
      })}
    </div>
  )
}

export default function MesCommandes() {
  const { user } = useAuth()
  const [commandes, setCommandes] = useState([])
  const [loading, setLoading] = useState(true)

  const load = async () => {
    try {
      const response = await api.get(`/orders/buyer/${user.id}`)
      setCommandes(response.data)
    } catch (error) {
      console.error('Erreur', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (user) load()
  }, [user])

  const updateOrder = async (id, status, confirmText) => {
    if (confirmText && !window.confirm(confirmText)) return
    try {
      await api.put(`/orders/${id}`, { status })
      await load()
    } catch (error) {
      alert('Erreur lors de la mise à jour de la commande.')
    }
  }

  return (
    <div className="min-h-screen bg-[#F8FAF8] font-sans text-gray-900">
      <Navbar />

      <main className="max-w-4xl mx-auto px-4 lg:px-8 py-10 flex flex-col gap-8">
        <div>
          <h1 className="font-headline text-[36px] text-gray-900">Mes commandes</h1>
          <p className="text-gray-500 font-medium mt-1">Suivez l'état de vos demandes d'achat.</p>
        </div>

        {loading ? (
          <div className="space-y-4">
            {[1, 2].map((i) => (
              <div key={i} className="h-48 bg-white rounded-3xl animate-pulse border border-gray-100"></div>
            ))}
          </div>
        ) : commandes.length === 0 ? (
          <div className="bg-white border border-gray-100 rounded-3xl p-16 text-center shadow-sm">
            <div className="w-20 h-20 rounded-full bg-primary-tint text-primary flex items-center justify-center mx-auto mb-5">
              <span className="material-symbols-outlined text-[40px]">shopping_bag</span>
            </div>
            <p className="text-lg font-semibold text-gray-800">Vous n'avez passé aucune commande</p>
            <p className="text-gray-500 mt-1">Trouvez votre prochaine bonne affaire sur le campus.</p>
            <Link to="/" className="inline-block mt-6 px-6 py-3 rounded-full bg-primary text-white font-semibold hover:bg-primary-container transition-colors">
              Découvrir des annonces
            </Link>
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            {commandes.map((cmd) => {
              const canCancel = ['en_attente', 'acceptee'].includes(cmd.status)
              const canConfirm = cmd.status === 'livree'

              return (
                <article key={cmd.id} className="bg-white rounded-3xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow p-5 md:p-6">

                  <div className="flex items-start gap-4">
                    <Link to={`/produit/${cmd.product_id}`} className="w-20 h-20 rounded-2xl overflow-hidden bg-gray-50 shrink-0">
                      {cmd.image_url ? (
                        <img src={cmd.image_url} alt={cmd.title} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <span className="material-symbols-outlined text-3xl text-gray-300">image</span>
                        </div>
                      )}
                    </Link>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className="font-mono text-xs text-gray-400">#CMD-{String(cmd.id).padStart(4, '0')}</span>
                        <span className="text-xs text-gray-300">•</span>
                        <span className="text-xs font-semibold text-gray-400">{formatDate(cmd.created_at)}</span>
                      </div>
                      <h3 className="font-semibold text-[17px] text-gray-900 truncate">{cmd.title}</h3>
                      <p className="text-sm text-gray-500 mt-0.5">
                        Vendeur : <span className="font-semibold text-gray-700">{cmd.seller_name}</span>
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      <p className="text-[20px] font-extrabold text-primary tabular-nums leading-none">
                        {parseFloat(cmd.price).toLocaleString('fr-FR')}
                        <span className="text-xs font-semibold text-gray-400 ml-1">DH</span>
                      </p>
                      <div className="mt-2"><StatusBadge status={cmd.status} /></div>
                    </div>
                  </div>

                  {cmd.status !== 'annulee' && (
                    <div className="mt-6 px-2 overflow-x-auto">
                      <div className="min-w-[320px]">
                        <Stepper status={cmd.status} />
                      </div>
                    </div>
                  )}

                  <div className="mt-5 pt-5 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3">
                    <Link
                      to={`/messagerie?contact=${cmd.seller_id}`}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-gray-600 hover:text-primary transition-colors"
                    >
                      <span className="material-symbols-outlined text-[18px]">chat</span>
                      Contacter le vendeur
                    </Link>

                    <div className="flex items-center gap-2">
                      {canCancel && (
                        <button
                          onClick={() => updateOrder(cmd.id, 'annulee', 'Voulez-vous vraiment annuler cette commande ?')}
                          className="px-5 py-2.5 rounded-full text-sm font-semibold text-red-600 hover:bg-red-50 transition-colors"
                        >
                          Annuler la commande
                        </button>
                      )}
                      {canConfirm && (
                        <button
                          onClick={() => updateOrder(cmd.id, 'terminee', 'Confirmez-vous avoir bien reçu le produit ?')}
                          className="px-5 py-2.5 rounded-full bg-primary text-white text-sm font-bold hover:bg-primary-container hover:shadow-lg transition-all"
                        >
                          Confirmer la réception
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}