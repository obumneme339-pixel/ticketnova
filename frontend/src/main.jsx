import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { LanguageProvider } from './context/LanguageContext.jsx';
import './index.css';

const preloaderStart = performance.now();
const MIN_PRELOADER_MS = 900;

function hidePreloader() {
  const el = document.getElementById('tn-preloader');
  if (!el) return;

  // If the 3-minute rule skipped the preloader, just remove it silently
  if (window.__tnPreloaderShown === false) {
    if (el.parentNode) el.parentNode.removeChild(el);
    return;
  }

  const elapsed = performance.now() - preloaderStart;
  const remaining = Math.max(0, MIN_PRELOADER_MS - elapsed);

  setTimeout(() => {
    el.classList.add('tn-preloader-hidden');
    setTimeout(() => {
      if (el && el.parentNode) el.parentNode.removeChild(el);
    }, 550);
  }, remaining);
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <LanguageProvider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </LanguageProvider>
    </BrowserRouter>
  </React.StrictMode>
);

// Wait for the first React paint, then hide the preloader
requestAnimationFrame(() => {
  requestAnimationFrame(() => {
    hidePreloader();
  });
});