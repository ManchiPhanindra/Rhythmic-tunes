// src/main.jsx
import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { BrowserRouter as Router } from 'react-router-dom';
import Layout from './components/Layout/Layout';
import ErrorBoundary from './components/ErrorBoundary';
import { AuthProvider } from './context/AuthContext';
import { PlayerProvider } from './context/PlayerContext';
import './index.css';

function MainApp() {
  return (
    <ErrorBoundary>
      <Router>
        <AuthProvider>
          <PlayerProvider>
            <Layout>
              <App />
            </Layout>
          </PlayerProvider>
        </AuthProvider>
      </Router>
    </ErrorBoundary>
  );
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Root element not found');
}

try {
  createRoot(rootElement).render(
    <React.StrictMode>
      <MainApp />
    </React.StrictMode>
  );
} catch (error) {
  console.error('Failed to render app:', error);
  rootElement.innerHTML = `
    <div style="padding: 20px; color: red;">
      <h1>Failed to load application</h1>
      <p>${error.message}</p>
      <p>Check the browser console for more details.</p>
    </div>
  `;
}

export default MainApp;