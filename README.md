# Atlas Builder - SaaS de Documentation N8N

Atlas Builder est une application SaaS qui permet de générer automatiquement de la documentation professionnelle à partir de vos workflows N8N.

## 🚀 Fonctionnalités

- **Authentification Google OAuth** via Supabase
- **Upload de fichiers JSON** N8N avec drag & drop
- **Génération automatique** de documentation
- **Gestion des quotas** par plan (gratuit, starter, pro, illimité)
- **Dashboard utilisateur** pour gérer les templates
- **Interface responsive** avec Tailwind CSS

## 🛠 Technologies

- **Frontend**: React 19 + TypeScript + Vite
- **Styling**: Tailwind CSS
- **Icons**: Lucide React
- **Authentication**: Supabase Auth
- **Database**: Supabase PostgreSQL
- **File Upload**: React Dropzone
- **Routing**: React Router DOM

## 📁 Structure du projet

```
src/
├── components/          # Composants réutilisables
│   ├── QuotaDisplay.tsx # Affichage du quota utilisateur
│   └── UploadZone.tsx   # Zone d'upload avec drag & drop
├── hooks/               # Hooks personnalisés
│   └── useAuth.ts       # Hook d'authentification
├── lib/                  # Configuration et utilitaires
│   └── supabase.ts      # Client Supabase
├── pages/                # Pages de l'application
│   ├── Home.tsx          # Page d'accueil
│   ├── Login.tsx         # Page de connexion
│   ├── Dashboard.tsx    # Dashboard utilisateur
│   └── AuthCallback.tsx  # Callback OAuth
├── types/                # Types TypeScript
│   └── index.ts          # Interfaces principales
└── App.tsx              # Composant principal avec routing
```

## 🔧 Configuration

1. **Cloner le projet**
   ```bash
   git clone <repository-url>
   cd atlas-builder
   npm install
   ```

2. **Configurer Supabase**
   - Créer un projet Supabase
   - Configurer l'authentification Google OAuth
   - Créer les tables nécessaires (voir section Database)

3. **Variables d'environnement**
   ```bash
   cp .env.example .env.local
   ```
   
   Remplir les variables :
   ```
   VITE_SUPABASE_URL=your_supabase_project_url
   VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```

4. **Lancer l'application**
   ```bash
   npm run dev
   ```

## 🗄 Base de données

### Tables nécessaires

```sql
-- Table des profils utilisateur
CREATE TABLE profiles (
  id UUID REFERENCES auth.users(id) PRIMARY KEY,
  email TEXT NOT NULL,
  full_name TEXT,
  avatar_url TEXT,
  stripe_customer_id TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Table des templates
CREATE TABLE templates (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) NOT NULL,
  template_name TEXT NOT NULL,
  template_description TEXT,
  json_content JSONB NOT NULL,
  documentation JSONB,
  platform TEXT CHECK (platform IN ('n8n', 'make', 'zapier')) DEFAULT 'n8n',
  has_watermark BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Table des quotas d'utilisation
CREATE TABLE usage_quotas (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) NOT NULL,
  plan_name TEXT CHECK (plan_name IN ('gratuit', 'starter', 'pro', 'illimite')) DEFAULT 'gratuit',
  templates_used INTEGER DEFAULT 0,
  templates_limit INTEGER DEFAULT 5,
  period_start TIMESTAMP DEFAULT NOW(),
  period_end TIMESTAMP DEFAULT (NOW() + INTERVAL '1 month')
);

-- Storage bucket pour les fichiers
INSERT INTO storage.buckets (id, name, public) VALUES ('template-files', 'template-files', false);
```

### Fonctions RPC nécessaires

```sql
-- Vérifier si l'utilisateur peut créer un template
CREATE OR REPLACE FUNCTION can_create_template(p_user_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
  quota_record RECORD;
BEGIN
  SELECT * INTO quota_record 
  FROM usage_quotas 
  WHERE user_id = p_user_id;
  
  IF quota_record.templates_limit = -1 THEN
    RETURN TRUE; -- Plan illimité
  END IF;
  
  RETURN quota_record.templates_used < quota_record.templates_limit;
END;
$$ LANGUAGE plpgsql;

-- Utiliser un crédit template
CREATE OR REPLACE FUNCTION use_template_credit(p_user_id UUID)
RETURNS VOID AS $$
BEGIN
  UPDATE usage_quotas 
  SET templates_used = templates_used + 1
  WHERE user_id = p_user_id;
END;
$$ LANGUAGE plpgsql;
```

## 🎨 Design

L'application utilise un design moderne avec :
- **Couleurs principales** : Bleu (#2563eb) et gris
- **Typography** : System fonts avec hiérarchie claire
- **Layout** : Mobile-first responsive
- **Animations** : Transitions fluides et micro-interactions

## 🔐 Sécurité

- Authentification OAuth sécurisée
- Validation des fichiers uploadés
- Gestion des quotas côté serveur
- Protection des routes sensibles

## 📱 Responsive

L'interface s'adapte à tous les écrans :
- **Mobile** : Layout vertical optimisé
- **Tablet** : Grilles adaptatives
- **Desktop** : Interface complète avec sidebar

## 🚀 Déploiement

L'application peut être déployée sur :
- **Vercel** (recommandé)
- **Netlify**
- **AWS S3 + CloudFront**
- **Docker**

## 📄 Licence

MIT License - Voir le fichier LICENSE pour plus de détails.