import { useEffect, useRef, useState } from 'react'

export const MAX_IMAGES = 11

/**
 * Selected ad photos as `{ file, previewUrl }` entries, capped at MAX_IMAGES. Order is
 * preserved, so index 0 is always the cover. Preview object URLs are revoked on removal
 * and on unmount.
 */
export function useImageAttachments() {
  const [images, setImages] = useState([])
  const [limitNotice, setLimitNotice] = useState('')

  // The unmount cleanup needs the latest list, not the one captured on first render.
  const imagesRef = useRef(images)
  imagesRef.current = images

  useEffect(() => () => imagesRef.current.forEach((img) => URL.revokeObjectURL(img.previewUrl)), [])

  function addImages(files) {
    const room = MAX_IMAGES - images.length
    const accepted = files.slice(0, room).map((file) => ({ file, previewUrl: URL.createObjectURL(file) }))
    const skipped = files.length - accepted.length

    setLimitNotice(
      skipped > 0 ? `You can add up to ${MAX_IMAGES} photos - ${skipped} were not added.` : '',
    )
    setImages((prev) => [...prev, ...accepted])
  }

  function removeImage(index) {
    setLimitNotice('')
    setImages((prev) => {
      const target = prev[index]
      if (target) URL.revokeObjectURL(target.previewUrl)
      return prev.filter((_, i) => i !== index)
    })
  }

  return { images, addImages, removeImage, limitNotice }
}
