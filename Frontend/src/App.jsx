import Navbar from './components/Navbar'
import CategoryBar from './components/CategoryBar'

function App() {
  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar />
      <CategoryBar />

      <main className="mx-auto max-w-7xl px-4 py-8">
        {/* Feed / listings go here as the app grows */}
      </main>
    </div>
  )
}

export default App
