import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

const STORAGE_KEY = 'vendeo-data-saver-v1'
const DataSaverContext = createContext(null)

function networkPrefersDataSaving() {
  const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection
  return Boolean(connection?.saveData || /^(slow-2g|2g)$/.test(connection?.effectiveType || ''))
}

function readPreference() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === 'true') return true
    if (saved === 'false') return false
  } catch (error) {
    console.error('Impossible de lire le réglage d’économie de données :', error)
  }
  return networkPrefersDataSaving()
}

export function DataSaverProvider({ children }) {
  const [enabled, setEnabled] = useState(readPreference)
  const [persistenceError, setPersistenceError] = useState('')

  const updateEnabled = useCallback((value) => {
    const next = Boolean(value)
    setEnabled(next)
    setPersistenceError('')
    try {
      localStorage.setItem(STORAGE_KEY, String(next))
    } catch (error) {
      console.error('Impossible de mémoriser le réglage d’économie de données :', error)
      setPersistenceError('Ce réglage ne pourra pas être mémorisé sur cet appareil.')
    }
  }, [])

  useEffect(() => {
    const syncPreference = (event) => {
      if (event.key !== STORAGE_KEY && event.key !== null) return
      setEnabled(event.newValue === 'true' || (event.newValue === null && networkPrefersDataSaving()))
    }
    window.addEventListener('storage', syncPreference)
    return () => window.removeEventListener('storage', syncPreference)
  }, [])

  const value = useMemo(() => ({ enabled, setEnabled: updateEnabled, persistenceError }), [enabled, persistenceError, updateEnabled])
  return <DataSaverContext.Provider value={value}>{children}</DataSaverContext.Provider>
}

export function useDataSaver() {
  const context = useContext(DataSaverContext)
  if (!context) throw new Error('useDataSaver doit être utilisé dans DataSaverProvider.')
  return context
}
