// src/utils/pkce.js
// Generate a code_verifier and corresponding code_challenge (SHA-256, base64url)

// Simple base64url encoding without padding
function base64UrlEncode(buffer) {
  return btoa(String.fromCharCode(...new Uint8Array(buffer)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

// Generate a random string for code_verifier
export function generateRandomString(length = 43) {
  const array = new Uint8Array(length);
  window.crypto.getRandomValues(array);
  return base64UrlEncode(array.buffer);
}

// Generate code_challenge from code_verifier
export async function generateCodeChallenge(codeVerifier) {
  try {
    // Encode the code verifier as UTF-8
    const encoder = new TextEncoder();
    const data = encoder.encode(codeVerifier);
    
    // Hash the code verifier using SHA-256
    const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
    
    // Encode the hash as base64url
    return base64UrlEncode(hashBuffer);
  } catch (error) {
    console.error('Error generating code challenge:', error);
    throw error;
  }
}
