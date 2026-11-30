import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.tsx';
import { NotificacaoProvider } from './Notificacao.tsx';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <NotificacaoProvider>
      <App />
    </NotificacaoProvider>
  </StrictMode>
);