import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../services/api'
import { CAMPUS_LIST, DEFAULT_CAMPUS } from '../constants/campus'

const inputClass =
  'w-full px-4 py-3 rounded-2xl border border-gray-200 bg-white text-gray-900 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10 placeholder-gray-400'
const labelClass = 'block text-sm font-semibold text-gray-700 mb-1.5'

const perks = [
  { icon: 'handshake', title: 'Remise en main propre', text: 'Rencontrez-vous directement sur le campus.' },
  { icon: 'school', title: '100% étudiant', text: 'Une communauté de confiance entre étudiants.' },
  { icon: 'shield', title: 'Annonces modérées', text: 'Signalez toute annonce suspecte en un clic.' },
]

export default function Login() {
  const [isLogin, setIsLogin] = useState(true)
  const [formData, setFormData] = useState({
    name: '', email: '', password: '', confirm: '', campus: DEFAULT_CAMPUS,
  })
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const { login } = useAuth()
  const navigate = useNavigate()

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
  }

  const switchMode = () => {
    setIsLogin(!isLogin)
    setError('')
    setShowPassword(false)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!isLogin) {
      if (formData.password.length < 6) {
        return setError('Le mot de passe doit contenir au moins 6 caractères.')
      }
      if (formData.password !== formData.confirm) {
        return setError('Les mots de passe ne correspondent pas.')
      }
    }

    setLoading(true)
    try {
      const endpoint = isLogin ? '/auth/login' : '/auth/register'
      const payload = isLogin
        ? { email: formData.email, password: formData.password }
        : { name: formData.name, email: formData.email, password: formData.password, campus: formData.campus }

      const response = await api.post(endpoint, payload)

      localStorage.setItem('token', response.data.token)
      login(response.data.user)

      navigate(response.data.user.role === 'admin' ? '/admin' : '/dashboard')
    } catch (err) {
      setError(err.response?.data?.message || 'Une erreur est survenue. Réessayez.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#F8FAF8] font-sans text-gray-900 flex">

      {/* PANNEAU GAUCHE */}
      <aside className="hidden lg:flex lg:w-[46%] relative overflow-hidden bg-gradient-to-br from-primary via-primary to-emerald-700 text-white p-14 flex-col justify-between">
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-white/10 blur-3xl"></div>
        <div className="absolute -bottom-32 -left-20 w-96 h-96 rounded-full bg-emerald-300/20 blur-3xl"></div>

        <Link to="/" className="relative flex items-center gap-3 w-fit">
          <div className="w-11 h-11 rounded-xl bg-white text-primary flex items-center justify-center shadow-lg">
            <span className="material-symbols-outlined text-[24px]">storefront</span>
          </div>
          <span className="font-headline text-[24px] tracking-tight">Campus Market</span>
        </Link>

        <div className="relative">
          <h2 className="font-headline text-[46px] leading-[1.1] mb-5">
            Donnez une seconde vie à vos objets.
          </h2>
          <p className="text-white/75 text-lg font-medium max-w-md mb-10">
            Achetez et vendez vos livres, votre matériel et vos vêtements directement sur votre campus.
          </p>

          <ul className="flex flex-col gap-5">
            {perks.map((p) => (
              <li key={p.title} className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-2xl bg-white/15 backdrop-blur flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[22px]">{p.icon}</span>
                </div>
                <div>
                  <p className="font-bold">{p.title}</p>
                  <p className="text-sm text-white/70">{p.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-sm text-white/50">© 2026 Campus Market</p>
      </aside>

      {/* FORMULAIRE */}
      <main className="flex-1 flex items-center justify-center p-5 sm:p-10">
        <div className="w-full max-w-md">

          <Link to="/" className="lg:hidden flex items-center gap-2.5 mb-8 w-fit">
            <div className="w-10 h-10 rounded-xl bg-primary text-white flex items-center justify-center shadow-lg shadow-primary/20">
              <span className="material-symbols-outlined text-[22px]">storefront</span>
            </div>
            <span className="font-headline text-[22px]">Campus Market</span>
          </Link>

          <div className="bg-white rounded-3xl border border-gray-100 shadow-[0_8px_30px_rgba(0,69,65,0.08)] p-7 sm:p-9">

            <div className="grid grid-cols-2 gap-1 p-1.5 bg-gray-50 rounded-full mb-8 border border-gray-100">
              {[
                { value: true, label: 'Connexion' },
                { value: false, label: 'Inscription' },
              ].map((tab) => (
                <button
                  key={tab.label}
                  type="button"
                  onClick={() => { if (isLogin !== tab.value) switchMode() }}
                  className={`py-2.5 rounded-full text-sm font-semibold transition-all ${
                    isLogin === tab.value ? 'bg-white text-primary shadow-sm' : 'text-gray-500 hover:text-gray-800'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <h1 className="font-headline text-[30px] text-gray-900 leading-tight">
              {isLogin ? 'Bon retour !' : 'Créer un compte'}
            </h1>
            <p className="text-gray-500 font-medium mt-1 mb-7">
              {isLogin
                ? 'Connectez-vous pour acheter et vendre sur le campus.'
                : 'Rejoignez la communauté en quelques secondes.'}
            </p>

            {error && (
              <div className="mb-5 p-4 rounded-2xl bg-red-50 text-red-700 text-sm font-semibold flex items-start gap-2">
                <span className="material-symbols-outlined text-[20px] shrink-0">error</span>
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-5">

              {!isLogin && (
                <div className="animate-fade-in">
                  <label className={labelClass}>Nom complet</label>
                  <input
                    type="text" name="name" required
                    value={formData.name} onChange={handleChange}
                    placeholder="Ex. Prénom Nom"
                    className={inputClass}
                    autoComplete="name"
                  />
                </div>
              )}

              <div>
                <label className={labelClass}>E-mail</label>
                <input
                  type="email" name="email" required
                  value={formData.email} onChange={handleChange}
                  placeholder="vous@exemple.com"
                  className={inputClass}
                  autoComplete="email"
                />
              </div>

              <div>
                <label className={labelClass}>Mot de passe</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'} name="password" required
                    value={formData.password} onChange={handleChange}
                    placeholder="••••••••"
                    className={`${inputClass} pr-12`}
                    autoComplete={isLogin ? 'current-password' : 'new-password'}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
                    aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                  >
                    <span className="material-symbols-outlined text-[20px]">
                      {showPassword ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
              </div>

              {!isLogin && (
                <>
                  <div className="animate-fade-in">
                    <label className={labelClass}>Confirmer le mot de passe</label>
                    <input
                      type={showPassword ? 'text' : 'password'} name="confirm" required
                      value={formData.confirm} onChange={handleChange}
                      placeholder="••••••••"
                      className={inputClass}
                      autoComplete="new-password"
                    />
                    <p className="text-xs text-gray-400 mt-1.5">6 caractères minimum.</p>
                  </div>

                  <div className="animate-fade-in">
                    <label className={labelClass}>École / Faculté</label>
                    <select name="campus" value={formData.campus} onChange={handleChange} className={inputClass}>
                      {CAMPUS_LIST.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              <button
                type="submit"
                disabled={loading}
                className="mt-2 w-full py-3.5 rounded-full bg-primary text-white font-bold text-[16px] hover:bg-primary-container hover:shadow-xl hover:shadow-primary/20 transition-all disabled:opacity-60 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2"
              >
                {loading && (
                  <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin"></span>
                )}
                {loading ? 'Chargement...' : isLogin ? 'Se connecter' : 'Créer mon compte'}
              </button>
            </form>

            <p className="mt-7 text-center text-sm text-gray-500">
              {isLogin ? 'Pas encore de compte ? ' : 'Déjà inscrit ? '}
              <button type="button" onClick={switchMode} className="font-bold text-primary hover:underline">
                {isLogin ? "S'inscrire" : 'Se connecter'}
              </button>
            </p>
          </div>

          <div className="mt-6 text-center">
            <Link to="/" className="inline-flex items-center gap-1 text-sm font-semibold text-gray-500 hover:text-primary transition-colors">
              <span className="material-symbols-outlined text-[18px]">arrow_back</span>
              Retour à l'accueil
            </Link>
          </div>
        </div>
      </main>
    </div>
  )
}