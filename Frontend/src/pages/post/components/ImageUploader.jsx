import { useRef } from 'react'
import { ImagePlus, X } from 'lucide-react'
import { MAX_IMAGES } from './useImageAttachments'

// The "Add Photos" tile takes the first slot, so a full grid shows MAX_IMAGES previews.
const TOTAL_SLOTS = MAX_IMAGES + 1

/**
 * Photo grid: an "Add Photos" tile, previews (the first is marked as cover), and
 * placeholder tiles for the remaining slots.
 *
 * @param {object} props
 * @param {{file: File, previewUrl: string}[]} props.images
 * @param {(files: File[]) => void} props.onAdd
 * @param {(index: number) => void} props.onRemove
 * @param {string} [props.error] - limit notice or server-side image error
 */
function ImageUploader({ images, onAdd, onRemove, error = '' }) {
  const inputRef = useRef(null)
  const emptySlots = Math.max(0, TOTAL_SLOTS - 1 - images.length)

  function handleFiles(event) {
    onAdd(Array.from(event.target.files || []))
    // Reset so selecting the same file again still fires onChange.
    event.target.value = ''
  }

  return (
    <div>
      <input ref={inputRef} type="file" accept="image/*" multiple hidden onChange={handleFiles} />
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={images.length >= MAX_IMAGES}
          className="flex aspect-square flex-col items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-gray-300 text-gray-400 transition-colors hover:border-olx hover:text-olx disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-600 text-white">
            <ImagePlus size={18} />
          </span>
          <span className="text-xs font-medium">Add Photos</span>
        </button>

        {images.map((img, index) => (
          <div key={img.previewUrl} className="relative aspect-square overflow-hidden rounded-lg border border-gray-200">
            <img src={img.previewUrl} alt="" className="h-full w-full object-cover" />
            {index === 0 && (
              <span className="absolute bottom-1 left-1 rounded bg-black/60 px-1.5 py-0.5 text-[10px] font-medium text-white">
                Cover
              </span>
            )}
            <button
              type="button"
              aria-label="Remove photo"
              onClick={() => onRemove(index)}
              className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-white transition-colors hover:bg-black/80"
            >
              <X size={14} />
            </button>
          </div>
        ))}

        {Array.from({ length: emptySlots }).map((_, index) => (
          <div
            // eslint-disable-next-line react/no-array-index-key
            key={`empty-${index}`}
            className="aspect-square rounded-lg border border-dashed border-gray-200 bg-gray-50"
          />
        ))}
      </div>
      {error && <p className="mt-2 text-xs text-red-500">{error}</p>}
      <p className="mt-2 text-xs text-gray-400">
        Add up to {MAX_IMAGES} photos. The first photo is your cover.
      </p>
    </div>
  )
}

export default ImageUploader
