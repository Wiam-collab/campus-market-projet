import axios from 'axios'

const api = axios.create({
  // On met l'URL de production directement ici pour être sûr que ça marche
  baseURL: 'https://campus-market-projet-w917.vercel.app/api',
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

export default api