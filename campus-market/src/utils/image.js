// Optimise l'affichage d'une image Cloudinary (taille + format + qualité automatiques)
export function optimize(url, width = 800) {
  if (!url || !url.includes('/upload/')) return url
  return url.replace('/upload/', `/upload/f_auto,q_auto,w_${width}/`)
}

// Réduit une photo avant l'envoi (max 1600 px, JPEG qualité 82 %)
export async function compressImage(file, maxSize = 1600, quality = 0.82) {
  try {
    if (!file.type.startsWith('image/')) return file
    const bitmap = await createImageBitmap(file)
    const ratio = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height))

    // Déjà petite : on garde l'original
    if (ratio === 1 && file.size < 400 * 1024) return file

    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bitmap.width * ratio)
    canvas.height = Math.round(bitmap.height * ratio)
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)

    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', quality))
    if (!blob || blob.size >= file.size) return file

    const name = file.name.replace(/\.[^.]+$/, '') + '.jpg'
    return new File([blob], name, { type: 'image/jpeg' })
  } catch {
    return file
  }
}