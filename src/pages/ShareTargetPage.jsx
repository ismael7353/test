import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import PageLoading from '../components/PageLoading'
import { useSession } from '../hooks/useSession'
import { savePendingShareDraft } from '../lib/shareDraft'

function draftFromSearch(search) {
  const params = new URLSearchParams(search)
  const title = (params.get('title') || '').trim().slice(0, 120)
  const text = (params.get('text') || '').trim()
  const url = (params.get('url') || '').trim()
  const parts = [...new Set([text, url].filter(Boolean))]
  const sharedTitle = title || (parts.shift() || '').slice(0, 120)
  return {
    title: sharedTitle,
    description: parts.filter((part) => part !== sharedTitle).join('\n').slice(0, 2000),
  }
}

export default function ShareTargetPage() {
  const { user, loading } = useSession()
  const location = useLocation()
  const navigate = useNavigate()
  const draft = useMemo(() => draftFromSearch(location.search), [location.search])
  const [error, setError] = useState('')
  const hasContent = Boolean(draft.title || draft.description)

  useEffect(() => {
    if (!hasContent) {
      setError('Aucun texte ou lien compatible n’a été reçu.')
      return
    }
    if (loading || !user) return
    navigate('/publish', { replace: true, state: { sharedDraft: draft } })
  }, [draft, hasContent, loading, navigate, user])

  if (loading || (user && hasContent && !error)) return <PageLoading label="Préparation de votre publication…" />

  function continueToLogin() {
    try {
      savePendingShareDraft(draft)
      navigate('/login', { state: { message: 'Après connexion, le contenu partagé sera proposé dans une nouvelle publication.' } })
    } catch (saveError) {
      setError(saveError.message || 'Impossible de conserver le contenu partagé.')
    }
  }

  return (
    <section className="card pad share-target">
      <h1>Partager vers Vendeo</h1>
      <p className="mu">Le contenu reçu sera utilisé comme brouillon. Vérifiez-le et ajoutez le prix et une photo avant de publier.</p>
      {draft.title && <p><b>Titre proposé :</b> {draft.title}</p>}
      {draft.description && <p className="share-target-text">{draft.description}</p>}
      {(error || (!hasContent && 'Aucun texte ou lien compatible n’a été reçu.')) && <p className="error" role="alert">{error || 'Aucun texte ou lien compatible n’a été reçu.'}</p>}
      {hasContent && !error && <button className="pri block" onClick={continueToLogin}>Continuer vers mon compte</button>}
      <Link className="btn block" to="/">Retour à l’accueil</Link>
    </section>
  )
}
