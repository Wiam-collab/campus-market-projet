import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'

export default function Admin() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  
  const [activeTab, setActiveTab] = useState('utilisateurs')
  const [utilisateurs, setUtilisateurs] = useState([])
  const [annonces, setAnnonces] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const fetchData = async () => {
      try {
        // On récupère le token stocké
        const token = localStorage.getItem('token');
        
        if (!token) {
          setError("Vous n'êtes pas connecté. Veuillez vous reconnecter.");
          setLoading(false);
          return;
        }

        // On configure les en-têtes avec le token
        const config = {
          headers: {
            Authorization: `Bearer ${token}`
          }
        };

        const resProducts = await api.get('/products');
        setAnnonces(resProducts.data);

        // On utilise la même config pour récupérer les utilisateurs
        const resUsers = await api.get('/admin/users', config);
        setUtilisateurs(resUsers.data);

      } catch (error) {
        console.error("Erreur détaillée:", error.response);
        setError(error.response?.data?.message || "Erreur de connexion au serveur.");
      } finally {
        setLoading(false);
      }
    }
    fetchData()
  }, [])

  return (
    <div className="min-h-screen bg-[#F8FAF8] font-body text-on-surface flex flex-col">
      
      <header className="sticky top-0 z-30 bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded bg-primary text-white inline-flex items-center justify-center">
              <span className="material-symbols-outlined text-[20px]">admin_panel_settings</span>
            </span>
            <span className="font-headline text-[20px] text-primary">Campus Market</span>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-orange-100 text-orange-700 hidden sm:inline">Administration</span>
          </div>
          <button onClick={() => { logout(); navigate('/'); }} className="text-sm font-semibold text-gray-500 hover:text-red-500 flex items-center gap-1">
            <span className="material-symbols-outlined text-[18px]">logout</span> Quitter l'admin
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 lg:px-8 py-8 flex flex-col gap-6">
        
        <div>
          <h1 className="font-headline text-[32px] text-gray-900">Espace Administrateur</h1>
          <p className="text-gray-500 mt-1">Gérez la plateforme.</p>
        </div>

        {error && <div className="p-4 bg-red-50 text-red-700 rounded-lg">{error}</div>}

        <nav className="flex items-center gap-6 border-b border-gray-200">
          <button
            onClick={() => setActiveTab('utilisateurs')}
            className={`pb-3 font-semibold text-[15px] ${activeTab === 'utilisateurs' ? 'border-b-2 border-primary text-primary' : 'text-gray-500'}`}
          >
            Utilisateurs
          </button>
          <button
            onClick={() => setActiveTab('annonces')}
            className={`pb-3 font-semibold text-[15px] ${activeTab === 'annonces' ? 'border-b-2 border-primary text-primary' : 'text-gray-500'}`}
          >
            Annonces
          </button>
        </nav>

        {loading ? (
          <div className="text-center py-10">Chargement des données...</div>
        ) : (
          <>
            {activeTab === 'utilisateurs' && (
              <div className="bg-white border border-gray-200 rounded-lg overflow-x-auto">
                 <table className="w-full text-left border-collapse">
                   <thead className="bg-gray-50 text-sm">
                     <tr>
                       <th className="p-4 font-semibold border-b">Étudiant</th>
                       <th className="p-4 font-semibold border-b">E-mail</th>
                       <th className="p-4 font-semibold border-b">Rôle</th>
                     </tr>
                   </thead>
                   <tbody className="divide-y divide-gray-100 text-sm">
                     {utilisateurs.length === 0 ? (
                       <tr><td colSpan="3" className="p-4 text-center">Aucun utilisateur affiché.</td></tr>
                     ) : (
                       utilisateurs.map(u => (
                         <tr key={u.id}>
                           <td className="p-4 font-semibold">{u.name}</td>
                           <td className="p-4 text-gray-600">{u.email}</td>
                           <td className="p-4">
                             <span className={`px-2 py-1 rounded-full text-[11px] font-bold ${u.role === 'admin' ? 'bg-orange-100 text-orange-700' : 'bg-gray-100 text-gray-600'}`}>
                               {u.role.toUpperCase()}
                             </span>
                           </td>
                         </tr>
                       ))
                     )}
                   </tbody>
                 </table>
              </div>
            )}

            {activeTab === 'annonces' && (
              <div className="bg-white border border-gray-200 rounded-lg overflow-x-auto">
                 <table className="w-full text-left border-collapse">
                   <thead className="bg-gray-50 text-sm">
                     <tr>
                       <th className="p-4 font-semibold border-b">Titre</th>
                       <th className="p-4 font-semibold border-b">Prix</th>
                     </tr>
                   </thead>
                   <tbody className="divide-y divide-gray-100 text-sm">
                     {annonces.length === 0 ? (
                       <tr><td colSpan="2" className="p-4 text-center">Aucune annonce trouvée.</td></tr>
                     ) : (
                       annonces.map(annonce => (
                         <tr key={annonce.id}>
                           <td className="p-4 font-semibold">{annonce.title}</td>
                           <td className="p-4 text-primary font-semibold">{parseFloat(annonce.price).toLocaleString('fr-FR')} DH</td>
                         </tr>
                       ))
                     )}
                   </tbody>
                 </table>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  )
}