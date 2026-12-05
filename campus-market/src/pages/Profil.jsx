import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Avatar from '../components/Avatar'
import { useAuth } from '../context/AuthContext'
import api from '../services/api'
import { compressImage } from '../utils/image'

export default function Profil() {
  const { user, login, logout } = useAuth()
  const navigate = useNavigate()
  const fileRef = useRef(null)

  const [name, setName] = useState(user.name)
  const [savingName, setSavingName] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [msg, setMsg] = useState(null) // { type: 'success' | 'error', text }

  const [pwd, setPwd] = useState({ current: '', next: '', confirm: '' })
  const [savingPwd, setSavingPwd] = useState(false)

  const [nbFavoris, setNbFavoris] = useState(0)
  const [nbCommandes, setNbCommandes] = useState(0)
  const [nbAnnonces, setNbAnnonces] = useState(0)

  const notify = (type, text) => {
    setMsg({ type, text })
    setTimeout(() => setMsg(null), 3500)
  }

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [fav, cmd, ann] = await Promise.all([
          api.get(`/favorites/${user.id}`),
          api.get(`/orders/buyer/${user.id}`),
          api.get(`/products/user/${user.id}`),
        ])
        setNbFavoris(fav.data.length)
        setNbCommandes(cmd.data.length)
        setNbAnnonces(ann.data.length)
      } catch (error) {
        console.error('Erreur stats', error)
      }
    }
    fetchStats()
  }, [user.id])

  // ---------- Photo de profil ----------
  const handleAvatar = async (e) => {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) return notify('error', 'Choisissez une image (JPG, PNG ou WEBP).')
    if (file.size > 20 * 1024 * 1024) return notify('error', 'Cette image est trop lourde (20 Mo maximum).')

    setUploading(true)
    try {
      const compressed = await compressImage(file, 512, 0.85)
      const data = new FormData()
      data.append('avatar', compressed)

      const res = await api.post(`/users/${user.id}/avatar`, data)
      login({ ...user, avatar_url: res.data.avatar_url })
      notify('success', 'Photo de profil mise à jour.')
    } catch (err) {
      notify('error', err.response?.data?.message || "Erreur lors de l'envoi de la photo.")
    } finally {
      setUploading(false)
    }
  }

  const handleRemoveAvatar = async () => {
    if (!window.confirm('Supprimer votre photo de profil ?')) return
    setUploading(true)
    try {
      await api.delete(`/users/${user.id}/avatar`)
      login({ ...user, avatar_url: null })
      notify('success', 'Photo de profil supprimée.')
    } catch (err) {
      notify('error', err.response?.data?.message || 'Erreur lors de la suppression.')
    } finally {
      setUploading(false)
    }
  }

  // ---------- Nom ----------
  const handleUpdateName = async (e) => {
    e.preventDefault()
    setSavingName(true)
    try {
      const res = await api.put(`/users/${user.id}`, { name })
      login({ ...user, name: res.data.name })
      notify('success', 'Informations enregistrées.')
    } catch (err) {
      notify('error', err.response?.data?.message || 'Erreur lors de la modification.')
    } finally {
      setSavingName(false)
    }
  }

  // ---------- Mot de passe ----------
  const handlePassword = async (e) => {
    e.preventDefault()
    if (pwd.next !== pwd.confirm) return notify('error', 'Les deux mots de passe ne correspondent pas.')

    setSavingPwd(true)
    try {
      await api.put(`/users/${user.id}/password`, { current_password: pwd.current, new_password: pwd.next })
      setPwd({ current: '', next: '', confirm: '' })
      notify('success', 'Mot de passe modifié.')
    } catch (err) {
      notify('error', err.response?.data?.message || 'Erreur lors du changement de mot de passe.')
    } finally {
      setSavingPwd(false)
    }
  }

  const inputCls = 'w-full px-4 py-3 rounded-2xl border border-gray-200 bg-white focus:border-primary focus:ring-2 focus:ring-primary/10 outline-none transition-all'

  return (
    <div className="min-h-screen bg-[#F8FAF8] font-sans text-gray-900">
      <Navbar />

      <main className="max-w-3xl mx-auto px-4 py-10 flex flex-col gap-6">

        {msg && (
          <div className={`p-4 rounded-2xl text-sm font-semibold border ${msg.type === 'error' ? 'bg-red-50 text-red-700 border-red-100' : 'bg-green-50 text-green-700 border-green-100'}`}>
            {msg.text}
          </div>
        )}

        {/* CARTE D'IDENTITÉ */}
        <section className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm flex flex-col md:flex-row md:items-center gap-6">
          <div className="flex items-center gap-5">
            <div className="relative">
              <Avatar
                name={user.name}
                url={user.avatar_url}
                size="w-24 h-24"
                text="text-4xl"
                width={300}
                className={`ring-4 ring-primary-tint ${uploading ? 'opacity-50' : ''}`}
              />
              {uploading && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="material-symbols-outlined animate-spin text-primary">progress_activity</span>
                </div>
              )}
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                className="absolute -bottom-1 -right-1 w-9 h-9 rounded-full bg-gray-900 text-white flex items-center justify-center shadow-lg hover:bg-primary transition-colors disabled:opacity-50"
                title="Changer la photo"
              >
                <span className="material-symbols-outlined text-[18px]">photo_camera</span>
              </button>
              <input ref={fileRef} type="file" accept="image/*" onChange={handleAvatar} className="hidden" />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="font-headline text-[26px] text-primary truncate">{user.name}</h1>
                {user.role === 'admin' && (
                  <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-orange-100 text-orange-800 font-bold">Administrateur</span>
                )}
              </div>
              <p className="text-sm text-gray-500 truncate">{user.email}</p>
              {user.campus && <p className="text-sm text-gray-400 mt-0.5">Campus : {user.campus}</p>}

              <div className="flex items-center gap-4 mt-3">
                <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading} className="text-[13px] font-bold text-primary hover:underline disabled:opacity-50">
                  {user.avatar_url ? 'Changer la photo' : 'Ajouter une photo'}
                </button>
                {user.avatar_url && (
                  <button type="button" onClick={handleRemoveAvatar} disabled={uploading} className="text-[13px] font-bold text-red-500 hover:underline disabled:opacity-50">
                    Supprimer
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="flex gap-6 md:ml-auto border-t md:border-t-0 md:border-l border-gray-100 pt-4 md:pt-0 md:pl-6">
            {[
              { v: nbAnnonces, l: 'Annonces' },
              { v: nbFavoris, l: 'Favoris' },
              { v: nbCommandes, l: 'Commandes' },
            ].map(s => (
              <div key={s.l} className="text-center">
                <p className="text-2xl font-headline text-gray-900">{s.v}</p>
                <p className="text-xs text-gray-500 font-semibold">{s.l}</p>
              </div>
            ))}
          </div>
        </section>

        {/* INFORMATIONS */}
        <form onSubmit={handleUpdateName} className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm flex flex-col gap-4">
          <h2 className="font-bold text-[18px] text-primary">Informations personnelles</h2>
          <div>
            <label className="text-sm font-bold text-gray-800 mb-1.5 block">Nom complet</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} className={inputCls} required />
          </div>
          <div>
            <label className="text-sm font-bold text-gray-800 mb-1.5 block">E-mail</label>
            <input type="email" value={user.email} disabled className={`${inputCls} bg-gray-50 text-gray-400 cursor-not-allowed`} />
          </div>
          <div className="flex justify-end">
            <button type="submit" disabled={savingName || name.trim() === user.name} className="px-6 py-2.5 rounded-full bg-gray-900 text-white font-bold hover:bg-primary transition-colors disabled:opacity-40">
              {savingName ? 'Enregistrement...' : 'Enregistrer'}
            </button>
          </div>
        </form>

        {/* MOT DE PASSE */}
        <form onSubmit={handlePassword} className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm flex flex-col gap-4">
          <h2 className="font-bold text-[18px] text-primary">Sécurité du compte</h2>
          <div>
            <label className="text-sm font-bold text-gray-800 mb-1.5 block">Mot de passe actuel</label>
            <input type="password" value={pwd.current} onChange={(e) => setPwd({ ...pwd, current: e.target.value })} placeholder="••••••••" className={inputCls} required />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-bold text-gray-800 mb-1.5 block">Nouveau mot de passe</label>
              <input type="password" value={pwd.next} onChange={(e) => setPwd({ ...pwd, next: e.target.value })} placeholder="6 caractères minimum" className={inputCls} required minLength={6} />
            </div>
            <div>
              <label className="text-sm font-bold text-gray-800 mb-1.5 block">Confirmer</label>
              <input type="password" value={pwd.confirm} onChange={(e) => setPwd({ ...pwd, confirm: e.target.value })} placeholder="••••••••" className={inputCls} required minLength={6} />
            </div>
          </div>
          <div className="flex justify-end">
            <button type="submit" disabled={savingPwd} className="px-6 py-2.5 rounded-full bg-gray-900 text-white font-bold hover:bg-primary transition-colors disabled:opacity-40">
              {savingPwd ? 'Modification...' : 'Changer le mot de passe'}
            </button>
          </div>
        </form>

        <button
          onClick={() => { logout(); navigate('/') }}
          className="self-start inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-red-200 text-red-600 font-semibold hover:bg-red-50 transition-colors"
        >
          <span className="material-symbols-outlined text-[18px]">logout</span>
          Se déconnecter
        </button>
      </main>
    </div>
  )
}