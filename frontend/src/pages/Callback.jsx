// src/pages/Callback.jsx
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Callback() {
  const navigate = useNavigate();
  const { handleAuthorizationCode } = useAuth();
  const [error, setError] = useState(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');
    const err = params.get('error');

    if (err) {
      setError(err);
      return;
    }
    if (!code) {
      setError('No code found in query string');
      return;
    }

    (async () => {
      try {
        await handleAuthorizationCode(code);
        navigate('/'); // redirect to home after success
      } catch (e) {
        console.error(e);
        setError('Authorization failed: ' + e.message);
      }
    })();
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="max-w-lg w-full text-center">
        {error ? (
          <div className="bg-red-900/50 border border-red-700 rounded-lg p-6 text-red-200">
            <h2 className="text-xl font-bold mb-2">Authorization Failed</h2>
            <p className="mb-4">{error}</p>
            <a href="/login" className="btn btn-primary inline-block">
              Try Again
            </a>
          </div>
        ) : (
          <div className="bg-gray-800 rounded-xl p-8 border border-gray-700">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
            <h2 className="text-xl font-bold text-white mb-2">Authorizing...</h2>
            <p className="text-gray-400">Please wait and do not close this tab.</p>
          </div>
        )}
      </div>
    </div>
  );
}
