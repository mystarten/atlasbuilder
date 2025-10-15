import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'

// Type pour l'utilisateur (défini localement)
type AuthUser = {
  id: string
  email?: string
  user_metadata?: any
} | null

export const useAuth = () => {
  const [user, setUser] = useState<AuthUser>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Récupérer la session initiale
    const getSession = async () => {
      try {
        console.log('useAuth: Récupération de la session initiale...')
        const { data: { session }, error } = await supabase.auth.getSession()
        
        if (error) {
          console.error('Erreur getSession:', error)
        }
        
        if (session?.user) {
          console.log('✅ Utilisateur trouvé:', session.user.email)
          setUser(session.user)
        } else {
          console.log('❌ Aucun utilisateur')
          setUser(null)
        }
      } catch (err) {
        console.error('Erreur lors de la récupération de la session:', err)
      } finally {
        setLoading(false)
      }
    }

    getSession()

    // Écouter les changements d'authentification
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log('🔄 Auth state changed:', event)
        
        if (session?.user) {
          console.log('✅ User connecté:', session.user.email)
          setUser(session.user)
        } else {
          console.log('❌ User déconnecté')
          setUser(null)
        }
        
        setLoading(false)
      }
    )

    // Cleanup
    return () => {
      subscription.unsubscribe()
    }
  }, [])

  // Fonction de déconnexion
  const signOut = async () => {
    try {
      console.log('Déconnexion...')
      await supabase.auth.signOut()
      setUser(null)
    } catch (error) {
      console.error('Erreur lors de la déconnexion:', error)
    }
  }

  return { user, loading, signOut }
}
