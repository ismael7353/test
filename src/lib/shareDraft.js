const STORAGE_KEY = 'vendeo:pending-share-draft'
const MAX_AGE = 24 * 60 * 60 * 1000

export function savePendingShareDraft(draft) {
  const value = {
    title: String(draft.title || '').trim().slice(0, 120),
    description: String(draft.description || '').trim().slice(0, 2000),
    savedAt: Date.now(),
  }
  if (!value.title && !value.description) throw new Error('Aucun texte à partager.')
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(value))
  } catch (error) {
    console.error('Impossible de conserver le contenu partagé :', error)
    throw new Error('Impossible de conserver le contenu partagé sur cet appareil.')
  }
}

export function readPendingShareDraft() {
  let serialized
  try {
    serialized = sessionStorage.getItem(STORAGE_KEY)
  } catch (error) {
    console.error('Impossible de lire le contenu partagé :', error)
    return null
  }
  if (!serialized) return null

  try {
    const value = JSON.parse(serialized)
    if (!Number.isFinite(value.savedAt) || Date.now() - value.savedAt > MAX_AGE || value.savedAt > Date.now()) {
      clearPendingShareDraft()
      return null
    }
    const draft = {
      title: typeof value.title === 'string' ? value.title.slice(0, 120) : '',
      description: typeof value.description === 'string' ? value.description.slice(0, 2000) : '',
    }
    if (!draft.title && !draft.description) {
      clearPendingShareDraft()
      return null
    }
    return draft
  } catch (error) {
    console.error('Impossible de décoder le contenu partagé :', error)
    clearPendingShareDraft()
    return null
  }
}

export function clearPendingShareDraft() {
  try {
    sessionStorage.removeItem(STORAGE_KEY)
  } catch (error) {
    console.error('Impossible de supprimer le contenu partagé :', error)
  }
}
