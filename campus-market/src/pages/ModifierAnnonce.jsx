import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import { useAuth } from '../context/AuthContext'
import api from '../services/api'
import { CAMPUS_LIST, DEFAULT_CAMPUS } from '../constants/campus'

const inputClass =
  'w-full px-4 py-3 rounded-2xl border border-gray-200 bg-white text-gray-900 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10'
const labelClass = 'block text-sm font-semibold text-gray-700 mb-1.5'

const MAX_PHOTOS = 5
const MAX_SIZE = 5 * 1024 * 1024

export default function ModifierAnnonce() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const fileInput = useRef(null)

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [existing, setExisting] = useState([]) // [{ id, image_url }]
  const [removeIds, setRemoveIds] = useState([])
  const [newPhotos, setNewPhotos] = useState([]) // [{ file, url }]
  const [isRemovedByAdmin, setIsRemovedByAdmin] = useState(false)
  const [form, setForm] = useState({
    title: '', description: '', price: '', category: 'Informatique',
    condition: 'Neuf', campus: DEFAULT_CAMPUS, status: 'disponible',
  })

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        const res = await api.get(`/products/${id}`)
        const p = res.data

        if (user && p.seller_id !== user.id && user.role !== 'admin') {
          navigate('/dashboard')
          return
        }

        setForm({
          title: p.title || '',
          description: p.description || '',
          price: String(parseFloat(p.price)),
          category: p.category,
          condition: p.condition,
          campus: p.campus,
          status: p.status === 'retire' ? 'disponible' : p.status,
        })
        setIsRemovedByAdmin(p.status === 'retire')
        setExisting(p.images || [])
      } catch (err) {
        setError("Impossible de charger l'annonce.")
      } finally {
        setLoading(false)
      }
    }
    fetchProduct()
  }, [id, user, navigate])

  const keptExisting = existing.filter((img) => !removeIds.includes(img.id))
  const totalPhotos = keptExisting.length + newPhotos.length

  // Si l'ancienne valeur (ex. "FST") n'est plus dans la liste, on l'affiche quand même
  const campusOptions = CAMPUS_LIST.includes(form.campus) ? CAMPUS_LIST : [form.campus, ...CAMPUS_LIST]

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const toggleRemove = (imgId) => {
    setRemoveIds(removeIds.includes(imgId) ? removeIds.filter((i) => i !== imgId) : [...removeIds, imgId])
  }

  const addFiles = (fileList) => {
    const incoming = Array.from(fileList || [])
    if (incoming.length === 0) return

    const accepted = []
    for (const file of incoming) {
      if (!file.type.startsWith('image/')) return setError('Les fichiers doivent être des images.')
      if (file.size > MAX_SIZE) return setError(`« ${file.name} » est trop lourde (5 Mo maximum).`)
      accepted.push({ file, url: URL.createObjectURL(file) })
    }

    if (totalPhotos + accepted.length > MAX_PHOTOS) {
      return setError(`Maximum ${MAX_PHOTOS} photos par annonce.`)
    }

    setError('')
    setNewPhotos([...newPhotos, ...accepted])
    if (fileInput.current) fileInput.current.value = ''
  }

  const removeNew = (index) => setNewPhotos(newPhotos.filter((_, i) => i !== index))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      const data = new FormData()
      Object.entries(form).forEach(([key, value]) => data.append(key, value))
      data.append('remove_ids', JSON.stringify(removeIds))
      newPhotos.forEach((p) => data.append('images', p.file))

      await api.put(`/products/${id}`, data)
      navigate('/dashboard')
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors de la modification.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAF8]">
        <Navbar />
        <div className="max-w-3xl mx-auto px-4 py-12">
          <div className="h-[600px] bg-white rounded-3xl animate-pulse border border-gray-100"></div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#F8FAF8] font-sans text-gray-900">
      <Navbar />

      <main className="max-w-3xl mx-auto px-4 lg:px-8 py-10">
        <Link to="/dashboard" className="inline-flex items-center gap-1 text-sm font-semibold text-gray-500 hover:text-primary mb-6 transition-colors">
          <span className="material-symbols-outlined text-[18px]">arrow_back</span>
          Retour à mon espace
        </Link>

        <div className="bg-white rounded-3xl border border-gray-100 shadow-[0_8px_30px_rgba(0,69,65,0.06)] p-6 md:p-10">
          <h1 className="font-headline text-[32px] text-gray-900">Modifier l'annonce</h1>
          <p className="text-gray-500 font-medium mt-1 mb-8">Mettez à jour les informations de votre article.</p>

          {isRemovedByAdmin && (
            <div className="mb-6 p-4 rounded-2xl bg-red-50 text-red-700 text-sm font-semibold flex items-start gap-2">
              <span className="material-symbols-outlined text-[20px] shrink-0">gpp_bad</span>
              Cette annonce a été retirée par un administrateur. Vous pouvez la modifier, mais elle ne sera pas remise en ligne.
            </div>
          )}

          {error && (
            <div className="mb-6 p-4 rounded-2xl bg-red-50 text-red-700 text-sm font-semibold">{error}</div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-6">

            {/* PHOTOS */}
            <div>
              <div className="flex items-baseline justify-between">
                <label className={labelClass}>Photos</label>
                <span className="text-xs text-gray-400 font-medium">{totalPhotos}/{MAX_PHOTOS}</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {existing.map((img, i) => {
                  const removed = removeIds.includes(img.id)
                  return (
                    <div key={img.id} className="relative aspect-square rounded-2xl overflow-hidden bg-gray-50 border border-gray-100">
                      <img src={img.image_url} alt="" className={`w-full h-full object-cover transition ${removed ? 'opacity-30 grayscale' : ''}`} />
                      {i === 0 && !removed && (
                        <span className="absolute top-2 left-2 px-2.5 py-1 rounded-full bg-primary text-white text-[11px] font-bold shadow">
                          Principale
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => toggleRemove(img.id)}
                        className={`absolute top-2 right-2 w-8 h-8 rounded-full shadow flex items-center justify-center transition-colors ${
                          removed ? 'bg-primary text-white' : 'bg-white/90 text-red-500 hover:bg-white'
                        }`}
                        aria-label={removed ? 'Annuler le retrait' : 'Retirer la photo'}
                      >
                        <span className="material-symbols-outlined text-[18px]">{removed ? 'undo' : 'close'}</span>
                      </button>
                      {removed && (
                        <span className="absolute bottom-2 left-2 px-2.5 py-1 rounded-full bg-red-500 text-white text-[11px] font-bold">
                          Sera retirée
                        </span>
                      )}
                    </div>
                  )
                })}

                {newPhotos.map((p, i) => (
                  <div key={p.url} className="relative aspect-square rounded-2xl overflow-hidden bg-gray-50 border-2 border-primary/40">
                    <img src={p.url} alt="" className="w-full h-full object-cover" />
                    <span className="absolute bottom-2 left-2 px-2.5 py-1 rounded-full bg-emerald-500 text-white text-[11px] font-bold">
                      Nouvelle
                    </span>
                    <button
                      type="button"
                      onClick={() => removeNew(i)}
                      className="absolute top-2 right-2 w-8 h-8 rounded-full bg-white/90 text-red-500 shadow flex items-center justify-center hover:bg-white transition-colors"
                      aria-label="Retirer la photo"
                    >
                      <span className="material-symbols-outlined text-[18px]">close</span>
                    </button>
                  </div>
                ))}

                {totalPhotos < MAX_PHOTOS && (
                  <button
                    type="button"
                    onClick={() => fileInput.current?.click()}
                    className="aspect-square rounded-2xl border-2 border-dashed border-gray-200 hover:border-primary/50 hover:bg-primary-tint/40 flex flex-col items-center justify-center gap-1 text-gray-400 hover:text-primary transition-colors"
                  >
                    <span className="material-symbols-outlined text-[32px]">add_photo_alternate</span>
                    <span className="text-xs font-semibold">Ajouter</span>
                  </button>
                )}
              </div>

              <input
                ref={fileInput}
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => addFiles(e.target.files)}
                className="hidden"
              />
              <p className="text-xs text-gray-400 mt-2">
                La première photo est l'image principale. Les nouvelles photos s'ajoutent à la suite.
              </p>
            </div>

            <div>
              <label className={labelClass}>Titre</label>
              <input type="text" name="title" value={form.title} onChange={handleChange} className={inputClass} required />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className={labelClass}>Prix (DH)</label>
                <input type="number" min="0" name="price" value={form.price} onChange={handleChange} className={inputClass} required />
              </div>
              <div>
                <label className={labelClass}>Catégorie</label>
                <select name="category" value={form.category} onChange={handleChange} className={inputClass}>
                  <option value="Informatique">Informatique</option>
                  <option value="Livres & Cours">Livres & Cours</option>
                  <option value="Matériel TP">Matériel TP</option>
                  <option value="Vêtements">Vêtements</option>
                  <option value="Chambre & Bureau">Chambre & Bureau</option>
                </select>
              </div>
              <div>
                <label className={labelClass}>État</label>
                <select name="condition" value={form.condition} onChange={handleChange} className={inputClass}>
                  <option value="Neuf">Neuf</option>
                  <option value="Très bon état">Très bon état</option>
                  <option value="Bon état">Bon état</option>
                  <option value="Usagé">Usagé</option>
                </select>
              </div>
              <div>
                <label className={labelClass}>École / Faculté</label>
                <select name="campus" value={form.campus} onChange={handleChange} className={inputClass}>
                  {campusOptions.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className={labelClass}>Statut de l'annonce</label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { value: 'disponible', label: 'Disponible' },
                  { value: 'reserve', label: 'Réservé' },
                  { value: 'vendu', label: 'Vendu' },
                ].map((s) => (
                  <button
                    key={s.value}
                    type="button"
                    disabled={isRemovedByAdmin}
                    onClick={() => setForm({ ...form, status: s.value })}
                    className={`py-2.5 rounded-full text-sm font-semibold transition-all disabled:opacity-40 disabled:cursor-not-allowed ${
                      form.status === s.value
                        ? 'bg-gray-900 text-white shadow-md'
                        : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className={labelClass}>Description</label>
              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                rows="5"
                className={`${inputClass} resize-none`}
                required
              />
            </div>

            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-6 border-t border-gray-100">
              <Link
                to="/dashboard"
                className="px-8 py-3 rounded-full border border-gray-200 text-center font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Annuler
              </Link>
              <button
                type="submit"
                disabled={saving}
                className="px-8 py-3 rounded-full bg-primary text-white font-bold hover:bg-primary-container hover:shadow-xl hover:shadow-primary/20 transition-all disabled:opacity-60"
              >
                {saving ? 'Enregistrement...' : 'Enregistrer les modifications'}
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  )
}