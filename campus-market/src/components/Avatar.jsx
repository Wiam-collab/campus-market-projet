import { useState, useEffect } from 'react'
import { optimize } from '../utils/image'

export default function Avatar({
  name = '',
  url,
  size = 'w-10 h-10',
  text = 'text-sm',
  width = 100,
  className = '',
}) {
  const [failed, setFailed] = useState(false)

  // Si l'URL change (nouvelle photo), on réessaie d'afficher l'image
  useEffect(() => {
    setFailed(false)
  }, [url])

  if (url && !failed) {
    return (
      <img
        src={optimize(url, width)}
        alt={name}
        onError={() => setFailed(true)}
        className={`${size} rounded-full object-cover shrink-0 bg-primary-tint ${className}`}
      />
    )
  }

  return (
    <div
      className={`${size} ${text} rounded-full bg-primary text-white flex items-center justify-center font-bold shrink-0 ${className}`}
    >
      {name?.charAt(0)?.toUpperCase() || '?'}
    </div>
  )
}