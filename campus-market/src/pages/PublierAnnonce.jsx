import { useState, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar'
import { useAuth } from '../context/AuthContext'
import api from '../services/api'
import { CAMPUS_LIST, DEFAULT_CAMPUS } from '../constants/campus'

const inputClass =
  'w-full px-4 py-3 rounded-2xl border border-gray-200 bg-white text-gray-900 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10 placeholder-gray-400'
const labelClass = 'block text-sm font-semibold text-gray-700 mb-1.5'

const categories = [
  { name: 'Informatique', icon: 'laptop_mac' },
  { name: 'Livres & Cours', icon: 'auto_stories' },
  { name: 'Matériel TP', icon: 'science' },
  { name: 'Vêtements', icon: 'checkroom' },
  { name: 'Chambre & Bureau', icon: 'chair' },
]

const conditions = ['Neuf', 'Très bon état', 'Bon état', 'Usagé']
const MAX_SIZE = 5 * 1024 * 1024
const MAX_PHOTOS = 5

export default function PublierAnnonce() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const fileInput = useRef(null)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [photos, setPhotos] = useState([]) // [{ file, url }]
  const [dragging, setDragging] = useState(false)

  const [form, setForm] = useState({
    title: '', description: '', price: '',
    category: 'Informatique', condition: 'Neuf',
    campus: user?.campus && CAMPUS_LIST.includes(user.campus) ? user.campus : DEFAULT_CAMPUS,
  })

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const addFiles = (fileList) => {
    const incoming = Array.from(fileList || [])
    if (incoming.length === 0) return

    const accepted = []
    for (const file of incoming) {
      if (!file.type.startsWith('image/')) {
        return setError('Les fichiers doivent être des images (JPG, PNG ou WEBP).')
      }
      if (file.size > MAX_SIZE) {
        return setError(`« ${file.name} » est trop lourde (5 Mo maximum).`)
      }
      accepted.push({ file, url: URL.createObjectURL(file) })
    }

    if (photos.length + accepted.length > MAX_PHOTOS) {
      return setError(`Vous pouvez ajouter ${MAX_PHOTOS} photos maximum.`)
    }

    setError('')
    setPhotos([...photos, ...accepted])
    if (fileInput.current) fileInput.current.value = ''
  }

  const removePhoto = (index) => setPhotos(photos.filter((_, i) => i !== index))

  const makeMain = (index) => {
    const copy = [...photos]
    const [picked] = copy.splice(index, 1)
    setPhotos([picked, ...copy])
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setDragging(false)
    addFiles(e.dataTransfer.files)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (Number(form.price) < 0) return setError('Le prix doit être positif.')

    setLoading(true)
    try {
      const data = new FormData()
      Object.entries(form).forEach(([key, value]) => data.append(key, value))
      data.append('seller_id', user.id)
      photos.forEach((p) => data.append('images', p.file))

      await api.post('/products', data)
      navigate('/dashboard')
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors de la publication.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#F8FAF8] font-sans text-gray-900">
      <Navbar />

      <main className="max-w-3xl mx-auto px-4 lg:px-8 py-10">
        <Link to="/" className="inline-flex items-center gap-1 text-sm font-semibold text-gray-500 hover:text-primary mb-6 transition-colors">
          <span className="material-symbols-outlined text-[18px]">arrow_back</span>
          Retour aux annonces
        </Link>

        <div className="bg-white rounded-3xl border border-gray-100 shadow-[0_8px_30px_rgba(0,69,65,0.06)] p-6 md:p-10">
          <h1 className="font-headline text-[34px] text-gray-900">Publier une annonce</h1>
          <p className="text-gray-500 font-medium mt-1 mb-8">
            Quelques informations suffisent pour mettre votre article en vente.
          </p>

          {error && (
            <div className="mb-6 p-4 rounded-2xl bg-red-50 text-red-700 text-sm font-semibold flex items-start gap-2">
              <span className="material-symbols-outlined text-[20px] shrink-0">error</span>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-7">

            {/* PHOTOS */}
            <div>
              <div className="flex items-baseline justify-between">
                <label className={labelClass}>Photos</label>
                <span className="text-xs text-gray-400 font-medium">{photos.length}/{MAX_PHOTOS}</span>
              </div>

              {photos.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-3">
                  {photos.map((p, i) => (
                    <div key={p.url} className="relative aspect-square rounded-2xl overflow-hidden bg-gray-50 border border-gray-100 group">
                      <img src={p.url} alt={`Photo ${i + 1}`} className="w-full h-full object-cover" />

                      {i === 0 ? (
                        <span className="absolute top-2 left-2 px-2.5 py-1 rounded-full bg-primary text-white text-[11px] font-bold shadow">
                          Principale
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => makeMain(i)}
                          className="absolute bottom-2 left-2 px-2.5 py-1 rounded-full bg-white/90 text-gray-700 text-[11px] font-bold shadow opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          Mettre en avant
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => removePhoto(i)}
                        className="absolute top-2 right-2 w-8 h-8 rounded-full bg-white/90 text-red-500 shadow flex items-center justify-center hover:bg-white transition-colors"
                        aria-label="Retirer la photo"
                      >
                        <span className="material-symbols-outlined text-[18px]">close</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {photos.length < MAX_PHOTOS && (
                <button
                  type="button"
                  onClick={() => fileInput.current?.click()}
                  onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={handleDrop}
                  className={`w-full rounded-3xl border-2 border-dashed px-6 flex flex-col items-center text-center transition-all ${
                    photos.length === 0 ? 'py-12' : 'py-6'
                  } ${
                    dragging
                      ? 'border-primary bg-primary-tint scale-[1.01]'
                      : 'border-gray-200 hover:border-primary/50 hover:bg-primary-tint/40'
                  }`}
                >
                  <div className="w-14 h-14 rounded-2xl bg-primary-tint text-primary flex items-center justify-center mb-3">
                    <span className="material-symbols-outlined text-[30px]">add_photo_alternate</span>
                  </div>
                  <p className="font-bold text-gray-800">
                    {photos.length === 0 ? 'Glissez vos photos ici ou cliquez pour parcourir' : "Ajouter d'autres photos"}
                  </p>
                  <p className="text-sm text-gray-400 mt-1">JPG, PNG ou WEBP · {MAX_PHOTOS} photos max · 5 Mo chacune</p>
                </button>
              )}

              <input
                ref={fileInput}
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => addFiles(e.target.files)}
                className="hidden"
              />
            </div>

            {/* TITRE */}
            <div>
              <label className={labelClass}>Titre de l'annonce</label>
              <input
                type="text" name="title" required maxLength={100}
                value={form.title} onChange={handleChange}
                placeholder="Ex. MacBook Air M1 256 Go"
                className={inputClass}
              />
            </div>

            {/* CATEGORIE */}
            <div>
              <label className={labelClass}>Catégorie</label>
              <div className="flex flex-wrap gap-2">
                {categories.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => setForm({ ...form, category: c.name })}
                    className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-semibold transition-all ${
                      form.category === c.name
                        ? 'bg-primary text-white shadow-md shadow-primary/20'
                        : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[18px]">{c.icon}</span>
                    {c.name}
                  </button>
                ))}
              </div>
            </div>

            {/* PRIX + CAMPUS */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className={labelClass}>Prix</label>
                <div className="relative">
                  <input
                    type="number" name="price" required min="0"
                    value={form.price} onChange={handleChange}
                    placeholder="Ex. 4500"
                    className={`${inputClass} pr-14`}
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-bold text-gray-400">DH</span>
                </div>
              </div>
              <div>
                <label className={labelClass}>École / Faculté</label>
                <select name="campus" value={form.campus} onChange={handleChange} className={inputClass}>
                  {CAMPUS_LIST.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* ETAT */}
            <div>
              <label className={labelClass}>État du produit</label>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                {conditions.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setForm({ ...form, condition: c })}
                    className={`py-2.5 rounded-full text-sm font-semibold transition-all ${
                      form.condition === c
                        ? 'bg-gray-900 text-white shadow-md'
                        : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            {/* DESCRIPTION */}
            <div>
              <div className="flex items-baseline justify-between">
                <label className={labelClass}>Description</label>
                <span className="text-xs text-gray-400 font-medium">{form.description.length}/1000</span>
              </div>
              <textarea
                name="description" required rows="5" maxLength={1000}
                value={form.description} onChange={handleChange}
                placeholder="Décrivez votre article : état, accessoires fournis, raison de la vente..."
                className={`${inputClass} resize-none`}
              ></textarea>
            </div>

            {/* ACTIONS */}
            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-6 border-t border-gray-100">
              <Link
                to="/"
                className="px-8 py-3.5 rounded-full border border-gray-200 text-center font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Annuler
              </Link>
              <button
                type="submit"
                disabled={loading}
                className="px-10 py-3.5 rounded-full bg-primary text-white font-bold hover:bg-primary-container hover:shadow-xl hover:shadow-primary/20 transition-all disabled:opacity-60 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2"
              >
                {loading && (
                  <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin"></span>
                )}
                {loading ? 'Publication...' : "Publier l'annonce"}
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  )
}