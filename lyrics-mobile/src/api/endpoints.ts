const idPath = (id: string | number) => encodeURIComponent(String(id));

export const API_ENDPOINTS = {
  register: '/register',
  login: '/login',
  logout: '/logout',
  user: '/user',
  profile: '/profile',
  songsSearch: (query: string) => `/songs/search?q=${encodeURIComponent(query)}`,
  song: (lrclibId: string | number) => `/songs/${idPath(lrclibId)}`,
  favorites: '/favorites',
  favorite: (songId: string | number) => `/favorites/${idPath(songId)}`,
  playlists: '/playlists',
  playlist: (playlistId: string | number) => `/playlists/${idPath(playlistId)}`,
  playlistSongs: (playlistId: string | number) => `/playlists/${idPath(playlistId)}/songs`,
  playlistSong: (playlistId: string | number, songId: string | number) =>
    `/playlists/${idPath(playlistId)}/songs/${idPath(songId)}`,
  history: '/history',
  dashboard: '/dashboard',
} as const;
