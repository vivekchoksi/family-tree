import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import 'family-chart/styles/family-chart.css'
import './index.css'
import { App } from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
