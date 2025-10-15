import { useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { supabase } from '../lib/supabase'
import { Upload, FileText, AlertCircle, Loader2, CheckCircle } from 'lucide-react'

interface UploadZoneProps {
  userId: string
  onSuccess: () => void
}

const UploadZone = ({ userId, onSuccess }: UploadZoneProps) => {
  const [description, setDescription] = useState('')
  const [isProcessing, setIsProcessing] = useState(false)
  const [progress, setProgress] = useState(0)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')

  // Configuration du dropzone pour les fichiers JSON
  const { getRootProps, getInputProps, isDragActive, acceptedFiles } = useDropzone({
    accept: {
      'application/json': ['.json']
    },
    multiple: false,
    onDrop: (files) => {
      console.log('✅ Fichier déposé:', files[0]?.name)
    }
  })

  // Générer la documentation
  const handleGenerateDocumentation = async () => {
    if (!acceptedFiles[0]) {
      setError('Veuillez sélectionner un fichier JSON')
      return
    }

    if (!description.trim()) {
      setError('Veuillez décrire votre automation')
      return
    }

    setIsProcessing(true)
    setError('')
    setProgress(0)
    setStatus('Vérification du quota...')

    // Animation de progression (60 secondes)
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
      console.log('🚀 Début de la génération')

      // 1. Vérifier le quota
      setStatus('Vérification du quota...')
      const { data: canCreate, error: quotaError } = await supabase.rpc('can_create_template', {
        p_user_id: userId
      })

      if (quotaError) throw quotaError

      if (!canCreate) {
        clearInterval(progressInterval)
        setError('Quota dépassé, passez à un plan supérieur')
        setIsProcessing(false)
        return
      }

      // 2. Lire le contenu du fichier
      setStatus('Lecture du fichier...')
      const file = acceptedFiles[0]
      const fileContent = await file.text()
      const jsonContent = JSON.parse(fileContent)
      console.log('📄 Contenu JSON chargé')

      // 3. APPELER LE WEBHOOK N8N
      setStatus('Envoi au webhook N8N...')
      const webhookUrl = 'https://matsserreecom.app.n8n.cloud/webhook/93a2c6cb-25ce-45ed-a872-0b4c7590e69d'
      const payload = {
        workflowJson: jsonContent,
        notes: description.trim(),
      }

      console.log('📤 Envoi webhook URL:', webhookUrl)
      console.log('📦 Payload:', payload)

      setStatus('Génération de la documentation par N8N...')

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

      console.log('✅ Documentation générée:', webhookResult)

      setProgress(100)
      setStatus('Documentation générée avec succès !')

      // 4. TÉLÉCHARGEMENT AUTOMATIQUE
      const blob = new Blob([JSON.stringify(webhookResult, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `${file.name.replace('.json', '')}_documentation.json`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
      console.log('📥 Téléchargement automatique lancé')

      // 5. Uploader le fichier dans le storage
      setStatus('Sauvegarde dans le stockage...')
      const fileName = `${userId}/${Date.now()}_${file.name}`
      const { error: uploadError } = await supabase.storage
        .from('template-files')
        .upload(fileName, file)

      if (uploadError) {
        console.error('⚠️ Erreur upload storage:', uploadError)
        // Continuer même si l'upload échoue
      }

      // 6. Créer l'entrée dans la table templates
      setStatus('Sauvegarde dans la base de données...')
      const { data: templateData, error: templateError } = await supabase
        .from('templates')
        .insert({
          user_id: userId,
          template_name: file.name.replace('.json', ''),
          template_description: description.trim(),
          json_content: jsonContent,
          documentation: webhookResult,
          platform: 'n8n',
          has_watermark: true
        })
        .select()
        .single()

      if (templateError) throw templateError

      console.log('✅ Template sauvegardé:', templateData)

      // 7. Décrémenter le quota
      const { error: quotaUpdateError } = await supabase.rpc('use_template_credit', {
        p_user_id: userId
      })

      if (quotaUpdateError) {
        console.error('⚠️ Erreur quota:', quotaUpdateError)
      }

      setStatus('Terminé !')
      
      setTimeout(() => {
        onSuccess()
      }, 1000)

    } catch (error: any) {
      clearInterval(progressInterval)
      console.error('❌ Erreur complète:', error)
      
      if (error.name === 'AbortError') {
        setError('Délai d\'attente dépassé (90s). Réessayez.')
      } else {
        setError(error.message || 'Erreur lors de la génération de la documentation')
      }
    } finally {
      setTimeout(() => {
        setIsProcessing(false)
        setProgress(0)
        setStatus('')
      }, 2000)
    }
  }

  return (
    <div className="bg-white rounded-lg shadow-lg p-6 max-w-2xl mx-auto">
      <div className="text-center mb-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">
          Créer un nouveau template
        </h2>
        <p className="text-gray-600">
          Uploadez votre fichier JSON N8N et générez la documentation
        </p>
      </div>

      {/* Zone de drag and drop */}
      <div
        {...getRootProps()}
        className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
          isDragActive
            ? 'border-blue-500 bg-blue-50'
            : 'border-gray-300 hover:border-gray-400'
        } ${isProcessing ? 'opacity-50 pointer-events-none' : ''}`}
      >
        <input {...getInputProps()} />
        <Upload className="h-12 w-12 text-gray-400 mx-auto mb-4" />
        {isDragActive ? (
          <p className="text-blue-600 font-medium">Déposez le fichier ici...</p>
        ) : (
          <div>
            <p className="text-gray-600 font-medium mb-2">
              Glissez votre fichier JSON ici
            </p>
            <p className="text-gray-500 text-sm">
              ou cliquez pour sélectionner un fichier
            </p>
          </div>
        )}
      </div>

      {/* Fichier sélectionné */}
      {acceptedFiles[0] && (
        <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg">
          <div className="flex items-center">
            <FileText className="h-5 w-5 text-green-600 mr-2" />
            <span className="text-green-800 font-medium">
              {acceptedFiles[0].name}
            </span>
          </div>
        </div>
      )}

      {/* Description */}
      <div className="mt-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Décrivez brièvement votre automation
        </label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Ex: automatisation de posts LinkedIn"
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
          rows={3}
          disabled={isProcessing}
        />
      </div>

      {/* Message d'erreur */}
      {error && (
        <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
          <div className="flex items-center">
            <AlertCircle className="h-5 w-5 text-red-600 mr-2" />
            <span className="text-red-800 text-sm">{error}</span>
          </div>
        </div>
      )}

      {/* Barre de progression */}
      {isProcessing && (
        <div className="mt-4 bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-center justify-between mb-2">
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
          <p className="text-xs text-blue-700 mt-2">⏱️ Temps estimé : ~1 minute</p>
        </div>
      )}

      {/* Bouton de génération */}
      <button
        onClick={handleGenerateDocumentation}
        disabled={isProcessing || !acceptedFiles[0] || !description.trim()}
        className="w-full mt-6 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-semibold py-3 px-4 rounded-lg transition-colors duration-200 flex items-center justify-center"
      >
        {isProcessing ? (
          <>
            <Loader2 className="h-5 w-5 mr-2 animate-spin" />
            Génération en cours...
          </>
        ) : (
          'Générer la documentation'
        )}
      </button>
    </div>
  )
}

export default UploadZone
