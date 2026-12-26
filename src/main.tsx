import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// Enregistrement explicite du Service Worker pour fonctionnement hors connexion fiable
if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  registerSW({
    immediate: true,
    onOfflineReady() {
      // L'application est mise en cache pour usage hors connexion
    },
  });
}

createRoot(document.getElementById('root')!).render(<App />);
