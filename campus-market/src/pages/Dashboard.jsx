import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar'
import { useAuth } from '../context/AuthContext'
import api from '../services/api'

export default function Dashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  
  const [activeTab, setActiveTab] = useState('annonces')
  const [mesAnnonces, setMesAnnonces] = useState([])
  const [demandes, setDemandes] = useState([])
  const [ventes, setVentes] = useState([])
  const [loading, setLoading] = useState(true)

  // Chargement de toutes les données
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [resAnnonces, resDemandes, resVentes] = await Promise.all([
          api.get(`/products/user/${user.id}`),
          api.get(`/orders/seller/${user.id}`),
          api.get(`/orders/history/${user.id}`)
        ])
        setMesAnnonces(resAnnonces.data)
        setDemandes(resDemandes.data)
        setVentes(resVentes.data)
      } catch (error) {
        console.error("Erreur de chargement", error)
      } finally {
        setLoading(false)
      }
    }
    if (user) fetchData()
  }, [user])

  const handleDelete = async (id) => {
    if(window.confirm("Voulez-vous vraiment supprimer cette annonce ?")) {
      try {
        await api.delete(`/products/${id}`);
        setMesAnnonces(mesAnnonces.filter(a => a.id !== id));
      } catch (error) {
        alert("Erreur lors de la suppression.");
      }
    }
  }

  const handleUpdateOrderStatus = async (orderId, newStatus) => {
    try {
      await api.put(`/orders/${orderId}`, { status: newStatus });
      setDemandes(demandes.map(d => d.id === orderId ? { ...d, status: newStatus } : d));
    } catch (error) {
      alert("Erreur lors de la mise à jour.");
    }
  }

  // Calcul des statistiques
  const demandesEnAttente = demandes.filter(d => d.status === 'en_attente').length
  const ventesTerminees = ventes.filter(v => v.status === 'terminee')
  const totalEncaisse = ventesTerminees.reduce((acc, curr) => acc + parseFloat(curr.price), 0)

  if (loading) return <div className="min-h-screen flex items-center justify-center font-sans">Chargement de vos données...</div>

  return (
    <div className="min-h-screen bg-[#F8FAF8] font-sans text-gray-900 pb-20">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 lg:px-8 py-10 flex flex-col gap-8">
        
        {/* EN-TÊTE DU PROFIL */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="font-headline text-[36px] text-gray-900">Bonjour, {user.name.split(' ')[0]} 👋</h1>
            <p className="text-gray-500 mt-1 font-medium">Voici un résumé de votre activité sur Campus Market.</p>
          </div>
          <Link to="/publier" className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-primary text-white font-bold hover:bg-primary-container hover:shadow-lg transition-all">
            <span className="material-symbols-outlined text-[20px]">add_circle</span>
            Nouvelle annonce
          </Link>
        </div>

        {/* CARTES DE STATISTIQUES */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center">
              <span className="material-symbols-outlined">sell</span>
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-500">Annonces actives</p>
              <p className="text-2xl font-bold text-gray-900">{mesAnnonces.length}</p>
            </div>
          </div>
          
          <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-orange-50 text-orange-600 flex items-center justify-center">
              <span className="material-symbols-outlined">pending_actions</span>
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-500">Demandes en attente</p>
              <p className="text-2xl font-bold text-gray-900">{demandesEnAttente}</p>
            </div>
          </div>

          <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-green-50 text-green-600 flex items-center justify-center">
              <span className="material-symbols-outlined">check_circle</span>
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-500">Ventes clôturées</p>
              <p className="text-2xl font-bold text-gray-900">{ventesTerminees.length}</p>
            </div>
          </div>

          <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-purple-50 text-purple-600 flex items-center justify-center">
              <span className="material-symbols-outlined">account_balance_wallet</span>
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-500">Total encaissé</p>
              <p className="text-2xl font-bold text-gray-900">{totalEncaisse.toLocaleString('fr-FR')} DH</p>
            </div>
          </div>
        </div>

        {/* NAVIGATION PAR ONGLETS */}
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="flex border-b border-gray-100 px-4 sm:px-6">
            <button 
              onClick={() => setActiveTab('annonces')}
              className={`py-4 px-2 font-semibold text-[15px] border-b-2 transition-colors ${activeTab === 'annonces' ? 'border-primary text-primary' : 'border-transparent text-gray-500 hover:text-gray-900'}`}
            >
              Mes annonces ({mesAnnonces.length})
            </button>
            <button 
              onClick={() => setActiveTab('demandes')}
              className={`py-4 px-4 font-semibold text-[15px] border-b-2 transition-colors ${activeTab === 'demandes' ? 'border-primary text-primary' : 'border-transparent text-gray-500 hover:text-gray-900'}`}
            >
              Demandes reçues
            </button>
            <button 
              onClick={() => setActiveTab('ventes')}
              className={`py-4 px-4 font-semibold text-[15px] border-b-2 transition-colors ${activeTab === 'ventes' ? 'border-primary text-primary' : 'border-transparent text-gray-500 hover:text-gray-900'}`}
            >
              Historique des ventes
            </button>
          </div>

          <div className="p-4 sm:p-6">
            
            {/* CONTENU : MES ANNONCES */}
            {activeTab === 'annonces' && (
              <div className="flex flex-col gap-4">
                {mesAnnonces.length === 0 ? (
                  <p className="text-gray-500 text-center py-10">Vous n'avez publié aucune annonce pour le moment.</p>
                ) : (
                  mesAnnonces.map(annonce => (
                    <div key={annonce.id} className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-2xl border border-gray-100 hover:border-gray-200 transition-colors bg-gray-50/50">
                      <div className="flex items-center gap-4 w-full">
                        <div className="w-16 h-16 rounded-xl bg-white border border-gray-100 overflow-hidden shrink-0">
                          {annonce.image_url ? (
                            <img src={annonce.image_url} alt={annonce.title} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center"><span className="material-symbols-outlined text-gray-300">image</span></div>
                          )}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${annonce.status === 'disponible' ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}`}>
                              {annonce.status}
                            </span>
                            <span className="text-xs text-gray-400">{annonce.category}</span>
                          </div>
                          <h3 className="font-bold text-gray-900">{annonce.title}</h3>
                          <p className="font-semibold text-primary">{parseFloat(annonce.price).toLocaleString('fr-FR')} DH</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                        <button onClick={() => navigate(`/modifier-annonce/${annonce.id}`)} className="px-4 py-2 rounded-lg bg-white border border-gray-200 text-sm font-semibold hover:bg-gray-50 transition-colors">Modifier</button>
                        <button onClick={() => handleDelete(annonce.id)} className="px-4 py-2 rounded-lg text-red-600 bg-red-50 text-sm font-semibold hover:bg-red-100 transition-colors">Supprimer</button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* CONTENU : DEMANDES REÇUES */}
            {activeTab === 'demandes' && (
              <div className="flex flex-col gap-4">
                {demandes.length === 0 ? (
                  <p className="text-gray-500 text-center py-10">Aucune demande d'achat reçue.</p>
                ) : (
                  demandes.map(demande => (
                    <div key={demande.id} className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-2xl border border-gray-100 bg-gray-50/50">
                      <div>
                        <h3 className="font-bold text-gray-900">{demande.title}</h3>
                        <p className="text-sm text-gray-500">Acheteur : <span className="font-semibold text-gray-800">{demande.buyer_name}</span></p>
                        <p className="font-semibold text-primary mt-1">{parseFloat(demande.price).toLocaleString('fr-FR')} DH</p>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <span className={`px-3 py-1 rounded-full text-[11px] font-bold ${
                          demande.status === 'en_attente' ? 'bg-orange-100 text-orange-700' :
                          demande.status === 'acceptee' ? 'bg-green-100 text-green-700' : 'bg-gray-200 text-gray-700'
                        }`}>{demande.status.toUpperCase()}</span>
                        
                        {demande.status === 'en_attente' && (
                          <div className="flex gap-2">
                            <button onClick={() => handleUpdateOrderStatus(demande.id, 'acceptee')} className="px-3 py-1.5 rounded-lg bg-green-600 text-white text-xs font-bold hover:bg-green-700">Accepter</button>
                            <button onClick={() => handleUpdateOrderStatus(demande.id, 'annulee')} className="px-3 py-1.5 rounded-lg bg-red-100 text-red-700 text-xs font-bold hover:bg-red-200">Refuser</button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* CONTENU : HISTORIQUE VENTES */}
            {activeTab === 'ventes' && (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-gray-100 text-sm text-gray-500">
                      <th className="pb-3 font-semibold">Article</th>
                      <th className="pb-3 font-semibold">Acheteur</th>
                      <th className="pb-3 font-semibold">Prix</th>
                      <th className="pb-3 font-semibold">Statut</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50 text-sm">
                    {ventes.length === 0 ? (
                      <tr><td colSpan="4" className="text-center py-10 text-gray-500">Aucune vente enregistrée.</td></tr>
                    ) : (
                      ventes.map(vente => (
                        <tr key={vente.id}>
                          <td className="py-4 font-semibold text-gray-900">{vente.title}</td>
                          <td className="py-4 text-gray-600">{vente.buyer_name}</td>
                          <td className="py-4 font-semibold text-primary">{parseFloat(vente.price).toLocaleString('fr-FR')} DH</td>
                          <td className="py-4">
                            <span className="px-2 py-1 rounded-md bg-green-50 text-green-700 text-xs font-bold">
                              {vente.status === 'acceptee' ? 'Acceptée' : 'Terminée'}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}

          </div>
        </div>
      </main>
    </div>
  )
}