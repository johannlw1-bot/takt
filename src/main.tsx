import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/geist'
import './index.css'
import App from './App.tsx'
import { ErrorBoundary } from './components/ErrorScreen/ErrorBoundary'
import { I18nProvider } from './i18n/I18nProvider'
import { SettingsProvider } from './settings/SettingsProvider'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SettingsProvider>
      <I18nProvider>
        <ErrorBoundary>
          <App />
        </ErrorBoundary>
      </I18nProvider>
    </SettingsProvider>
  </StrictMode>,
)
