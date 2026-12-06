import { BrowserRouter, Routes, Route } from 'react-router-dom'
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

        {/* On a enlevé la sécurité AdminRoute temporairement */}
        <Route path="/admin" element={<Admin />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App