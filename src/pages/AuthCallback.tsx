import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

const AuthCallback = () => {
  const navigate = useNavigate()

  useEffect(() => {
    console.log('🟢 AuthCallback: Redirection automatique vers dashboard dans 2 secondes...')
    
    // Laisser Supabase gérer le callback automatiquement
    // Puis rediriger vers le dashboard
    const timer = setTimeout(() => {
      console.log('➡️ Redirection vers /dashboard')
      navigate('/dashboard', { replace: true })
    }, 2000)

    return () => clearTimeout(timer)
  }, [navigate])

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-4"></div>
        <h2 className="text-2xl font-semibold text-gray-900 mb-2">
          Connexion en cours...
        </h2>
        <p className="text-gray-600">
          Authentification avec Google
        </p>
      </div>
    </div>
  )
}

export default AuthCallback
