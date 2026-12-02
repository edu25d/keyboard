import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.tsx';
import { TabletPrototypePage } from './components/prototype/TabletPrototypePage.tsx';
import { WavePrototypePage } from './components/prototype/WavePrototypePage.tsx';

const protoParam =
  typeof window !== 'undefined'
    ? new URLSearchParams(window.location.search).get('proto')
    : null;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {protoParam === 'wave' ? (
      <WavePrototypePage />
    ) : protoParam === 'tablet' ? (
      <TabletPrototypePage />
    ) : (
      <App />
    )}
  </StrictMode>,
);
