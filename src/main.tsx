import React from 'react';
import { applyControlAppearance, loadControlAppearance } from './components/ui/appearance';
import './components/ui/controls.css';
import { createRoot } from 'react-dom/client';
import App from './App';
applyControlAppearance(loadControlAppearance());
createRoot(document.getElementById('root')!).render(<App/>);
