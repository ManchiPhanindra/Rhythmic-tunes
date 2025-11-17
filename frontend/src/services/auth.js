// src/services/auth.js
// PKCE authorization helpers for Spotify (client-side exchange)

const CLIENT_ID = import.meta.env.VITE_SPOTIFY_CLIENT_ID;
const REDIRECT_URI = import.meta.env.VITE_REDIRECT_URI;
const TOKEN_ENDPOINT = 'https://accounts.spotify.com/api/token';
const AUTHORIZE_ENDPOINT = 'https://accounts.spotify.com/authorize';

import { generateRandomString, generateCodeChallenge } from '../utils/pkce';

const SCOPES = [
  'user-read-private',
  'user-read-email',
  'user-read-playback-state',
  'user-modify-playback-state',
  'user-read-currently-playing',
  'streaming',
  'playlist-modify-public',
  'playlist-modify-private',
  'user-library-modify',
  'user-library-read',
].join(' ');

export async function startAuth() {
  try {
    // Generate a new code verifier (43-128 characters, using URL-safe characters)
    const codeVerifier = generateRandomString(64);
    console.log('Generated code_verifier:', codeVerifier);
    
    // Generate the code challenge
    const codeChallenge = await generateCodeChallenge(codeVerifier);
    console.log('Generated code_challenge:', codeChallenge);

    // Store the code verifier in sessionStorage
    sessionStorage.setItem('pkce_code_verifier', codeVerifier);
    console.log('Stored code_verifier in sessionStorage');

    // Prepare authorization URL
    const params = new URLSearchParams({
      response_type: 'code',
      client_id: CLIENT_ID,
      scope: SCOPES,
      redirect_uri: REDIRECT_URI,
      code_challenge_method: 'S256',
      code_challenge: codeChallenge,
    });

    console.log('Redirecting to Spotify auth with params:', params.toString());
    window.location.href = `${AUTHORIZE_ENDPOINT}?${params.toString()}`;
  } catch (error) {
    console.error('Error in startAuth:', error);
    throw error;
  }
}

// Exchange authorization code for tokens (PKCE)
export async function exchangeCodeForToken(code) {
  try {
    // Get the code verifier from sessionStorage
    const codeVerifier = sessionStorage.getItem('pkce_code_verifier');
    
    if (!codeVerifier) {
      // Try to get it from localStorage as fallback (in case of page reload)
      const verifier = sessionStorage.getItem('pkce_code_verifier') || 
                      localStorage.getItem('pkce_code_verifier');
      
      if (!verifier) {
        console.error('PKCE code verifier not found in storage');
        throw new Error('Authentication session expired. Please try signing in again.');
      }
      
      // Store it back to sessionStorage for this session
      sessionStorage.setItem('pkce_code_verifier', verifier);
    }

    console.log('Using code_verifier with length:', codeVerifier.length);
    
    const body = new URLSearchParams({
      grant_type: 'authorization_code',
      code: code,
      redirect_uri: REDIRECT_URI,
      client_id: CLIENT_ID,
      code_verifier: codeVerifier
    });

    console.log('Sending token request with body:', body.toString());

    const response = await fetch(TOKEN_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: body
    });

    const responseData = await response.json();
    
    if (!response.ok) {
      console.error('Token exchange error:', responseData);
      throw new Error(responseData.error_description || 'Failed to exchange code for token');
    }

    // Clean up after successful exchange
    sessionStorage.removeItem('pkce_code_verifier');
    localStorage.removeItem('pkce_code_verifier');
    
    return responseData;
  } catch (error) {
    console.error('Error in exchangeCodeForToken:', error);
    // Clear any stored verifier on error
    sessionStorage.removeItem('pkce_code_verifier');
    localStorage.removeItem('pkce_code_verifier');
    throw error;
  }
}

// Refresh access token using refresh_token
export async function refreshAccessToken(refreshToken) {
  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: refreshToken,
    client_id: CLIENT_ID,
  });

  const res = await fetch(TOKEN_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error('Refresh token failed: ' + text);
  }

  const data = await res.json();
  return data; // may contain access_token, expires_in, scope, and possibly refresh_token
}
