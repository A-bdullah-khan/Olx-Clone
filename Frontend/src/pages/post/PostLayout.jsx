import { Link, Outlet, useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'

function PostLayout() {
  const navigate = useNavigate()

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center gap-4 px-4 py-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label="Back"
            className="flex h-9 w-9 items-center justify-center rounded-full text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-800"
          >
            <ArrowLeft size={20} />
          </button>

          <Link to="/" className="flex shrink-0 items-center gap-1">
            <span className="rounded-md bg-olx px-2 py-1 text-xl font-extrabold italic text-olx-accent">
              OLX
            </span>
          </Link>

          <h1 className="ml-2 text-base font-semibold text-gray-800">Post Your Ad</h1>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  )
}

export default PostLayout
