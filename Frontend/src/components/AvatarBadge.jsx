const SIZE_TEXT_CLASSES = {
  24: 'text-[10px]',
  28: 'text-xs',
  36: 'text-sm',
  48: 'text-base',
}

function getInitials(user) {
  const first = user?.first_name?.trim()?.[0]
  const last = user?.last_name?.trim()?.[0]
  if (first || last) return `${first || ''}${last || ''}`.toUpperCase()

  const fallback = user?.email || user?.phone_number
  return fallback ? fallback[0].toUpperCase() : 'U'
}

function AvatarBadge({ user, imageUrl, size = 28 }) {
  const textClass = SIZE_TEXT_CLASSES[size] || 'text-xs'

  return (
    <span
      className="flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-olx font-bold text-olx-accent"
      style={{ width: size, height: size }}
    >
      {imageUrl ? (
        <img src={imageUrl} alt="" className="h-full w-full object-cover" />
      ) : (
        <span className={textClass}>{getInitials(user)}</span>
      )}
    </span>
  )
}

export default AvatarBadge
