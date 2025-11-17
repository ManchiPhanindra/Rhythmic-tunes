import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';

const Profile = () => {
  const { auth, logout } = useAuth();
  const token = auth?.access_token;
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }

    const fetchUser = async () => {
      try {
        const response = await fetch('https://api.spotify.com/v1/me', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });

        if (!response.ok) {
          throw new Error('Failed to fetch user data');
        }

        const data = await response.json();
        setUser(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, [token]);

  if (!token) {
    return (
      <div className="p-6 text-center">
        <div className="max-w-md mx-auto bg-gray-800 rounded-xl p-8">
          <h2 className="text-2xl font-bold text-white mb-4">Not Authenticated</h2>
          <p className="text-gray-400 mb-6">Please login to view your profile.</p>
          <a href="/login" className="btn btn-primary inline-block">
            Sign in with Spotify
          </a>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="p-6 text-center">
        <p className="text-gray-400">Loading profile...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="bg-red-900/50 border border-red-700 rounded-lg p-4 text-red-200">
          Error: {error}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2">Profile</h1>
        <p className="text-gray-400">Your Spotify account information</p>
      </div>

      {user && (
        <div className="card max-w-2xl">
          <div className="flex items-center gap-6 mb-6">
            {user.images && user.images[0] && (
              <img 
                src={user.images[0].url} 
                alt={user.display_name || 'Profile'} 
                className="w-24 h-24 rounded-full object-cover"
              />
            )}
            <div>
              <h2 className="text-2xl font-bold text-white mb-2">
                {user.display_name || 'User'}
              </h2>
              <p className="text-gray-400">{user.email}</p>
              {user.followers && (
                <p className="text-sm text-gray-500 mt-1">
                  {user.followers.total} followers
                </p>
              )}
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="text-sm text-gray-400">User ID</label>
              <p className="text-white font-mono text-sm">{user.id}</p>
            </div>
            
            {user.country && (
              <div>
                <label className="text-sm text-gray-400">Country</label>
                <p className="text-white">{user.country}</p>
              </div>
            )}

            {user.product && (
              <div>
                <label className="text-sm text-gray-400">Account Type</label>
                <p className="text-white capitalize">{user.product}</p>
              </div>
            )}

            <div className="pt-4 border-t border-gray-700">
              <button 
                onClick={logout}
                className="btn btn-outline"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Profile;
