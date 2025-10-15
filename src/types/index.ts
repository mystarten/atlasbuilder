// Types pour l'authentification et les profils utilisateur
export interface Profile {
  id: string
  email: string
  full_name: string | null
  avatar_url: string | null
  stripe_customer_id: string | null
}

// Types pour les templates de documentation
export interface Template {
  id: string
  user_id: string
  template_name: string
  template_description: string | null
  json_content: any
  documentation: any
  platform: 'n8n' | 'make' | 'zapier'
  has_watermark: boolean
  created_at: string
}

// Types pour les quotas d'utilisation
export interface UsageQuota {
  id: string
  user_id: string
  plan_name: 'gratuit' | 'starter' | 'pro' | 'illimite'
  templates_used: number
  templates_limit: number
  period_start: string
  period_end: string
}
