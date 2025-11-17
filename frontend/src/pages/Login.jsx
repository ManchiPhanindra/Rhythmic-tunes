// src/pages/Login.jsx
import React from 'react';
import { useAuth } from '../context/AuthContext';
import { FaSpotify } from 'react-icons/fa';

export default function Login() {
  const { login } = useAuth();

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-gray-800 rounded-xl shadow-xl p-8 text-center border border-gray-700">
        <div className="mb-6">
          <FaSpotify className="text-5xl text-primary mx-auto mb-4" />
          <h1 className="text-3xl font-bold text-white mb-2">Welcome to Rhythmic Tunes</h1>
          <p className="text-gray-400">Sign in with your Spotify account to search and play music.</p>
        </div>
        <button
          onClick={login}
          className="btn btn-primary w-full flex items-center justify-center gap-2"
        >
          <FaSpotify className="w-5 h-5" />
          Sign in with Spotify
        </button>
        <p className="text-xs text-gray-500 mt-4">
          By signing in, you agree to our terms of service
        </p>
      </div>
    </div>
  );
}
