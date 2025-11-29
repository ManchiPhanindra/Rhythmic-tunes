// src/services/localApi.js
const LOCAL_API_BASE = 'http://localhost:3001';

export async function fetchLocalSongs() {
    try {
        const response = await fetch(`${LOCAL_API_BASE}/songs`);
        if (!response.ok) {
            throw new Error('Failed to fetch local songs');
        }
        return await response.json();
    } catch (error) {
        console.warn('Local API not available:', error);
        return [];
    }
}

export async function searchLocalTracks(query) {
    try {
        const songs = await fetchLocalSongs();
        if (!query) return songs;

        const lowerQuery = query.toLowerCase();
        return songs.filter(song =>
            song.name.toLowerCase().includes(lowerQuery) ||
            (song.artists && song.artists.some(artist => artist.name.toLowerCase().includes(lowerQuery))) ||
            (song.album && song.album.name.toLowerCase().includes(lowerQuery))
        );
    } catch (error) {
        console.error('Error searching local tracks:', error);
        return [];
    }
}
