// src/App.jsx
import React from 'react';
import AppRoutes from './routes/AppRoutes';
import { SearchProvider } from './context/SearchContext';
import './styles/player.css';

export default function App() {
  return (
    <SearchProvider>
      <AppRoutes />
    </SearchProvider>
  );
}
