import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Capacitor } from '@capacitor/core'
import App from './App'
import { DataSaverProvider } from './hooks/useDataSaver'
import './styles/app.css'
import './styles/theme.css'
import './styles/pro.css'
import './styles/home.css'

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <DataSaverProvider>
      <App />
    </DataSaverProvider>
  </BrowserRouter>
)

if (!Capacitor.isNativePlatform() && 'serviceWorker' in navigator && import.meta.env.PROD) {
  addEventListener('load', () => navigator.serviceWorker.register('/sw.js'))
}
