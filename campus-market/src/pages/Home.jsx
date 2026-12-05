import { useState, useEffect, useMemo, useRef } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import ProductCard from '../components/ProductCard'
import { useAuth } from '../context/AuthContext'
import api from '../services/api'

const CATEGORIES = [
  { name: 'Informatique', icon: 'laptop_mac' },
  { name: 'Livres & Cours', icon: 'auto_stories' },
  { name: 'Matériel TP', icon: 'science' },
  { name: 'Vêtements', icon: 'checkroom' },
  { name: 'Chambre & Bureau', icon: 'chair' },
]

const CONDITIONS = ['Tous les états', 'Neuf', 'Très bon état', 'Bon état', 'Usagé']

const STEPS = [
  { icon: 'photo_camera', title: 'Publiez en 1 minute', text: 'Ajoutez une photo, un prix et une description. Votre annonce est visible par tout le campus.' },
  { icon: 'forum', title: 'Discutez en direct', text: 'Les acheteurs vous contactent via la messagerie intégrée. Négociez en toute simplicité.' },
  { icon: 'handshake', title: 'Remise en main propre', text: 'Rencontrez-vous sur le campus, validez la commande et c\'est terminé. Zéro frais.' },
]

export default function Home() {
  const { user } = useAuth()
  const catalogRef = useRef(null)

  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)

  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [condition, setCondition] = useState('Tous les états')
  const [campus, setCampus] = useState('all')
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [sort, setSort] = useState('recent')

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const response = await api.get('/products')
        setProducts(response.data)
      } catch (error) {
        console.error('Erreur chargement produits', error)
      } finally {
        setLoading(false)
      }
    }
    fetchProducts()
  }, [])

  const campusList = useMemo(() => {
    const base = ['FST', 'FSJES', 'Faculté de Médecine']
    const fromData = products.map(p => p.campus).filter(Boolean)
    return [...new Set([...base, ...fromData])]
  }, [products])

  const stats = useMemo(() => ({
    annonces: products.length,
    campus: new Set(products.map(p => p.campus).filter(Boolean)).size,
    vendeurs: new Set(products.map(p => p.seller_name).filter(Boolean)).size,
  }), [products])

  const heroImages = useMemo(
    () => products.filter(p => p.image_url).slice(0, 3),
    [products]
  )

  const filtered = useMemo(() => {
    let result = [...products]
    if (search.trim()) {
      const q = search.toLowerCase()
      result = result.filter(p =>
        p.title.toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q)
      )
    }
    if (category !== 'all') result = result.filter(p => p.category === category)
    if (condition !== 'Tous les états') result = result.filter(p => p.condition === condition)
    if (campus !== 'all') result = result.filter(p => p.campus === campus)
    if (minPrice !== '') result = result.filter(p => parseFloat(p.price) >= parseFloat(minPrice))
    if (maxPrice !== '') result = result.filter(p => parseFloat(p.price) <= parseFloat(maxPrice))

    if (sort === 'asc') result.sort((a, b) => parseFloat(a.price) - parseFloat(b.price))
    else if (sort === 'desc') result.sort((a, b) => parseFloat(b.price) - parseFloat(a.price))
    else result.sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    return result
  }, [products, search, category, condition, campus, minPrice, maxPrice, sort])

  const hasFilters =
    search || category !== 'all' || condition !== 'Tous les états' ||
    campus !== 'all' || minPrice !== '' || maxPrice !== ''

  const resetFilters = () => {
    setSearch(''); setCategory('all'); setCondition('Tous les états')
    setCampus('all'); setMinPrice(''); setMaxPrice(''); setSort('recent')
  }

  const scrollToCatalog = () => {
    catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const handleSearch = (e) => {
    e.preventDefault()
    scrollToCatalog()
  }

  const selectCategory = (name) => {
    setCategory(category === name ? 'all' : name)
    scrollToCatalog()
  }

  return (
    <div className="min-h-screen bg-[#F8FAF8] text-gray-900 flex flex-col selection:bg-primary/20">
      <style>{`
        @keyframes cmFloat { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-12px) } }
        @keyframes cmFloatSlow { 0%,100% { transform: translateY(0) } 50% { transform: translateY(10px) } }
        .cm-float { animation: cmFloat 6s ease-in-out infinite; }
        .cm-float-slow { animation: cmFloatSlow 7s ease-in-out infinite; }
        .cm-grid-bg {
          background-image: radial-gradient(circle at 1px 1px, rgba(0,69,65,0.10) 1px, transparent 0);
          background-size: 28px 28px;
        }
      `}</style>

      <Navbar />

      <main className="flex-1 w-full">

        {/* ============ HERO ============ */}
        <section className="relative overflow-hidden">
          <div className="absolute inset-0 cm-grid-bg [mask-image:linear-gradient(to_bottom,black,transparent_85%)] -z-10"></div>
          <div className="absolute -top-40 -left-32 w-[520px] h-[520px] rounded-full bg-primary/10 blur-3xl -z-10"></div>
          <div className="absolute -top-20 right-0 w-[460px] h-[460px] rounded-full bg-secondary/10 blur-3xl -z-10"></div>

          <div className="max-w-7xl mx-auto px-4 lg:px-8 pt-16 pb-24 grid lg:grid-cols-2 gap-12 items-center">

            {/* Texte */}
            <div className="animate-fade-in-up">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-gray-200 shadow-sm mb-7">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-green-500"></span>
                </span>
                <span className="text-[13px] font-semibold text-gray-600">
                  {stats.annonces} annonce{stats.annonces > 1 ? 's' : ''} disponible{stats.annonces > 1 ? 's' : ''} sur le campus
                </span>
              </div>

              <h1 className="font-headline text-[44px] md:text-[62px] leading-[1.05] tracking-tight text-gray-900 mb-6">
                Donnez une seconde vie <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-emerald-600 to-primary-container">
                  à vos objets.
                </span>
              </h1>

              <p className="text-lg text-gray-500 mb-9 max-w-xl leading-relaxed">
                La marketplace 100 % étudiante : achetez et vendez livres, matériel et vêtements
                directement sur votre campus, sans frais et en toute confiance.
              </p>

              <form
                onSubmit={handleSearch}
                className="bg-white p-2 rounded-full shadow-[0_20px_50px_-15px_rgba(0,69,65,0.25)] border border-gray-100 flex items-center gap-2 max-w-xl"
              >
                <div className="flex-1 flex items-center px-4">
                  <span className="material-symbols-outlined text-gray-400 mr-3">search</span>
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Que cherchez-vous aujourd'hui ?"
                    className="w-full py-3 bg-transparent outline-none text-gray-800 placeholder-gray-400 font-medium"
                  />
                </div>
                <button type="submit" className="px-7 py-3.5 bg-gray-900 text-white rounded-full font-semibold hover:bg-primary transition-colors shrink-0">
                  Rechercher
                </button>
              </form>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-3 mt-8 text-sm font-semibold text-gray-500">
                <span className="flex items-center gap-1.5"><span className="material-symbols-outlined text-primary text-[20px]">verified_user</span>Étudiants vérifiés</span>
                <span className="flex items-center gap-1.5"><span className="material-symbols-outlined text-primary text-[20px]">payments</span>Zéro commission</span>
                <span className="flex items-center gap-1.5"><span className="material-symbols-outlined text-primary text-[20px]">location_on</span>Remise sur le campus</span>
              </div>
            </div>

            {/* Collage visuel */}
            <div className="relative hidden lg:block h-[500px]">
              {heroImages.length > 0 ? (
                <>
                  <div className="absolute top-0 left-6 w-56 h-72 rounded-3xl overflow-hidden shadow-2xl ring-8 ring-white -rotate-6 cm-float">
                    <img src={heroImages[0].image_url} alt={heroImages[0].title} className="w-full h-full object-cover" />
                  </div>
                  {heroImages[1] && (
                    <div className="absolute top-10 right-0 w-60 h-80 rounded-3xl overflow-hidden shadow-2xl ring-8 ring-white rotate-6 cm-float-slow">
                      <img src={heroImages[1].image_url} alt={heroImages[1].title} className="w-full h-full object-cover" />
                    </div>
                  )}
                  {heroImages[2] && (
                    <div className="absolute bottom-0 left-28 w-64 h-60 rounded-3xl overflow-hidden shadow-2xl ring-8 ring-white -rotate-2 cm-float">
                      <img src={heroImages[2].image_url} alt={heroImages[2].title} className="w-full h-full object-cover" />
                    </div>
                  )}
                </>
              ) : (
                <div className="absolute inset-8 rounded-[2.5rem] bg-gradient-to-br from-primary to-primary-container flex items-center justify-center shadow-2xl">
                  <span className="material-symbols-outlined text-white/30 text-[160px]">storefront</span>
                </div>
              )}

              {/* Cartes flottantes */}
              <div className="absolute top-24 -left-4 bg-white rounded-2xl shadow-xl px-4 py-3 flex items-center gap-3 cm-float-slow">
                <div className="w-10 h-10 rounded-xl bg-green-100 text-green-600 flex items-center justify-center">
                  <span className="material-symbols-outlined text-[22px]">trending_down</span>
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide">Économisez jusqu'à</p>
                  <p className="font-bold text-gray-900">70 %</p>
                </div>
              </div>

              <div className="absolute bottom-10 right-2 bg-white rounded-2xl shadow-xl px-4 py-3 flex items-center gap-3 cm-float">
                <div className="w-10 h-10 rounded-xl bg-orange-100 text-secondary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[22px]">bolt</span>
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide">Publication</p>
                  <p className="font-bold text-gray-900">en 1 minute</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ============ STATS ============ */}
        <section className="max-w-7xl mx-auto px-4 lg:px-8 -mt-10 relative z-10">
          <div className="bg-white rounded-3xl border border-gray-100 shadow-[0_10px_40px_-15px_rgba(0,0,0,0.12)] grid grid-cols-3 divide-x divide-gray-100">
            {[
              { value: stats.annonces, label: 'Annonces actives', icon: 'sell' },
              { value: stats.campus, label: 'Campus connectés', icon: 'school' },
              { value: stats.vendeurs, label: 'Vendeurs actifs', icon: 'groups' },
            ].map(s => (
              <div key={s.label} className="py-6 px-4 flex flex-col md:flex-row items-center justify-center gap-2 md:gap-4 text-center md:text-left">
                <div className="w-12 h-12 rounded-2xl bg-primary-tint text-primary flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[24px]">{s.icon}</span>
                </div>
                <div>
                  <p className="font-headline text-[28px] leading-none text-gray-900">{s.value}</p>
                  <p className="text-[13px] font-semibold text-gray-500 mt-1">{s.label}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ============ CATEGORIES ============ */}
        <section className="max-w-7xl mx-auto px-4 lg:px-8 mt-20">
          <div className="flex items-end justify-between mb-8">
            <div>
              <h2 className="font-headline text-[30px] text-gray-900">Parcourir par catégorie</h2>
              <p className="text-gray-500 mt-1">Trouvez exactement ce dont vous avez besoin.</p>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {CATEGORIES.map((cat) => {
              const count = products.filter(p => p.category === cat.name).length
              const active = category === cat.name
              return (
                <button
                  key={cat.name}
                  onClick={() => selectCategory(cat.name)}
                  className={`group relative overflow-hidden p-6 rounded-3xl flex flex-col items-center gap-3 border transition-all duration-300 ${
                    active
                      ? 'bg-primary text-white border-primary shadow-xl shadow-primary/25 -translate-y-1'
                      : 'bg-white border-gray-100 hover:border-primary/30 hover:shadow-xl hover:-translate-y-1'
                  }`}
                >
                  <div className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-all duration-300 ${
                    active ? 'bg-white/20' : 'bg-primary-tint group-hover:bg-primary group-hover:scale-110'
                  }`}>
                    <span className={`material-symbols-outlined text-[28px] transition-colors ${
                      active ? 'text-white' : 'text-primary group-hover:text-white'
                    }`}>{cat.icon}</span>
                  </div>
                  <div className="text-center">
                    <p className="font-bold text-[14px] leading-tight">{cat.name}</p>
                    <p className={`text-[12px] mt-1 font-medium ${active ? 'text-white/70' : 'text-gray-400'}`}>
                      {count} article{count > 1 ? 's' : ''}
                    </p>
                  </div>
                </button>
              )
            })}
          </div>
        </section>

        {/* ============ CATALOGUE ============ */}
        <section ref={catalogRef} className="max-w-7xl mx-auto px-4 lg:px-8 mt-20 scroll-mt-24">
          <div className="mb-8">
            <h2 className="font-headline text-[34px] text-gray-900">
              {category === 'all' ? 'Les dernières pépites' : category}
            </h2>
            <p className="text-gray-500 mt-1">Découvrez ce que les étudiants vendent près de chez vous.</p>
          </div>

          {/* Barre de filtres collante */}
          <div className="sticky top-[88px] z-30 bg-white/90 backdrop-blur-xl rounded-3xl border border-gray-100 shadow-[0_8px_30px_-12px_rgba(0,0,0,0.12)] p-4 mb-6">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              {CONDITIONS.map(c => (
                <button
                  key={c}
                  onClick={() => setCondition(c)}
                  className={`px-4 py-2 rounded-full text-[13px] font-semibold transition-all ${
                    condition === c
                      ? 'bg-gray-900 text-white shadow-md'
                      : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <select
                value={campus}
                onChange={(e) => setCampus(e.target.value)}
                className="px-4 py-2.5 rounded-full border border-gray-200 bg-white text-[13px] font-semibold text-gray-700 outline-none cursor-pointer hover:border-gray-300"
              >
                <option value="all">Tous les campus</option>
                {campusList.map(c => <option key={c} value={c}>{c}</option>)}
              </select>

              <div className="flex items-center gap-2">
                <input
                  type="number" min="0" placeholder="Prix min" value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                  className="w-28 px-4 py-2.5 rounded-full border border-gray-200 text-[13px] font-semibold outline-none focus:border-primary"
                />
                <span className="text-gray-300">—</span>
                <input
                  type="number" min="0" placeholder="Prix max" value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  className="w-28 px-4 py-2.5 rounded-full border border-gray-200 text-[13px] font-semibold outline-none focus:border-primary"
                />
                <span className="text-[13px] font-semibold text-gray-400">DH</span>
              </div>

              <div className="flex items-center gap-2 ml-auto">
                <div className="relative hidden md:block">
                  <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-[18px]">search</span>
                  <input
                    type="text" placeholder="Filtrer..." value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-44 pl-9 pr-3 py-2.5 rounded-full border border-gray-200 text-[13px] font-medium outline-none focus:border-primary"
                  />
                </div>
                <select
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                  className="px-4 py-2.5 rounded-full border border-gray-200 bg-white text-[13px] font-semibold text-gray-700 outline-none cursor-pointer hover:border-gray-300"
                >
                  <option value="recent">Plus récents</option>
                  <option value="asc">Prix croissant</option>
                  <option value="desc">Prix décroissant</option>
                </select>
              </div>
            </div>
          </div>

          {/* Résultats + chips */}
          <div className="flex flex-wrap items-center gap-3 mb-6">
            <p className="text-sm font-semibold text-gray-500">
              {filtered.length} résultat{filtered.length > 1 ? 's' : ''}
            </p>
            {category !== 'all' && (
              <button onClick={() => setCategory('all')} className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-primary-tint text-primary text-[12px] font-bold">
                {category} <span className="material-symbols-outlined text-[14px]">close</span>
              </button>
            )}
            {search && (
              <button onClick={() => setSearch('')} className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-primary-tint text-primary text-[12px] font-bold">
                « {search} » <span className="material-symbols-outlined text-[14px]">close</span>
              </button>
            )}
            {hasFilters && (
              <button onClick={resetFilters} className="text-[12px] font-bold text-secondary hover:underline">
                Tout réinitialiser
              </button>
            )}
          </div>

          {/* Grille */}
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {[1, 2, 3, 4, 5, 6, 7, 8].map(i => (
                <div key={i} className="bg-white rounded-3xl border border-gray-100 overflow-hidden animate-pulse">
                  <div className="aspect-[4/3] bg-gray-100"></div>
                  <div className="p-5 space-y-3">
                    <div className="h-3 w-20 bg-gray-100 rounded"></div>
                    <div className="h-4 w-3/4 bg-gray-100 rounded"></div>
                    <div className="h-6 w-24 bg-gray-100 rounded"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-24 bg-white border border-gray-100 rounded-3xl shadow-sm">
              <div className="w-20 h-20 mx-auto rounded-full bg-gray-50 flex items-center justify-center mb-5">
                <span className="material-symbols-outlined text-5xl text-gray-300">search_off</span>
              </div>
              <p className="text-gray-700 text-lg font-bold">Aucune annonce trouvée</p>
              <p className="text-gray-400 mt-1">Essayez de modifier vos critères de recherche.</p>
              <button onClick={resetFilters} className="mt-6 px-6 py-2.5 rounded-full bg-gray-900 text-white font-semibold hover:bg-primary transition-colors">
                Effacer les filtres
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 md:gap-8">
              {filtered.map((product, i) => (
                <div key={product.id} className="animate-fade-in-up" style={{ animationDelay: `${Math.min(i, 8) * 60}ms`, opacity: 0 }}>
                  <ProductCard product={product} />
                </div>
              ))}
            </div>
          )}
        </section>

        {/* ============ COMMENT ÇA MARCHE ============ */}
        <section className="max-w-7xl mx-auto px-4 lg:px-8 mt-28">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="inline-block px-3 py-1 rounded-full bg-primary-tint text-primary text-[12px] font-bold uppercase tracking-wider mb-4">
              Simple comme bonjour
            </span>
            <h2 className="font-headline text-[36px] text-gray-900">Comment ça marche ?</h2>
            <p className="text-gray-500 mt-3">Trois étapes suffisent pour vendre ou acheter sur Campus Market.</p>
          </div>

          <div className="grid md:grid-cols-3 gap-6 relative">
            {STEPS.map((s, i) => (
              <div key={s.title} className="relative bg-white rounded-3xl border border-gray-100 p-8 hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
                <span className="absolute top-6 right-7 font-headline text-[56px] leading-none text-gray-100">{i + 1}</span>
                <div className="w-14 h-14 rounded-2xl bg-primary text-white flex items-center justify-center mb-6 shadow-lg shadow-primary/25">
                  <span className="material-symbols-outlined text-[28px]">{s.icon}</span>
                </div>
                <h3 className="font-bold text-[18px] text-gray-900 mb-2">{s.title}</h3>
                <p className="text-gray-500 leading-relaxed text-[15px]">{s.text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ============ BANNIÈRE CTA ============ */}
        <section className="max-w-7xl mx-auto px-4 lg:px-8 mt-28 mb-24">
          <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-primary via-primary to-primary-container px-8 md:px-16 py-14 md:py-16 flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="absolute -right-20 -top-20 w-80 h-80 rounded-full bg-white/5"></div>
            <div className="absolute -right-4 -bottom-24 w-64 h-64 rounded-full bg-white/5"></div>
            <div className="relative text-center md:text-left max-w-xl">
              <h2 className="font-headline text-[34px] md:text-[42px] text-white leading-tight mb-3">
                Vous avez quelque chose à vendre ?
              </h2>
              <p className="text-white/70 text-lg">
                Transformez vos anciens livres, vêtements et équipements en argent. C'est gratuit et ça prend une minute.
              </p>
            </div>
            <Link
              to={user ? '/publier' : '/login'}
              className="relative shrink-0 inline-flex items-center gap-2 px-8 py-4 rounded-full bg-white text-primary font-bold text-[16px] hover:scale-105 hover:shadow-2xl transition-all duration-300"
            >
              <span className="material-symbols-outlined">add_circle</span>
              Publier une annonce
            </Link>
          </div>
        </section>
      </main>

      {/* ============ FOOTER ============ */}
      <footer className="bg-gray-900 text-gray-400">
        <div className="max-w-7xl mx-auto px-4 lg:px-8 py-16 grid grid-cols-2 md:grid-cols-4 gap-10">
          <div className="col-span-2 md:col-span-1">
            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-10 h-10 rounded-xl bg-primary text-white flex items-center justify-center">
                <span className="material-symbols-outlined text-[22px]">storefront</span>
              </div>
              <span className="font-headline text-[22px] text-white">Campus Market</span>
            </div>
            <p className="text-sm leading-relaxed">
              La plateforme d'achat et de vente de confiance, créée par des étudiants pour des étudiants.
            </p>
          </div>

          <div>
            <h3 className="text-white font-bold mb-4">Explorer</h3>
            <ul className="space-y-2.5 text-sm">
              <li><Link to="/" className="hover:text-white transition-colors">Toutes les annonces</Link></li>
              <li><Link to="/favoris" className="hover:text-white transition-colors">Mes favoris</Link></li>
              <li><Link to="/commandes" className="hover:text-white transition-colors">Mes commandes</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-white font-bold mb-4">Vendre</h3>
            <ul className="space-y-2.5 text-sm">
              <li><Link to="/publier" className="hover:text-white transition-colors">Publier une annonce</Link></li>
              <li><Link to="/dashboard" className="hover:text-white transition-colors">Mon espace vendeur</Link></li>
              <li><Link to="/messagerie" className="hover:text-white transition-colors">Messagerie</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-white font-bold mb-4">Informations</h3>
            <ul className="space-y-2.5 text-sm">
              <li><a href="#" className="hover:text-white transition-colors">Centre d'aide</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Confidentialité</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Conditions d'utilisation</a></li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/10">
          <div className="max-w-7xl mx-auto px-4 lg:px-8 py-6 flex flex-col md:flex-row items-center justify-between gap-3 text-[13px]">
            <p>© 2026 Campus Market. Tous droits réservés.</p>
            <p className="flex items-center gap-1.5">Fait avec <span className="text-red-400">❤</span> pour les étudiants</p>
          </div>
        </div>
      </footer>
    </div>
  )
}