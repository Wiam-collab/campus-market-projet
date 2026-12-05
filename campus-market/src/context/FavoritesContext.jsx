import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { useAuth } from './AuthContext'
import api from '../services/api'

const FavoritesContext = createContext(null)

export function FavoritesProvider({ children }) {
  const { user } = useAuth()
  const [ids, setIds] = useState(new Set())
  const [loaded, setLoaded] = useState(false)

  // Charge les favoris de l'utilisateur connecté
  useEffect(() => {
    if (!user) {
      setIds(new Set())
      setLoaded(false)
      return
    }
    api.get(`/favorites/ids/${user.id}`)
      .then(res => { setIds(new Set(res.data)); setLoaded(true) })
      .catch(() => setLoaded(true))
  }, [user?.id])

  const isFavorite = (productId) => ids.has(productId)

  // Ajoute ou retire un favori (affichage instantané, annulé en cas d'erreur)
  const toggle = useCallback(async (productId) => {
    if (!user) return
    const wasFav = ids.has(productId)

    setIds(prev => {
      const next = new Set(prev)
      wasFav ? next.delete(productId) : next.add(productId)
      return next
    })

    try {
      if (wasFav) await api.delete(`/favorites/${user.id}/${productId}`)
      else await api.post('/favorites', { user_id: user.id, product_id: productId })
    } catch (error) {
      setIds(prev => {
        const next = new Set(prev)
        wasFav ? next.add(productId) : next.delete(productId)
        return next
      })
      alert("Impossible de modifier vos favoris pour le moment.")
    }
  }, [ids, user])

  return (
    <FavoritesContext.Provider value={{ isFavorite, toggle, loaded }}>
      {children}
    </FavoritesContext.Provider>
  )
}

export function useFavorites() {
  return useContext(FavoritesContext)
}