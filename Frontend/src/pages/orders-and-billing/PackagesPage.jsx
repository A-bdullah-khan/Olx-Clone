import { Gift } from 'lucide-react'
import EmptyState from '../../components/EmptyState'

function PackagesPage() {
  return (
    <EmptyState
      icon={Gift}
      title="No packages purchased yet"
      subtitle="Discounted packages you buy will show up here"
    />
  )
}

export default PackagesPage
