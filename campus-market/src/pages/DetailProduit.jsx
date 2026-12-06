import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'

export default function DetailProduit() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()

  const [product, setProduct] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  
  // Gestion du carrousel d'images
  const [current, setCurrent] = useState(0)
  const images = product?.images || []
  const isOwner = user && product && user.id === product.seller_id

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        const response = await api.get(`/products/${id}`)
        setProduct(response.data)
      } catch (err) {
        setError("Cette annonce n'existe pas ou a été retirée.")
      } finally {
        setLoading(false)
      }
    }
    fetchProduct()
  }, [id])

  const handleAcheter = async () => {
    if (!user) return navigate('/login')
    try {
      await api.post('/orders', { product_id: product.id, buyer_id: user.id, seller_id: product.seller_id })
      alert("Demande d'achat envoyée avec succès au vendeur !")
      navigate('/commandes')
    } catch (error) {
      alert(error.response?.data?.message || "Erreur lors de la demande d'achat")
    }
  }

  const handleFavori = async () => {
    if (!user) return navigate('/login')
    try {
      await api.post('/favorites', { user_id: user.id, product_id: product.id })
      alert("Ajouté à vos favoris ! ❤️")
    } catch (error) {
      alert("Erreur ou déjà dans les favoris.")
    }
  }

  const handleSignaler = async () => {
    if (!user) return navigate('/login')
    const raison = prompt("Pourquoi signalez-vous cette annonce ? (Prix suspect, arnaque, etc.)")
    if (!raison) return
    try {
      await api.post('/reports', { product_id: product.id, reporter_id: user.id, reason: raison })
      alert("Merci, l'annonce a été signalée à l'administrateur.")
    } catch (error) {
      alert("Erreur lors du signalement.")
    }
  }

  const handleMessage = () => {
    if (!user) return navigate('/login')
    navigate(`/messagerie?contact=${product.seller_id}`)
  }

  const nextImg = () => setCurrent(c => (c + 1) % images.length)
  const prevImg = () => setCurrent(c => (c - 1 + images.length) % images.length)

  if (loading) return <div className="min-h-screen flex items-center justify-center font-body">Chargement...</div>
  if (error) return <div className="min-h-screen flex flex-col items-center justify-center gap-4 font-body"><p className="text-error font-semibold">{error}</p><Link to="/" className="text-primary hover:underline">Retour à l'accueil</Link></div>

  return (
    <div className="min-h-screen bg-background font-body text-on-surface">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 lg:px-8 py-8">
        <Link to="/" className="text-sm font-semibold text-primary hover:underline mb-6 inline-block">
          ← Retour aux annonces
        </Link>

        <div className="bg-surface-container-lowest border border-outline-variant rounded-lg overflow-hidden flex flex-col md:flex-row shadow-sm">
          
          {/* SECTION GALERIE D'IMAGES */}
          <div className="w-full md:w-1/2 bg-surface-container-low p-4 flex flex-col gap-4">
            
            {/* Image Principale avec flèches */}
            <div className="relative w-full aspect-square rounded-xl overflow-hidden bg-white flex items-center justify-center">
              {images.length > 0 ? (
                <img 
                  src={images[current]} 
                  alt={product.title} 
                  className="w-full h-full object-contain" 
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <span className="material-symbols-outlined text-8xl text-outline-variant">image</span>
                </div>
              )}

              {/* Flèches de navigation */}
              {images.length > 1 && (
                <>
                  <button onClick={prevImg} className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 shadow-md flex items-center justify-center hover:bg-white text-gray-700">
                    <span className="material-symbols-outlined">chevron_left</span>
                  </button>
                  <button onClick={nextImg} className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 shadow-md flex items-center justify-center hover:bg-white text-gray-700">
                    <span className="material-symbols-outlined">chevron_right</span>
                  </button>
                  <span className="absolute bottom-3 right-3 px-3 py-1 rounded-full bg-black/60 text-white text-xs font-semibold">
                    {current + 1} / {images.length}
                  </span>
                </>
              )}
            </div>

            {/* Miniatures (Thumbnails) */}
            {images.length > 1 && (
              <div className="grid grid-cols-5 gap-2">
                {images.map((img, idx) => (
                  <button 
                    key={idx} 
                    onClick={() => setCurrent(idx)} 
                    className={`aspect-square rounded-lg overflow-hidden border-2 transition-all ${
                      idx === current ? 'border-primary opacity-100 shadow-sm' : 'border-transparent opacity-60 hover:opacity-100'
                    }`}
                  >
                    <img src={img} alt={`Miniature ${idx + 1}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* SECTION INFORMATIONS */}
          <div className="w-full md:w-1/2 p-6 md:p-10 flex flex-col">
            <h1 className="font-headline text-[32px] text-on-surface leading-tight mb-2">{product.title}</h1>
            <p className="text-[30px] font-bold text-primary mb-6">{parseFloat(product.price).toLocaleString('fr-FR')} DH</p>

            <div className="mb-6 pb-6 border-b border-outline-variant">
              <h2 className="font-semibold text-lg mb-2">Description</h2>
              <p className="text-on-surface-variant whitespace-pre-line leading-relaxed">{product.description}</p>
            </div>

            <div className="mb-8">
              <h2 className="font-semibold text-lg mb-2">Détails</h2>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div className="bg-surface-container-low p-2 rounded"><span className="font-bold">Catégorie :</span> {product.category}</div>
                <div className="bg-surface-container-low p-2 rounded"><span className="font-bold">État :</span> {product.condition}</div>
                <div className="bg-surface-container-low p-2 rounded"><span className="font-bold">Campus :</span> {product.campus}</div>
                <div className="bg-surface-container-low p-2 rounded"><span className="font-bold">Vendeur :</span> {product.seller_name}</div>
              </div>
            </div>

            <div className="mt-auto flex flex-col gap-3">
              {isOwner ? (
                <p className="text-center text-primary font-bold p-4 bg-primary-tint rounded">C'est votre propre annonce.</p>
              ) : (
                <>
                  <button onClick={handleFavori} className="w-full py-3 border border-outline-variant text-on-surface rounded font-semibold hover:bg-surface-container transition-colors flex items-center justify-center gap-2">
                    <span className="material-symbols-outlined text-[20px] text-error">favorite</span>
                    Ajouter aux favoris
                  </button>
                  <button onClick={handleAcheter} className="w-full py-3 bg-secondary text-on-secondary rounded font-semibold text-lg hover:opacity-90 transition-opacity">
                    Contacter pour acheter
                  </button>
                  <button onClick={handleMessage} className="w-full py-3 bg-surface-container-high text-on-surface rounded font-semibold hover:bg-surface-container transition-colors">
                    Envoyer un message
                  </button>
                  <button onClick={handleSignaler} className="text-xs text-outline hover:text-error text-center mt-2 underline">
                    Signaler cette annonce
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}