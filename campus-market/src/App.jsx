import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Home from './pages/Home'
import Login from './pages/Login'
import PublierAnnonce from './pages/PublierAnnonce'
import Dashboard from './pages/Dashboard'
import Messagerie from './pages/Messagerie'
import Admin from './pages/Admin'
import DetailProduit from './pages/DetailProduit'
import Favoris from './pages/Favoris'
import MesCommandes from './pages/MesCommandes'
import Profil from './pages/Profil'
import ProfilVendeur from './pages/ProfilVendeur'
import ModifierAnnonce from './pages/ModifierAnnonce'
import ProtectedRoute from './components/ProtectedRoute'
import { useAuth } from './context/AuthContext'

// Sécurité : Seul un admin peut accéder à cette route
function AdminRoute({ children }) {
  const { user } = useAuth()
  
  if (!user || user.role !== 'admin') {
    return <Navigate to="/" replace />
  }
  return children
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/produit/:id" element={<DetailProduit />} />
        <Route path="/vendeur/:id" element={<ProfilVendeur />} />

        <Route path="/publier" element={<ProtectedRoute><PublierAnnonce /></ProtectedRoute>} />
        <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/messagerie" element={<ProtectedRoute><Messagerie /></ProtectedRoute>} />
        <Route path="/favoris" element={<ProtectedRoute><Favoris /></ProtectedRoute>} />
        <Route path="/commandes" element={<ProtectedRoute><MesCommandes /></ProtectedRoute>} />
        <Route path="/profil" element={<ProtectedRoute><Profil /></ProtectedRoute>} />
        <Route path="/modifier-annonce/:id" element={<ProtectedRoute><ModifierAnnonce /></ProtectedRoute>} />

        {/* La route Admin est maintenant protégée */}
        <Route path="/admin" element={<AdminRoute><Admin /></AdminRoute>} />
      </Routes>
    </BrowserRouter>
  )
}

export default App