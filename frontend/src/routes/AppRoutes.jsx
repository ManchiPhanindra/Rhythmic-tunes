// src/routes/AppRoutes.jsx (updated)
import React from 'react';
import { Routes, Route } from 'react-router-dom';
import Login from '../pages/Login';
import Callback from '../pages/Callback';
import Home from '../pages/Home';
import Search from '../pages/Search';
import Playlists from '../pages/Playlists';
import Profile from '../pages/Profile';
import LikedSongs from '../pages/LikedSongs';
import Library from '../pages/Library';
import CreatePlaylist from '../pages/CreatePlaylist';
import LocalPlaylists from '../pages/LocalPlaylists';
import NotFound from '../pages/NotFound';

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/callback" element={<Callback />} />
      <Route path="/login" element={<Login />} />
      <Route path="/" element={<Home />} />
      <Route path="/search" element={<Search />} />
      <Route path="/playlists" element={<Playlists />} />
      <Route path="/profile" element={<Profile />} />
      <Route path="/liked" element={<LikedSongs />} />
      <Route path="/library" element={<Library />} />
      <Route path="/create-playlist" element={<CreatePlaylist />} />
      <Route path="/local-playlists" element={<LocalPlaylists />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
