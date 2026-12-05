import { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Avatar from '../components/Avatar'
import ProductCard from '../components/ProductCard'
import { useAuth } from '../context/AuthContext'
import api from '../services/api'

export default function ProfilVendeur() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()

  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    setLoading(true)
    api.get(`/products/seller/${id}`)
      .then(res => setData(res.data))
      .catch(() => setError("Ce vendeur n'existe pas ou n'est plus disponible."))
      .finally(() => setLoading(false))
  }, [id])

  if (loading) return <div className="min-h-screen flex items-center justify-center">Chargement...</div>
  if (error) return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4">
      <p className="text-red-600 font-semibold">{error}</p>
      <Link to="/" className="text-primary hover:underline">Retour à l'accueil</Link>
    </div>
  )

  const { seller, products, sales_count } = data
  const isMe = user && user.id === seller.id
  const memberSince = new Date(seller.created_at).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })

  return (
    <div className="min-h-screen bg-[#F8FAF8] font-sans text-gray-900">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 lg:px-8 py-10 flex flex-col gap-8">

        <section className="bg-white border border-gray-100 rounded-3xl p-6 md:p-8 shadow-sm flex flex-col md:flex-row md:items-center gap-6">
          <Avatar
            name={seller.name}
            url={seller.avatar_url}
            size="w-28 h-28"
            text="text-5xl"
            width={300}
            className="ring-4 ring-primary-tint"
          />

          <div className="min-w-0">
            <h1 className="font-headline text-[32px] text-primary truncate">{seller.name}</h1>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-gray-500 mt-1">
              {seller.campus && (
                <span className="flex items-center gap-1">
                  <span className="material-symbols-outlined text-[18px]">location_on</span>{seller.campus}
                </span>
              )}
              <span className="flex items-center gap-1">
                <span className="material-symbols-outlined text-[18px]">calendar_today</span>Membre depuis {memberSince}
              </span>
            </div>
          </div>

          <div className="flex gap-8 md:ml-auto border-t md:border-t-0 md:border-l border-gray-100 pt-4 md:pt-0 md:pl-8">
            <div className="text-center">
              <p className="text-3xl font-headline">{products.length}</p>
              <p className="text-xs font-semibold text-gray-500">En vente</p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-headline">{sales_count}</p>
              <p className="text-xs font-semibold text-gray-500">Ventes réalisées</p>
            </div>
          </div>

          <div className="md:ml-2">
            {isMe ? (
              <Link to="/profil" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-gray-200 font-semibold hover:bg-gray-50">
                <span className="material-symbols-outlined text-[18px]">edit</span>Modifier mon profil
              </Link>
            ) : (
              <button
                onClick={() => navigate(user ? `/messagerie?contact=${seller.id}` : '/login')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gray-900 text-white font-bold hover:bg-primary transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]">chat</span>Contacter
              </button>
            )}
          </div>
        </section>

        <section>
          <h2 className="font-headline text-[26px] mb-6">Annonces de {seller.name.split(' ')[0]}</h2>

          {products.length === 0 ? (
            <div className="bg-white border border-gray-100 rounded-3xl p-14 text-center">
              <span className="material-symbols-outlined text-5xl text-gray-300">inventory_2</span>
              <p className="font-bold text-gray-700 mt-3">Aucune annonce disponible</p>
              <p className="text-gray-400 mt-1">Ce vendeur n'a pas d'article en vente pour le moment.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {products.map(p => <ProductCard key={p.id} product={p} />)}
            </div>
          )}
        </section>
      </main>
    </div>
  )
}