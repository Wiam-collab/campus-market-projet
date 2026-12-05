import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import ProductCard from '../components/ProductCard'
import { useAuth } from '../context/AuthContext'
import { useFavorites } from '../context/FavoritesContext'
import api from '../services/api'

export default function Favoris() {
  const { user } = useAuth()
  const { isFavorite, loaded } = useFavorites()
  const [list, setList] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchFavoris = async () => {
      try {
        const response = await api.get(`/favorites/${user.id}`)
        setList(response.data)
      } catch (error) {
        console.error("Erreur lors du chargement des favoris", error)
      } finally {
        setLoading(false)
      }
    }
    if (user) fetchFavoris()
  }, [user])

  // Si on retire un cœur ici, la carte disparaît aussitôt
  const favoris = loaded ? list.filter(p => isFavorite(p.id)) : list

  return (
    <div className="min-h-screen bg-[#F8FAF8] font-sans text-gray-900">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 lg:px-8 py-10 flex flex-col gap-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="font-headline text-[36px]">Mes favoris</h1>
            <p className="text-gray-500 mt-1">
              {favoris.length} annonce{favoris.length > 1 ? 's' : ''} sauvegardée{favoris.length > 1 ? 's' : ''}. Cliquez sur le cœur pour en retirer une.
            </p>
          </div>
          <Link to="/" className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full border border-gray-200 bg-white font-semibold hover:bg-gray-50 transition-colors">
            <span className="material-symbols-outlined text-[20px]">search</span>
            Explorer le catalogue
          </Link>
        </div>

        {loading ? (
          <p className="text-center py-16 text-gray-400">Chargement de vos favoris...</p>
        ) : favoris.length === 0 ? (
          <div className="bg-white border border-gray-100 rounded-3xl p-14 text-center">
            <div className="w-20 h-20 mx-auto rounded-full bg-gray-50 flex items-center justify-center mb-4">
              <span className="material-symbols-outlined text-5xl text-gray-300">heart_broken</span>
            </div>
            <p className="font-bold text-gray-700">Aucun favori pour le moment</p>
            <p className="text-gray-400 mt-1">Appuyez sur le cœur d'une annonce pour la retrouver ici.</p>
            <Link to="/" className="inline-block mt-6 px-6 py-2.5 rounded-full bg-gray-900 text-white font-semibold hover:bg-primary transition-colors">
              Parcourir les annonces
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {favoris.map(product => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </main>
    </div>
  )
}