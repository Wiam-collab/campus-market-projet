import { useRef, useState } from 'react'
import Avatar from './Avatar'
import { useAuth } from '../context/AuthContext'
import api from '../services/api'

const MAX_SIZE = 5 * 1024 * 1024

export default function AvatarUploader() {
  const { user, login } = useAuth()
  const fileInput = useRef(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleFile = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    if (!file.type.startsWith('image/')) return setError('Le fichier doit être une image.')
    if (file.size > MAX_SIZE) return setError('Image trop lourde (5 Mo maximum).')

    setError('')
    setLoading(true)
    try {
      const data = new FormData()
      data.append('avatar', file)
      const res = await api.put(`/avatar/${user.id}`, data)
      login({ ...user, avatar_url: res.data.avatar_url })
    } catch (err) {
      setError(err.response?.data?.message || "Erreur lors de l'envoi.")
    } finally {
      setLoading(false)
      if (fileInput.current) fileInput.current.value = ''
    }
  }

  const handleRemove = async () => {
    setLoading(true)
    try {
      await api.delete(`/avatar/${user.id}`)
      login({ ...user, avatar_url: null })
    } catch (err) {
      setError('Erreur lors de la suppression.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex items-center gap-5">
      <div className="relative">
        <Avatar user={user} size={96} />
        {loading && (
          <div className="absolute inset-0 rounded-full bg-white/70 flex items-center justify-center">
            <span className="w-6 h-6 border-2 border-primary/30 border-t-primary rounded-full animate-spin"></span>
          </div>
        )}
      </div>

      <div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => fileInput.current?.click()}
            disabled={loading}
            className="px-4 py-2 rounded-full bg-primary text-white text-sm font-semibold hover:bg-primary-container transition-colors disabled:opacity-60"
          >
            {user?.avatar_url ? 'Changer la photo' : 'Ajouter une photo'}
          </button>
          {user?.avatar_url && (
            <button
              type="button"
              onClick={handleRemove}
              disabled={loading}
              className="px-4 py-2 rounded-full text-sm font-semibold text-red-600 hover:bg-red-50 transition-colors"
            >
              Retirer
            </button>
          )}
        </div>
        <p className="text-xs text-gray-400 mt-2">JPG, PNG ou WEBP · 5 Mo max</p>
        {error && <p className="text-xs font-semibold text-red-600 mt-1">{error}</p>}
      </div>

      <input ref={fileInput} type="file" accept="image/*" onChange={handleFile} className="hidden" />
    </div>
  )
}