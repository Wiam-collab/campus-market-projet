import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Avatar from '../components/Avatar'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'
import { optimize } from '../utils/image'

const STATUS = {
  disponible: { label: 'Disponible', cls: 'bg-success-container text-on-success-container' },
  reserve: { label: 'Réservé', cls: 'bg-warning-container text-on-warning-container' },
  vendu: { label: 'Vendu', cls: 'bg-surface-container text-on-surface-variant' },
}

export default function DetailProduit() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()

  const [product, setProduct] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [current, setCurrent] = useState(0)
  const [lightbox, setLightbox] = useState(false)
  const [touchStart, setTouchStart] = useState(null)

  const images = product?.images || []
  const isOwner = user && product && user.id === product.seller_id

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        const response = await api.get(`/products/${id}`)
        setProduct(response.data)
        setCurrent(0)
      } catch (err) {
        setError("Cette annonce n'existe pas ou a été retirée.")
      } finally {
        setLoading(false)
      }
    }
    fetchProduct()
  }, [id])

  const prev = () => setCurrent(c => (c - 1 + images.length) % images.length)
  const next = () => setCurrent(c => (c + 1) % images.length)

  useEffect(() => {
    if (!lightbox) return
    const onKey = (e) => {
      if (e.key === 'Escape') setLightbox(false)
      if (e.key === 'ArrowLeft') setCurrent(c => (c - 1 + images.length) % images.length)
      if (e.key === 'ArrowRight') setCurrent(c => (c + 1) % images.length)
    }
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [lightbox, images.length])

  const onTouchEnd = (e) => {
    if (touchStart === null || images.length < 2) return
    const diff = e.changedTouches[0].clientX - touchStart
    if (Math.abs(diff) > 50) (diff > 0 ? prev() : next())
    setTouchStart(null)
  }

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

  if (loading) return <div className="min-h-screen flex items-center justify-center">Chargement...</div>
  if (error) return <div className="min-h-screen flex flex-col items-center justify-center gap-4"><p className="text-error font-semibold">{error}</p><Link to="/" className="text-primary hover:underline">Retour à l'accueil</Link></div>

  const status = STATUS[product.status] || STATUS.disponible
  const available = product.status === 'disponible'
  const publishedAt = product.created_at
    ? new Date(product.created_at).toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' })
    : '—'

  const details = [
    { icon: 'category', label: 'Catégorie', value: product.category },
    { icon: 'verified', label: 'État', value: product.condition },
    { icon: 'location_on', label: 'Campus', value: product.campus },
    { icon: 'photo_library', label: 'Photos', value: `${images.length} photo${images.length > 1 ? 's' : ''}` },
    { icon: 'calendar_today', label: 'Publiée le', value: publishedAt },
    { icon: 'tag', label: 'Référence', value: `#ANN-${String(product.id).padStart(4, '0')}` },
  ]

  return (
    <div className="min-h-screen bg-background font-body text-on-surface">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 lg:px-8 py-8">
        <Link to="/" className="text-sm font-semibold text-primary hover:underline mb-6 inline-block">
          ← Retour aux annonces
        </Link>

        <div className="bg-surface-container-lowest border border-outline-variant rounded-lg overflow-hidden flex flex-col md:flex-row">

          {/* GALERIE */}
          <div className="w-full md:w-1/2 bg-surface-container-low p-4 flex flex-col gap-3">
            <div
              className="relative aspect-square rounded-lg overflow-hidden bg-white flex items-center justify-center"
              onTouchStart={(e) => setTouchStart(e.touches[0].clientX)}
              onTouchEnd={onTouchEnd}
            >
              {images.length > 0 ? (
                <button onClick={() => setLightbox(true)} className="w-full h-full cursor-zoom-in" title="Agrandir">
                  <img
                    key={images[current]}
                    src={optimize(images[current], 1000)}
                    alt={`${product.title} - photo ${current + 1}`}
                    className="w-full h-full object-contain animate-fade-in"
                  />
                </button>
              ) : (
                <span className="material-symbols-outlined text-8xl text-outline-variant">image</span>
              )}

              <span className={`absolute top-3 left-3 px-3 py-1 rounded-full text-xs font-bold ${status.cls}`}>
                {status.label}
              </span>

              {images.length > 1 && (
                <>
                  <button onClick={prev} className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 shadow-md flex items-center justify-center hover:bg-white transition-colors" title="Photo précédente">
                    <span className="material-symbols-outlined">chevron_left</span>
                  </button>
                  <button onClick={next} className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 shadow-md flex items-center justify-center hover:bg-white transition-colors" title="Photo suivante">
                    <span className="material-symbols-outlined">chevron_right</span>
                  </button>
                  <span className="absolute bottom-3 right-3 px-3 py-1 rounded-full bg-black/60 text-white text-xs font-semibold">
                    {current + 1} / {images.length}
                  </span>
                </>
              )}
            </div>

            {images.length > 1 && (
              <div className="grid grid-cols-5 gap-2">
                {images.map((src, index) => (
                  <button
                    key={src}
                    onClick={() => setCurrent(index)}
                    className={`aspect-square rounded-md overflow-hidden border-2 transition-all ${
                      index === current ? 'border-primary opacity-100' : 'border-transparent opacity-60 hover:opacity-100'
                    }`}
                  >
                    <img src={optimize(src, 200)} alt={`Miniature ${index + 1}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* INFOS */}
          <div className="w-full md:w-1/2 p-6 md:p-10 flex flex-col">
            <h1 className="font-headline text-[32px] text-on-surface leading-tight mb-2">{product.title}</h1>
            <p className="text-[30px] font-bold text-primary mb-6">{parseFloat(product.price).toLocaleString('fr-FR')} DH</p>

            <div className="mb-6 pb-6 border-b border-outline-variant">
              <h2 className="font-semibold text-lg mb-3">Caractéristiques</h2>
              <div className="grid grid-cols-2 gap-3">
                {details.map(d => (
                  <div key={d.label} className="flex items-center gap-3 bg-surface-container-low rounded-lg p-3">
                    <span className="material-symbols-outlined text-primary text-[20px]">{d.icon}</span>
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-wide">{d.label}</p>
                      <p className="text-sm font-semibold text-on-surface truncate">{d.value}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mb-6 pb-6 border-b border-outline-variant">
              <h2 className="font-semibold text-lg mb-2">Description</h2>
              <p className="text-on-surface-variant whitespace-pre-line leading-relaxed">
                {product.description || 'Aucune description fournie.'}
              </p>
            </div>

            {/* VENDEUR (avec photo + lien vers son profil public) */}
            <div className="mb-8">
              <h2 className="font-semibold text-lg mb-2">Vendeur</h2>
              <Link
                to={`/vendeur/${product.seller_id}`}
                className="flex items-center gap-4 bg-surface-container-low p-3 rounded-lg hover:bg-surface-container transition-colors group"
                title="Voir le profil du vendeur"
              >
                <Avatar name={product.seller_name} url={product.seller_avatar} size="w-14 h-14" text="text-xl" width={200} />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold truncate">
                    {product.seller_name}
                    {isOwner && <span className="ml-2 text-xs text-primary font-bold">(vous)</span>}
                  </p>
                  <p className="text-xs text-on-surface-variant">Campus : {product.seller_campus || product.campus}</p>
                </div>
                <span className="text-[13px] font-semibold text-primary flex items-center gap-1 group-hover:underline shrink-0">
                  Voir le profil
                  <span className="material-symbols-outlined text-[18px]">chevron_right</span>
                </span>
              </Link>
            </div>

            <div className="mt-auto flex flex-col gap-3">
              {isOwner ? (
                <>
                  <button onClick={() => navigate(`/modifier-annonce/${product.id}`)} className="w-full py-3 bg-primary text-on-primary rounded font-semibold hover:bg-primary-container transition-colors flex items-center justify-center gap-2">
                    <span className="material-symbols-outlined text-[20px]">edit</span>
                    Modifier mon annonce
                  </button>
                  <p className="text-xs text-center text-on-surface-variant">C'est votre annonce : vous ne pouvez pas l'acheter.</p>
                </>
              ) : (
                <>
                  <button onClick={handleFavori} className="w-full py-3 border border-outline-variant text-on-surface rounded font-semibold hover:bg-surface-container transition-colors flex items-center justify-center gap-2">
                    <span className="material-symbols-outlined text-[20px] text-error">favorite</span>
                    Ajouter aux favoris
                  </button>
                  <button
                    onClick={handleAcheter}
                    disabled={!available}
                    className="w-full py-3 bg-secondary text-on-secondary rounded font-semibold text-lg hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    {available ? 'Contacter pour acheter' : `Article ${status.label.toLowerCase()}`}
                  </button>
                  <button onClick={handleMessage} className="w-full py-3 bg-surface-container-high text-on-surface rounded font-semibold hover:bg-surface-container transition-colors">
                    Envoyer un message
                  </button>
                  <button onClick={handleSignaler} className="text-xs text-outline hover:text-error text-center mt-2 underline transition-colors">
                    Signaler cette annonce
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </main>

      {lightbox && images.length > 0 && (
        <div
          className="fixed inset-0 z-[100] bg-black/95 flex items-center justify-center animate-fade-in"
          onClick={() => setLightbox(false)}
          onTouchStart={(e) => setTouchStart(e.touches[0].clientX)}
          onTouchEnd={onTouchEnd}
        >
          <button onClick={() => setLightbox(false)} className="absolute top-5 right-5 w-11 h-11 rounded-full bg-white/10 text-white flex items-center justify-center hover:bg-white/20" title="Fermer (Échap)">
            <span className="material-symbols-outlined">close</span>
          </button>

          <img
            src={optimize(images[current], 1600)}
            alt={product.title}
            className="max-w-[92vw] max-h-[88vh] object-contain select-none"
            onClick={(e) => e.stopPropagation()}
          />

          {images.length > 1 && (
            <>
              <button onClick={(e) => { e.stopPropagation(); prev() }} className="absolute left-4 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-white/10 text-white flex items-center justify-center hover:bg-white/20">
                <span className="material-symbols-outlined">chevron_left</span>
              </button>
              <button onClick={(e) => { e.stopPropagation(); next() }} className="absolute right-4 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-white/10 text-white flex items-center justify-center hover:bg-white/20">
                <span className="material-symbols-outlined">chevron_right</span>
              </button>
              <span className="absolute bottom-6 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-full bg-white/10 text-white text-sm font-semibold">
                {current + 1} / {images.length}
              </span>
            </>
          )}
        </div>
      )}
    </div>
  )
}