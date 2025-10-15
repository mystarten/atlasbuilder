import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { UsageQuota } from '../types'

interface QuotaDisplayProps {
  userId: string
}

const QuotaDisplay = ({ userId }: QuotaDisplayProps) => {
  const [quota, setQuota] = useState<UsageQuota | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchQuota = async () => {
      try {
        const { data, error } = await supabase
          .from('usage_quotas')
          .select('*')
          .eq('user_id', userId)
          .single()

        if (error) throw error
        
        setQuota(data)
        console.log('Quota récupéré:', data)
      } catch (error) {
        console.error('Erreur lors du chargement du quota:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchQuota()
  }, [userId])

  if (loading) {
    return (
      <div className="animate-pulse bg-gray-200 h-8 w-32 rounded-lg"></div>
    )
  }

  if (!quota) {
    return (
      <div className="bg-gray-100 text-gray-600 px-3 py-1 rounded-lg text-sm">
        Quota non disponible
      </div>
    )
  }

  // Couleurs selon le plan
  const getPlanColor = (planName: string) => {
    switch (planName) {
      case 'gratuit':
        return 'bg-gray-500'
      case 'starter':
        return 'bg-blue-500'
      case 'pro':
        return 'bg-purple-500'
      case 'illimite':
        return 'bg-yellow-500'
      default:
        return 'bg-gray-500'
    }
  }

  // Calcul du pourcentage d'utilisation
  const usagePercentage = quota.templates_limit === -1 
    ? 0 
    : (quota.templates_used / quota.templates_limit) * 100

  // Vérifier si le quota est atteint
  const isQuotaReached = quota.templates_limit !== -1 && quota.templates_used >= quota.templates_limit

  return (
    <div className="bg-white rounded-lg p-4 shadow-sm border">
      <div className="flex items-center justify-between mb-2">
        <span className={`px-2 py-1 rounded-full text-white text-xs font-medium ${getPlanColor(quota.plan_name)}`}>
          Plan {quota.plan_name}
        </span>
        
        {isQuotaReached && (
          <span className="text-red-600 text-xs font-medium">
            Quota atteint !
          </span>
        )}
      </div>

      <div className="mb-2">
        {quota.templates_limit === -1 ? (
          <p className="text-sm text-gray-600">Illimité</p>
        ) : (
          <p className="text-sm text-gray-600">
            {quota.templates_used} / {quota.templates_limit} templates utilisés ce mois
          </p>
        )}
      </div>

      {quota.templates_limit !== -1 && (
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className={`h-2 rounded-full transition-all duration-300 ${
              isQuotaReached ? 'bg-red-500' : 'bg-blue-500'
            }`}
            style={{ width: `${Math.min(usagePercentage, 100)}%` }}
          ></div>
        </div>
      )}

      {isQuotaReached && (
        <p className="text-red-600 text-xs mt-2">
          Passez à un plan supérieur pour continuer
        </p>
      )}
    </div>
  )
}

export default QuotaDisplay
