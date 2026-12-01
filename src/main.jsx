import React, { useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import './prototype.css';
import { startApp } from './app.js';

// The page markup lives in index.html and is driven by the prototype's own rendering code
// (src/app.js); React is the entry shell that starts it once.
function App() {
  useEffect(() => { startApp(); }, []);
  return null;
}

createRoot(document.getElementById('root')).render(<App />);
