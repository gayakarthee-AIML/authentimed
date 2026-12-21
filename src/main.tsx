import '@fontsource-variable/instrument-sans/wdth.css';
import '@fontsource/ibm-plex-mono/latin-400.css';
import './styles/index.css';
import { createRoot } from 'react-dom/client';
import { App } from './App';

// The device wordmark and laptop screen are drawn from these fonts, so load them first.
const fonts = Promise.all([
  document.fonts.load("600 58px 'Instrument Sans Variable'"),
  document.fonts.load("400 16px 'IBM Plex Mono'"),
]);
const patience = new Promise((r) => setTimeout(r, 2500));

Promise.race([fonts, patience])
  .catch(() => {})
  .then(() => createRoot(document.getElementById('root')!).render(<App />));
