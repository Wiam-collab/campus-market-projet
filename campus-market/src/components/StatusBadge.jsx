const styles = {
  en_attente: { label: 'En attente', classes: 'bg-amber-50 text-amber-700 ring-amber-200' },
  acceptee: { label: 'Acceptée', classes: 'bg-sky-50 text-sky-700 ring-sky-200' },
  livree: { label: 'Produit remis', classes: 'bg-indigo-50 text-indigo-700 ring-indigo-200' },
  terminee: { label: 'Terminée', classes: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  annulee: { label: 'Annulée', classes: 'bg-red-50 text-red-700 ring-red-200' },
  disponible: { label: 'Disponible', classes: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  reserve: { label: 'Réservé', classes: 'bg-amber-50 text-amber-700 ring-amber-200' },
  vendu: { label: 'Vendu', classes: 'bg-gray-100 text-gray-600 ring-gray-200' },
}

export default function StatusBadge({ status }) {
  const s = styles[status] || { label: status, classes: 'bg-gray-100 text-gray-600 ring-gray-200' }
  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold ring-1 ${s.classes}`}>
      {s.label}
    </span>
  )
}