import { LogIn } from 'lucide-react'
import { supabase } from '../lib/supabase'

const Login = () => {
  const handleGoogleLogin = async () => {
    try {
      console.log('🔵 Connexion Google...')
      
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
          queryParams: {
            access_type: 'offline',
            prompt: 'consent',
          }
        }
      })
      
      if (error) {
        console.error('❌ Erreur:', error.message)
        alert(`Erreur : ${error.message}`)
        return
      }
      
      console.log('✅ Redirection vers Google...', data)
    } catch (error: any) {
      console.error('❌ Exception:', error)
      alert('Erreur lors de la connexion')
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Bienvenue sur Atlas Builder
          </h1>
          
          <p className="text-lg text-gray-600 mb-8">
            Connectez-vous pour commencer à générer vos documentations
          </p>
          
          <button
            onClick={handleGoogleLogin}
            className="w-full flex items-center justify-center px-6 py-4 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-colors duration-200 shadow-lg hover:shadow-xl"
          >
            <LogIn className="h-5 w-5 mr-2" />
            Se connecter avec Google
          </button>
          
          <p className="mt-4 text-sm text-gray-500">
            En vous connectant, vous acceptez nos conditions d'utilisation
          </p>
        </div>
      </div>
    </div>
  )
}

export default Login
