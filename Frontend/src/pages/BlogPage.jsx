import { useState } from 'react'
import { Building2, Car, Smartphone, Tv } from 'lucide-react'

const CATEGORIES = [
  { label: 'Autos', icon: Car },
  { label: 'Mobiles', icon: Smartphone },
  { label: 'Electronics', icon: Tv },
  { label: 'Real Estate', icon: Building2 },
]

const POSTS = [
  {
    title: 'Top 10 Cars Under PKR 20 Lakh in 2026',
    excerpt: 'Looking for a reliable car on a budget? Here are the best options available on OLX right now.',
    category: 'Autos',
    date: 'Aug 10, 2026',
  },
  {
    title: 'How to Spot a Genuine Smartphone Listing',
    excerpt: 'A quick checklist to avoid scams when buying a used phone online.',
    category: 'Mobiles',
    date: 'Aug 6, 2026',
  },
  {
    title: 'Buying Your First Home: A Beginner’s Guide',
    excerpt: 'Everything first-time buyers need to know before browsing real estate listings.',
    category: 'Real Estate',
    date: 'Jul 29, 2026',
  },
  {
    title: 'Best Budget Laptops for Students',
    excerpt: 'Affordable, second-hand laptops that still get the job done for school and work.',
    category: 'Electronics',
    date: 'Jul 22, 2026',
  },
  {
    title: 'Selling Your Car Fast: 5 Photography Tips',
    excerpt: 'Better photos mean faster sales. Here’s how to make your listing stand out.',
    category: 'Autos',
    date: 'Jul 15, 2026',
  },
  {
    title: 'Renting an Apartment in a New City',
    excerpt: 'What to check before you sign a lease, from utilities to neighborhood safety.',
    category: 'Real Estate',
    date: 'Jul 8, 2026',
  },
]

function BlogPage() {
  const [activeCategory, setActiveCategory] = useState('Autos')

  return (
    <div>
      <div className="-mx-4 -mt-8 mb-8 bg-olx-dark px-4 py-10 text-center text-white">
        <h1 className="text-2xl font-extrabold sm:text-3xl">OLX Content Hub</h1>
        <p className="mt-2 text-sm text-olx-accent sm:text-base">Pakistan&apos;s No. 1 Marketplace</p>
      </div>

      <nav className="mb-8 flex flex-wrap justify-center gap-3">
        {CATEGORIES.map(({ label, icon: Icon }) => (
          <button
            key={label}
            type="button"
            onClick={() => setActiveCategory(label)}
            className={`flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
              activeCategory === label
                ? 'border-olx bg-olx text-white'
                : 'border-gray-300 bg-white text-gray-600 hover:border-olx hover:text-olx'
            }`}
          >
            <Icon size={16} />
            {label}
          </button>
        ))}
      </nav>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {POSTS.map((post) => (
          <article
            key={post.title}
            className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition-shadow hover:shadow-md"
          >
            <div className="flex h-40 items-center justify-center bg-gradient-to-br from-olx to-olx-hover text-olx-accent">
              <span className="text-sm font-semibold uppercase tracking-wide">{post.category}</span>
            </div>
            <div className="p-4">
              <p className="text-xs font-medium text-gray-400">{post.date}</p>
              <h3 className="mt-1 text-base font-bold text-gray-900">{post.title}</h3>
              <p className="mt-2 text-sm text-gray-600">{post.excerpt}</p>
              <span className="mt-3 inline-block text-sm font-semibold text-olx hover:underline">
                Read More →
              </span>
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}

export default BlogPage
