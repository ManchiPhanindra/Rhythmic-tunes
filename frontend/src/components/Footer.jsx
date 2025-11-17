// src/components/Footer.jsx
import React from 'react';
import PlayerControls from './PlayerControls';

export default function Footer() {
  return (
    <footer className="fixed bottom-4 left-0 right-0 px-4">
      <div className="max-w-4xl mx-auto">
        <PlayerControls />
      </div>
    </footer>
  );
}
