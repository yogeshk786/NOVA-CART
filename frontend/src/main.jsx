import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';

// Ensure editorial theme fonts (Manrope, Inter, JetBrains Mono) are loaded
if (typeof document !== 'undefined' && !document.getElementById('novacart-theme-fonts')) {
  const fontLink = document.createElement('link');
  fontLink.id = 'novacart-theme-fonts';
  fontLink.rel = 'stylesheet';
  fontLink.href =
    'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600;700&family=Manrope:wght@500;600;700;800&display=swap';
  document.head.appendChild(fontLink);
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);