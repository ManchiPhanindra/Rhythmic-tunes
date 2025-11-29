// src/components/Navbar.jsx
import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { auth, logout } = useAuth();
  const loggedIn = !!auth?.access_token;

  return (
    <nav className="w-full bg-gray-900 border-b border-gray-800 px-6 py-4">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        <Link to="/" className="font-bold text-xl text-primary hover:text-accent transition-colors flex items-center gap-2">
          <span className="text-primary">🎵</span>
          Rhythmic Tunes
        </Link>
        <div className="flex items-center gap-4">
          {loggedIn ? (
            <>
              <Link to="/profile" className="text-gray-300 hover:text-white transition-colors px-3 py-1 rounded">
                Profile
              </Link>
              <button 
                onClick={logout} 
                className="px-4 py-2 bg-gray-800 text-white rounded-lg hover:bg-gray-700 transition-colors"
              >
                Logout
              </button>
            </>
          ) : (
            <Link to="/login" className="btn btn-primary">
              Sign in
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
}
