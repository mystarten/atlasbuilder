import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useEffect, useRef, useState } from 'react'
import { FileText, User, LogOut } from 'lucide-react'
import { useAuth } from './hooks/useAuth'

// Import des pages
import Home from './pages/Home'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import AuthCallback from './pages/AuthCallback'
import NewTemplate from './pages/NewTemplate'

// Fond de particules léger (sans dépendances externes)
const ParticleBackground = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const animationRef = useRef<number | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let width = (canvas.width = window.innerWidth)
    let height = (canvas.height = window.innerHeight)

    const handleResize = () => {
      width = canvas.width = window.innerWidth
      height = canvas.height = window.innerHeight
    }
    window.addEventListener('resize', handleResize)

    const particleCount = Math.min(160, Math.floor((width * height) / 18000))
    const particles: { x: number; y: number; vx: number; vy: number; r: number }[] = []
    for (let i = 0; i < particleCount; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.2,
        vy: (Math.random() - 0.5) * 0.2,
        r: Math.random() * 1.6 + 0.4,
      })
    }

    const draw = () => {
      ctx.clearRect(0, 0, width, height)
      ctx.fillStyle = 'rgba(255,255,255,0.6)'
      particles.forEach((p) => {
        p.x += p.vx
        p.y += p.vy
        if (p.x < 0) p.x = width
        if (p.x > width) p.x = 0
        if (p.y < 0) p.y = height
        if (p.y > height) p.y = 0
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
        ctx.fill()
      })
      animationRef.current = requestAnimationFrame(draw)
    }

    draw()
    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current)
      window.removeEventListener('resize', handleResize)
    }
  }, [])

  return <canvas className="particles-canvas" ref={canvasRef} />
}

// Composant Header avec authentification (style moderne)
const Header = () => {
  const { user, signOut } = useAuth()
  const [showDropdown, setShowDropdown] = useState(false)

  console.log('Header - User:', user?.email || 'Non connecté')

  const handleSignOut = async () => {
    try {
      console.log('Tentative de déconnexion...')
      await signOut()
      setShowDropdown(false)
      console.log('Déconnexion réussie')
    } catch (error) {
      console.error('Erreur lors de la déconnexion:', error)
    }
  }

  return (
    <header className="fixed top-0 inset-x-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="h-16 mt-4 mb-4 glass rounded-2xl flex justify-between items-center px-4 sm:px-6">
          {/* Logo */}
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-xl flex items-center justify-center bg-gradient-to-br from-blue-500 to-purple-500">
              <FileText className="h-4 w-4 text-white" />
            </div>
            <span className="text-sm sm:text-base font-semibold text-white">Atlas Builder</span>
          </div>

          {/* Menu utilisateur */}
          <div className="relative">
            {user ? (
              <div className="flex items-center space-x-4">
                {/* Avatar utilisateur */}
                <div className="relative">
                  <button
                    onClick={() => setShowDropdown(!showDropdown)}
                    className="flex items-center space-x-2 text-gray-200 hover:text-white transition-colors"
                  >
                    <div className="w-8 h-8 bg-white/10 border border-white/10 rounded-full flex items-center justify-center">
                      <User className="h-4 w-4 text-white" />
                    </div>
                    <span className="hidden sm:block text-sm font-medium">
                      {user.email}
                    </span>
                  </button>

                  {/* Menu dropdown */}
                  {showDropdown && (
                    <div className="absolute right-0 mt-2 w-56 glass rounded-xl shadow-lg py-2 z-50">
                      <button
                        onClick={() => {
                          setShowDropdown(false)
                          window.location.href = '/dashboard'
                        }}
                        className="w-full text-left px-4 py-2 text-sm text-gray-100 hover:bg-white/10 transition-colors"
                      >
                        Dashboard
                      </button>
                      <button
                        onClick={handleSignOut}
                        className="w-full text-left px-4 py-2 text-sm text-gray-100 hover:bg-white/10 transition-colors flex items-center"
                      >
                        <LogOut className="h-4 w-4 mr-2" />
                        Déconnexion
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <button
                onClick={() => window.location.href = '/login'}
                className="btn-gradient text-white px-4 py-2 rounded-lg font-medium transition-transform duration-200 hover:scale-[1.02]"
              >
                Connexion
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}

// Composant pour protéger les routes
const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, loading } = useAuth()

  console.log('🛡️ ProtectedRoute - Loading:', loading, '| User:', user?.email || 'Aucun')

  if (loading) {
    console.log('⏳ ProtectedRoute: Chargement en cours...')
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Chargement...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    console.log('❌ ProtectedRoute: Pas d\'utilisateur, redirection vers /login')
    return <Navigate to="/login" replace />
  }

  console.log('✅ ProtectedRoute: Utilisateur authentifié, accès autorisé')
  return <>{children}</>
}

// Composant principal App
function App() {
  console.log('🚀 App chargé')
  
  return (
    <BrowserRouter>
      <div className="min-h-screen flex flex-col relative">
        {/* Particules de fond */}
        <ParticleBackground />

        {/* Header global */}
        <Header />
        
        {/* Contenu principal avec routing */}
        <main className="flex-1 pt-24">
          <Routes>
            {/* Page d'accueil */}
            <Route path="/" element={<Home />} />
            
            {/* Page de connexion */}
            <Route path="/login" element={<Login />} />
            
            {/* Callback d'authentification */}
            <Route path="/auth/callback" element={<AuthCallback />} />
            
            {/* Dashboard protégé */}
            <Route 
              path="/dashboard" 
              element={
                <ProtectedRoute>
                  <Dashboard />
                </ProtectedRoute>
              } 
            />

            {/* Nouveau Template protégé */}
            <Route 
              path="/new-template" 
              element={
                <ProtectedRoute>
                  <NewTemplate />
                </ProtectedRoute>
              } 
            />
            
            {/* Redirection par défaut */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  )
}

export default App
