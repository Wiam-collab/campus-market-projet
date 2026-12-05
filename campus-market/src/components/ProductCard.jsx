import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useFavorites } from '../context/FavoritesContext'
import Avatar from './Avatar'
import { optimize } from '../utils/image'

const CONDITION_ICONS = {
  'Neuf': 'auto_awesome',
  'Très bon état': 'thumb_up',
  'Bon état': 'check_circle',
  'Usagé': 'build',
}

export default function ProductCard({ product }) {
  const { user } = useAuth()
  const { isFavorite, toggle } = useFavorites()
  const navigate = useNavigate()

  const imageUrl = product.image_url || product.image
  const fav = isFavorite(product.id)
  const isOwner = user && user.id === product.seller_id

  const handleHeart = (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (!user) return navigate('/login')
    toggle(product.id)
  }

  return (
    <Link
      to={`/produit/${product.id}`}
      className="group bg-white rounded-3xl overflow-hidden shadow-[0_2px_10px_rgb(0,0,0,0.04)] hover:shadow-[0_12px_32px_rgb(0,0,0,0.12)] hover:-translate-y-1 transition-all duration-300 flex flex-col h-full border border-gray-100"
    >
      <div className="relative aspect-[4/3] bg-gray-50 overflow-hidden">
        {imageUrl ? (
          <img
            src={optimize(imageUrl, 600)}
            alt={product.title}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <span className="material-symbols-outlined text-5xl text-gray-300">image</span>
          </div>
        )}

        <div className="absolute top-3 left-3 bg-white/95 backdrop-blur px-2.5 py-1 rounded-full shadow-sm flex items-center gap-1">
          <span className="material-symbols-outlined text-[14px] text-primary">
            {CONDITION_ICONS[product.condition] || 'sell'}
          </span>
          <span className="text-[11px] font-bold text-gray-700">{product.condition}</span>
        </div>

        <button
          type="button"
          onClick={handleHeart}
          aria-label={fav ? 'Retirer des favoris' : 'Ajouter aux favoris'}
          title={fav ? 'Retirer des favoris' : 'Ajouter aux favoris'}
          className="absolute top-3 right-3 z-10 w-9 h-9 bg-white rounded-full flex items-center justify-center shadow-md hover:scale-110 active:scale-95 transition-transform"
        >
          <span
            className={`material-symbols-outlined text-[20px] transition-colors ${fav ? 'text-red-500' : 'text-gray-400 hover:text-red-400'}`}
            style={{ fontVariationSettings: `'FILL' ${fav ? 1 : 0}, 'wght' 400, 'GRAD' 0, 'opsz' 24` }}
          >
            favorite
          </span>
        </button>

        {isOwner && (
          <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-full bg-primary text-white text-[11px] font-bold shadow-sm">
            Mon annonce
          </span>
        )}
      </div>

      <div className="p-5 flex flex-col flex-1">
        <span className="text-[11px] font-bold text-primary uppercase tracking-wider mb-1.5">{product.category}</span>

        <h3 className="font-title text-[16px] font-semibold text-gray-900 leading-snug mb-3 line-clamp-2">
          {product.title}
        </h3>

        <div className="mt-auto pt-4 flex items-end justify-between border-t border-gray-100">
          <p className="text-[22px] font-bold text-primary tabular-nums leading-none">
            {parseFloat(product.price).toLocaleString('fr-FR')} <span className="text-[13px] font-semibold text-gray-400">DH</span>
          </p>
          <div className="flex items-center gap-1 text-gray-500 bg-gray-50 px-2.5 py-1 rounded-full">
            <span className="material-symbols-outlined text-[14px]">location_on</span>
            <span className="text-[12px] font-semibold">{product.campus}</span>
          </div>
        </div>

        {/* Vendeur */}
        {product.seller_name && (
          <div className="flex items-center gap-2 mt-4 pt-3 border-t border-gray-100">
            <Avatar name={product.seller_name} url={product.seller_avatar} size="w-6 h-6" text="text-[11px]" width={60} />
            <span className="text-[12px] font-semibold text-gray-500 truncate">{product.seller_name}</span>
          </div>
        )}
      </div>
    </Link>
  )
}