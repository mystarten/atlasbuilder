import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Upload, FileJson, Loader2, ArrowLeft, CheckCircle } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'

const NewTemplate = () => {
  const navigate = useNavigate()
  const { user } = useAuth()
  
  const [templateName, setTemplateName] = useState('')
  const [description, setDescription] = useState('')
  const [jsonFile, setJsonFile] = useState<File | null>(null)
  const [jsonContent, setJsonContent] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.name.endsWith('.json')) {
      setError('Veuillez sélectionner un fichier JSON')
      return
    }

    setError('')
    setJsonFile(file)

    try {
      const text = await file.text()
      const json = JSON.parse(text)
      setJsonContent(json)
      console.log('✅ JSON chargé:', json)
    } catch (err) {
      setError('Erreur lors de la lecture du fichier JSON')
      console.error('Erreur parsing JSON:', err)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    console.log('🚀 handleSubmit appelé')

    // Validation
    if (!jsonContent) {
      setError('Veuillez sélectionner un fichier JSON')
      return
    }
    if (!description.trim()) {
      setError('Veuillez saisir une description')
      return
    }

    const effectiveTemplateName = templateName.trim() || jsonFile?.name?.replace(/\.json$/i, '') || 'Template N8N'
    console.log('📝 Nom:', effectiveTemplateName)

    setLoading(true)
    setError('')
    setProgress(0)
    setStatus('Envoi du workflow à N8N...')

    // Animation progression
    let currentProgress = 0
    const progressInterval = setInterval(() => {
      currentProgress += 1.6
      if (currentProgress >= 95) {
        currentProgress = 95
        clearInterval(progressInterval)
      }
      setProgress(currentProgress)
    }, 1000)

    try {
      const webhookUrl = 'https://matsserreecom.app.n8n.cloud/webhook/93a2c6cb-25ce-45ed-a872-0b4c7590e69d'
      const payload = {
        workflowJson: jsonContent,
        notes: description.trim(),
      }

      console.log('📤 Envoi webhook URL:', webhookUrl)
      console.log('📦 Payload:', payload)

      setStatus('Traitement par N8N en cours...')

      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 90000)

      console.log('⏳ Appel fetch en cours...')
      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      })

      clearTimeout(timeoutId)
      clearInterval(progressInterval)

      console.log('📥 Réponse:', response.status, response.statusText)

      if (!response.ok) {
        const errorText = await response.text()
        console.error('❌ Erreur webhook:', response.status, errorText)
        throw new Error(`Erreur webhook: ${response.status}`)
      }

      const text = await response.text()
      console.log('📄 Réponse brute:', text)

      let webhookResult: any
      try {
        webhookResult = JSON.parse(text)
      } catch {
        webhookResult = { raw: text }
      }

      console.log('✅ Webhook result:', webhookResult)

      setProgress(100)
      setStatus('Documentation générée !')

      // TÉLÉCHARGEMENT AUTOMATIQUE
      const blob = new Blob([JSON.stringify(webhookResult, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `${effectiveTemplateName.replace(/\s+/g, '_')}_doc.json`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)

      console.log('📥 Téléchargement lancé')

      setStatus('Sauvegarde...')

      // Sauvegarder dans Supabase
      const { data, error: dbError } = await supabase
        .from('templates')
        .insert({
          user_id: user?.id,
          template_name: effectiveTemplateName,
          template_description: description.trim(),
          json_content: jsonContent,
          documentation: webhookResult,
          platform: 'n8n',
          has_watermark: true,
        })
        .select()
        .single()

      if (dbError) {
        console.error('❌ Erreur Supabase:', dbError)
        throw dbError
      }

      console.log('✅ Sauvegardé:', data)

      // Quota
      await supabase.rpc('use_template_credit', { p_user_id: user?.id })

      setStatus('Terminé !')
      
      setTimeout(() => {
        alert('✅ Template créé avec succès !')
        navigate('/dashboard')
      }, 1000)

    } catch (err: any) {
      clearInterval(progressInterval)
      console.error('❌ ERREUR:', err)
      
      if (err.name === 'AbortError') {
        setError('Timeout (90s). Réessayez.')
      } else {
        setError(err.message || 'Erreur')
      }
    } finally {
      setTimeout(() => {
        setLoading(false)
        setProgress(0)
        setStatus('')
      }, 2000)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <button
            onClick={() => navigate('/dashboard')}
            className="flex items-center text-gray-600 hover:text-gray-900 mb-4"
            disabled={loading}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Retour au dashboard
          </button>
          <h1 className="text-3xl font-bold text-gray-900">
            Créer un nouveau template
          </h1>
          <p className="text-gray-600 mt-2">
            Importez votre workflow N8N au format JSON
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Nom (OPTIONNEL) */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Nom du template (optionnel)
            </label>
            <input
              type="text"
              value={templateName}
              onChange={(e) => setTemplateName(e.target.value)}
              placeholder="Ex: Automatisation LinkedIn"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              disabled={loading}
            />
          </div>

          {/* Description */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Description brève *
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ex: automatisation de posts LinkedIn"
              rows={3}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
              required
              disabled={loading}
            />
          </div>

          {/* Upload fichier */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <label className="block text-sm font-medium text-gray-700 mb-4">
              Fichier JSON du workflow *
            </label>
            
            <input
              type="file"
              accept=".json"
              onChange={handleFileChange}
              className="hidden"
              id="json-upload"
              disabled={loading}
            />
            
            <label
              htmlFor="json-upload"
              className={`flex flex-col items-center justify-center w-full h-48 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-blue-500 hover:bg-blue-50 transition-colors ${loading ? 'opacity-50' : ''}`}
            >
              {jsonFile ? (
                <div className="text-center">
                  <FileJson className="h-12 w-12 text-green-500 mx-auto mb-3" />
                  <p className="text-sm font-medium text-gray-900">{jsonFile.name}</p>
                  <p className="text-xs text-gray-500 mt-1">Fichier chargé ✓</p>
                </div>
              ) : (
                <div className="text-center">
                  <Upload className="h-12 w-12 text-gray-400 mx-auto mb-3" />
                  <p className="text-sm font-medium text-gray-700">
                    Cliquez pour importer un fichier JSON
                  </p>
                  <p className="text-xs text-gray-500 mt-1">N8N, Make ou Zapier</p>
                </div>
              )}
            </label>
          </div>

          {/* Erreur */}
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}

          {/* Barre de progression */}
          {loading && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center">
                  {progress === 100 ? (
                    <CheckCircle className="h-5 w-5 text-green-600 mr-2" />
                  ) : (
                    <Loader2 className="h-5 w-5 text-blue-600 mr-2 animate-spin" />
                  )}
                  <p className="text-sm font-medium text-blue-900">{status}</p>
                </div>
                <span className="text-sm text-blue-600 font-semibold">{Math.round(progress)}%</span>
              </div>
              <div className="w-full bg-blue-200 rounded-full h-3 overflow-hidden">
                <div
                  className="bg-gradient-to-r from-blue-600 to-indigo-600 h-3 transition-all duration-1000"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="text-xs text-blue-700 mt-3">⏱️ ~1 minute</p>
            </div>
          )}

          {/* Boutons */}
          <div className="flex items-center justify-end space-x-4">
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              disabled={loading}
              className="px-6 py-3 text-gray-700 hover:text-gray-900 font-medium disabled:opacity-50"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={loading || !jsonContent || !description.trim()}
              className="flex items-center px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {loading ? (
                <>
                  <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                  Génération...
                </>
              ) : (
                'Créer le template'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default NewTemplate
