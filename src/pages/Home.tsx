import { useAuth } from '../hooks/useAuth'
import { useNavigate } from 'react-router-dom'
import UploadZone from '../components/UploadZone'
import { Upload, FileText, CheckCircle } from 'lucide-react'

const Home = () => {
  const { user } = useAuth()
  const navigate = useNavigate()

  const handleUploadSuccess = () => {
    console.log('Upload réussi, redirection vers le dashboard')
    navigate('/dashboard')
  }

  return (
    <div className="min-h-screen flex flex-col relative">
      {/* Hero moderne */}
      <section className="flex-1 flex items-center justify-center px-6">
        <div className="max-w-5xl mx-auto text-center fade-in">
          <h1 className="text-gradient text-5xl sm:text-6xl lg:text-7xl font-extrabold leading-tight mb-6">
            Générez votre documentation N8N automatiquement
          </h1>
          <p className="text-lg sm:text-2xl text-gray-300/90 mb-10 max-w-3xl mx-auto">
            Transformez vos workflows en documentation professionnelle, en un clic.
          </p>

          {user ? (
            <div className="mt-8">
              <div className="glass rounded-2xl p-4 sm:p-6">
                <UploadZone userId={user.id} onSuccess={handleUploadSuccess} />
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center gap-3">
              <button
                onClick={() => navigate('/login')}
                className="btn-gradient text-white px-8 py-4 rounded-xl text-lg font-semibold transition-transform duration-200 hover:scale-[1.02] shadow-xl"
              >
                Commencer gratuitement
              </button>
              <button
                onClick={() => navigate('/login')}
                className="px-8 py-4 rounded-xl text-lg font-semibold transition-colors duration-200 border border-white/10 text-white hover:bg-white/10"
              >
                Se connecter
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Section "Comment ça marche" */}
      <section className="py-20 px-6">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl font-bold text-center text-white mb-12">
            Comment ça marche
          </h2>
          
          <div className="grid md:grid-cols-3 gap-8">
            {/* Étape 1 */}
            <div className="text-center">
              <div className="glass rounded-2xl p-6 w-20 h-20 mx-auto mb-4 flex items-center justify-center">
                <Upload className="h-8 w-8 text-white" />
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">
                1. Uploadez votre JSON
              </h3>
              <p className="text-gray-300">
                Importez votre fichier de workflow N8N au format JSON
              </p>
            </div>

            {/* Étape 2 */}
            <div className="text-center">
              <div className="glass rounded-2xl p-6 w-20 h-20 mx-auto mb-4 flex items-center justify-center">
                <FileText className="h-8 w-8 text-white" />
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">
                2. Décrivez votre workflow
              </h3>
              <p className="text-gray-300">
                Ajoutez une description pour contextualiser votre automation
              </p>
            </div>

            {/* Étape 3 */}
            <div className="text-center">
              <div className="glass rounded-2xl p-6 w-20 h-20 mx-auto mb-4 flex items-center justify-center">
                <CheckCircle className="h-8 w-8 text-white" />
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">
                3. Recevez la documentation
              </h3>
              <p className="text-gray-300">
                Obtenez une documentation professionnelle prête à partager
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-10">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center text-gray-400 text-sm">
            <p>&copy; 2024 Atlas Builder. Tous droits réservés.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default Home
