import axios from 'axios';

// On crée une instance d'Axios avec l'adresse de notre backend
const api = axios.create({
  baseURL: 'https://campus-market-projet.vercel.app/api', // L'adresse de ton serveur Node.js
});

// On ajoute automatiquement le Token JWT à chaque requête (s'il existe)
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;