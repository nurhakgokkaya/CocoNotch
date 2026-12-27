import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/tokens.css';
import './styles/notch.css';
import './styles/character.css';
import './styles/panels.css';
import './styles/settingsWindow.css';
import './styles/simulator.css';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
