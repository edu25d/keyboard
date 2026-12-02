import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.tsx';
import { WavePrototypePage } from './components/prototype/WavePrototypePage.tsx';

const isWaveProto =
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).get('proto') === 'wave';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {isWaveProto ? <WavePrototypePage /> : <App />}
  </StrictMode>,
);
