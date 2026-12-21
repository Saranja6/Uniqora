import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Synchronize initial theme and document language before React mounts
try {
  const savedTheme = localStorage.getItem('campusmate_theme');
  const initialTheme = savedTheme === 'light' ? 'light' : 'dark';
  document.documentElement.dataset.theme = initialTheme;
  document.documentElement.classList.toggle('dark', initialTheme === 'dark');

  const savedLang = localStorage.getItem('campusmate_lang');
  if (savedLang === 'en' || savedLang === 'ta' || savedLang === 'si') {
    document.documentElement.lang = savedLang;
  }
} catch {
  document.documentElement.dataset.theme = 'dark';
  document.documentElement.classList.add('dark');
}

// Google Maps Platform Demo Key runtime quota & auth listeners
(window as unknown as { gm_authFailure?: () => void }).gm_authFailure = () => {
  window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
};

const origConsoleError = console.error;
console.error = (...args: unknown[]) => {
  origConsoleError.apply(console, args);
  const msg = args.map((a) => String(a)).join(' ');
  if (msg.includes('OverQuotaMapError') || msg.includes('QuotaExceededError')) {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  }
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
