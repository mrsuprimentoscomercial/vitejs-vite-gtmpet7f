import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import { NotificacaoProvider } from './Notificacao';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <NotificacaoProvider>
      <App />
    </NotificacaoProvider>
  </StrictMode>
);