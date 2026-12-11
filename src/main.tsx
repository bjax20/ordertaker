import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
// Listen for the browser's install offer from the very first moment, before any screen asks.
import './lib/install'
import { Analytics } from '@vercel/analytics/react'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
    <Analytics />
  </StrictMode>,
)
