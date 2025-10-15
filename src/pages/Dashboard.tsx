import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { FileText, Plus, Trash2, Download, Calendar, Layers } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'

// Composant QuotaDisplay
const QuotaDisplay = () => {
  const { user } = useAuth()
  const [quota, setQuota] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchQuota = async () => {
      if (!user) return

      try {
        const { data, error } = await supabase
          .from('usage_quotas')
          .select('*')
          .eq('user_id', user.id)
          .single()

        if (error) throw error
        setQuota(data)
      } catch (error) {
        console.error('Erreur quota:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchQuota()
  }, [user])

  if (loading) {
    return (
      <div className="glass rounded-xl p-6 animate-pulse">
        <div className="h-4 bg-white/10 rounded w-1/3 mb-4"></div>
        <div className="h-8 bg-white/10 rounded w-2/3"></div>
      </div>
    )
  }

  if (!quota) return null

  const percentage = (quota.templates_used / quota.templates_limit) * 100
  const isNearLimit = percentage >= 80

  return (
    <div className="glass rounded-xl p-6 transition-all hover:shadow-md">
      <div className="flex items-center justify-between mb-4">
        <div>
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-white/10 text-white">
            {quota.plan_name === 'gratuit' ? '✨ Plan Gratuit' : `Plan ${quota.plan_name}`}
          </span>
        </div>
        <Layers className="h-8 w-8 text-white/80" />
      </div>
      
      <div className="space-y-3">
        <div className="flex items-baseline justify-between">
          <span className="text-3xl font-bold text-white">
            {quota.templates_used}
          </span>
          <span className="text-sm text-gray-300">
            / {quota.templates_limit} templates
          </span>
        </div>
        
        <div className="relative">
          <div className="h-3 bg-white/10 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
              isNearLimit ? 'bg-orange-500' : 'bg-gradient-to-r from-blue-500 to-indigo-500'
              }`}
              style={{ width: `${Math.min(percentage, 100)}%` }}
            />
          </div>
        </div>

        {isNearLimit && (
          <p className="text-xs text-orange-600 font-medium">
            ⚠️ Vous approchez de votre limite mensuelle
          </p>
        )}
      </div>
    </div>
  )
}

// Template Card avec téléchargement
const TemplateCard = ({ template, onDelete }: any) => {
  const [isDeleting, setIsDeleting] = useState(false)

  const handleDelete = async () => {
    if (!confirm('Supprimer ce template ?')) return
    
    setIsDeleting(true)
    try {
      await onDelete(template.id)
    } finally {
      setIsDeleting(false)
    }
  }

  const handleDownload = () => {
    if (!template.documentation) {
      alert('Documentation non disponible')
      return
    }

    // Créer un fichier avec la documentation
    const blob = new Blob([JSON.stringify(template.documentation, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${template.template_name}_documentation.json`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  return (
    <div className="group glass rounded-xl p-6 transition-all hover:shadow-lg hover:-translate-y-1">
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <h3 className="text-lg font-semibold text-white mb-1 group-hover:text-blue-300 transition-colors">
            {template.template_name}
          </h3>
          <p className="text-sm text-gray-300 line-clamp-2">
            {template.template_description || 'Aucune description'}
          </p>
        </div>
        <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-white/10 text-white">
          {template.platform}
        </span>
      </div>

      <div className="flex items-center justify-between pt-4 border-t border-white/10">
        <div className="flex items-center text-xs text-gray-300">
          <Calendar className="h-4 w-4 mr-1" />
          {new Date(template.created_at).toLocaleDateString('fr-FR')}
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={handleDownload}
            className="p-2 text-blue-300 hover:bg-white/10 rounded-lg transition-colors"
            title="Télécharger"
          >
            <Download className="h-4 w-4" />
          </button>
          <button
            onClick={handleDelete}
            disabled={isDeleting}
            className="p-2 text-red-400 hover:bg-white/10 rounded-lg transition-colors disabled:opacity-50"
            title="Supprimer"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  )
}

// Dashboard principal
const Dashboard = () => {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [templates, setTemplates] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchTemplates()
  }, [user])

  const fetchTemplates = async () => {
    if (!user) return

    try {
      const { data, error } = await supabase
        .from('templates')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })

      if (error) throw error
      setTemplates(data || [])
    } catch (error) {
      console.error('Erreur templates:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteTemplate = async (id: string) => {
    try {
      const { error } = await supabase
        .from('templates')
        .delete()
        .eq('id', id)

      if (error) throw error
      setTemplates(templates.filter(t => t.id !== id))
    } catch (error) {
      console.error('Erreur suppression:', error)
      alert('Erreur lors de la suppression')
    }
  }

  return (
    <div className="min-h-screen">
      <div className="max-w-7xl mx-auto px-6 py-10">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">
            Dashboard
          </h1>
          <p className="text-gray-300">
            Gérez vos templates de documentation N8N
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          <div className="lg:col-span-2">
            <QuotaDisplay />
          </div>

          <div 
            onClick={() => navigate('/new-template')}
            className="bg-gradient-to-br from-blue-600 to-indigo-600 rounded-xl shadow-lg p-6 text-white hover:shadow-xl transition-all cursor-pointer group"
          >
            <div className="flex items-center justify-between mb-4">
              <Plus className="h-12 w-12 group-hover:scale-110 transition-transform" />
            </div>
            <h3 className="text-xl font-semibold mb-2">
              Créer un template
            </h3>
            <p className="text-blue-100 text-sm">
              Uploadez votre workflow JSON
            </p>
          </div>
        </div>

        <div>
          <h2 className="text-xl font-bold text-white mb-4 flex items-center">
            <FileText className="h-5 w-5 mr-2 text-blue-300" />
            Mes templates
          </h2>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map(i => (
                <div key={i} className="glass rounded-xl p-6 animate-pulse">
                  <div className="h-4 bg-white/10 rounded w-3/4 mb-4"></div>
                  <div className="h-3 bg-white/10 rounded w-full mb-2"></div>
                  <div className="h-3 bg-white/10 rounded w-2/3"></div>
                </div>
              ))}
            </div>
          ) : templates.length === 0 ? (
            <div className="glass rounded-xl border-2 border-dashed border-white/10 p-12 text-center">
              <FileText className="h-16 w-16 text-white/30 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-white mb-2">
                Aucun template pour le moment
              </h3>
              <p className="text-gray-300 mb-6">
                Créez votre premier template pour commencer
              </p>
              <button 
                onClick={() => navigate('/new-template')}
                className="inline-flex items-center px-6 py-3 btn-gradient text-white font-medium rounded-lg transition-transform hover:scale-[1.02]"
              >
                <Plus className="h-5 w-5 mr-2" />
                Nouveau template
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {templates.map(template => (
                <TemplateCard
                  key={template.id}
                  template={template}
                  onDelete={handleDeleteTemplate}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default Dashboard
