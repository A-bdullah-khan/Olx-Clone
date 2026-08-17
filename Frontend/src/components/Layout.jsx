import { Outlet } from 'react-router-dom'
import Navbar from './Navbar'
import CategoryBar from './CategoryBar'

function Layout() {
  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar />
      <CategoryBar />

      <main className="mx-auto max-w-7xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  )
}

export default Layout
