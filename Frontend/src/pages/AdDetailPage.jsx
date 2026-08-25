import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ImageOff, MapPin, MessageCircle, Phone, PhoneOff } from 'lucide-react'
import AdPhoto from '../components/AdPhoto'
import AvatarBadge from '../components/AvatarBadge'
import EmptyState from '../components/EmptyState'
import FavoriteButton from '../components/FavoriteButton'
import { formatPrice } from '../lib/format'
import { useAuth } from '../context/AuthContext'
import { fetchAdById } from '../api/adsApi'
import { startConversation } from '../api/chatApi'

function AdDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user, isAuthenticated } = useAuth()

  const [ad, setAd] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [hasError, setHasError] = useState(false)
  const [activeImage, setActiveImage] = useState(0)
  const [isStartingChat, setIsStartingChat] = useState(false)
  const [chatError, setChatError] = useState('')

  useEffect(() => {
    let isCancelled = false
    setIsLoading(true)
    setHasError(false)
    setActiveImage(0)

    fetchAdById(id)
      .then((data) => {
        if (!isCancelled) setAd(data)
      })
      .catch(() => {
        if (!isCancelled) setHasError(true)
      })
      .finally(() => {
        if (!isCancelled) setIsLoading(false)
      })

    return () => {
      isCancelled = true
    }
  }, [id])

  async function handleChatWithSeller() {
    setChatError('')
    setIsStartingChat(true)
    try {
      const conversation = await startConversation(ad.id)
      navigate(`/chats?conversation=${conversation.id}`)
    } catch (error) {
      setChatError(error.payload?.ad_id || error.message || 'Could not start the chat.')
    } finally {
      setIsStartingChat(false)
    }
  }

  if (isLoading) {
    return <p className="text-sm text-gray-400">Loading ad…</p>
  }

  if (hasError || !ad) {
    return (
      <EmptyState
        icon={ImageOff}
        title="Ad not found"
        subtitle="This ad may have been removed or is no longer available."
        actionLabel="Back to Home"
        actionTo="/"
      />
    )
  }

  const images = ad.images && ad.images.length > 0 ? ad.images : []
  const isOwner = isAuthenticated && user?.id === ad.owner_id

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_340px]">
      <div>
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
          <div className="flex aspect-[4/3] items-center justify-center bg-gray-100">
            <AdPhoto key={images[activeImage]} src={images[activeImage]} alt={ad.title} iconSize={40} lazy={false} />
          </div>
          {images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto p-3">
              {images.map((url, index) => (
                <button
                  key={url}
                  type="button"
                  onClick={() => setActiveImage(index)}
                  className={`h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 ${
                    index === activeImage ? 'border-olx' : 'border-transparent'
                  }`}
                >
                  <AdPhoto src={url} iconSize={16} />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="mt-6 rounded-xl border border-gray-200 bg-white p-4">
          <h2 className="mb-2 text-sm font-bold text-gray-900">Description</h2>
          <p className="whitespace-pre-wrap text-sm text-gray-700">
            {ad.description || 'No description provided.'}
          </p>
        </div>
      </div>

      <aside className="h-fit space-y-4">
        <div className="relative rounded-xl border border-gray-200 bg-white p-4">
          {!isOwner && isAuthenticated && (
            <div className="absolute right-4 top-4">
              <FavoriteButton adId={ad.id} isFavorite={ad.is_favorite} size={18} />
            </div>
          )}
          <p className="text-2xl font-bold text-olx-dark">{formatPrice(ad.price)}</p>
          <h1 className="mt-1 text-lg font-semibold text-gray-900">{ad.title}</h1>
          {ad.location_name && (
            <p className="mt-1 flex items-center gap-1 text-sm text-gray-500">
              <MapPin size={14} /> {ad.location_name}
            </p>
          )}
          <div className="mt-3 flex flex-wrap gap-2 text-xs">
            {ad.brand && (
              <span className="rounded-full bg-gray-100 px-2.5 py-1 font-medium text-gray-600">{ad.brand}</span>
            )}
            <span className="rounded-full bg-gray-100 px-2.5 py-1 font-medium capitalize text-gray-600">
              {ad.condition}
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <h2 className="mb-3 text-sm font-bold text-gray-900">Seller</h2>
          <div className="flex items-center gap-3">
            <AvatarBadge user={{ first_name: ad.owner_name?.split(' ')[0], last_name: ad.owner_name?.split(' ')[1] }} size={40} />
            <p className="text-sm font-semibold text-gray-800">{ad.owner_name}</p>
          </div>

          {isOwner ? (
            <p className="mt-4 rounded-md bg-gray-50 px-3 py-2 text-xs text-gray-500">This is your ad.</p>
          ) : (
            <div className="mt-4 space-y-2">
              {isAuthenticated ? (
                <button
                  type="button"
                  onClick={handleChatWithSeller}
                  disabled={isStartingChat}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#002f34] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-olx-hover disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <MessageCircle size={16} />
                  {isStartingChat ? 'Starting chat…' : 'Chat with Seller'}
                </button>
              ) : (
                <p className="rounded-md bg-gray-50 px-3 py-2 text-xs text-gray-500">
                  Please log in from the menu above to chat with the seller.
                </p>
              )}
              {chatError && <p className="text-xs text-red-500">{chatError}</p>}

              {ad.show_phone && ad.phone_number && (
                <a
                  href={`tel:${ad.phone_number}`}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-olx px-4 py-2.5 text-sm font-semibold text-olx transition-colors hover:bg-olx hover:text-white"
                >
                  <Phone size={16} />
                  {ad.phone_number}
                </a>
              )}
              {!ad.show_phone && (
                <p className="flex items-center gap-2 rounded-md bg-gray-50 px-3 py-2 text-xs text-gray-500">
                  <PhoneOff size={14} className="shrink-0" />
                  Seller preferred to hide their phone number - use Chat to contact them.
                </p>
              )}
            </div>
          )}
        </div>

        <Link to="/" className="block text-center text-sm font-semibold text-blue-600 hover:underline">
          Back to Home
        </Link>
      </aside>
    </div>
  )
}

export default AdDetailPage
