export interface ApiEnvelope<T> {
  message: string;
  data: T;
}

export type ValidationErrors = Record<string, string[]>;

export interface User {
  id: number;
  name: string;
  email: string;
  created_at?: string;
  updated_at?: string;
}

export interface AuthSession {
  user: User;
  token: string;
}

export interface ProfileUpdate {
  name: string;
  email: string;
  current_password?: string;
  password?: string;
  password_confirmation?: string;
}

export interface SearchResult {
  lrclib_id: number;
  track_name: string;
  artist_name: string;
  album_name: string | null;
  duration: number | null;
  instrumental: boolean;
  has_synced: boolean;
  has_plain: boolean;
}

export interface LyricLine {
  /** Timestamp in seconds from the beginning of the song. */
  time: number;
  text: string;
}

export interface Song extends SearchResult {
  id: number;
  plain_lyrics: string | null;
  synced_lines: LyricLine[] | null;
  is_favorite?: boolean;
  position?: number;
}

export interface Playlist {
  id: number;
  name: string;
  description: string | null;
  songs_count?: number;
  songs?: Song[];
  created_at?: string;
  updated_at?: string;
}

export interface Favorite {
  id: number;
  song: Song;
  created_at: string;
}

export type HistoryAction = 'viewed' | 'practiced';

export interface HistoryItem {
  id: number;
  action: HistoryAction;
  song: Song;
  created_at: string;
}

export interface Dashboard {
  user_name: string;
  counts: {
    favorites: number;
    playlists: number;
  };
  recent_history: HistoryItem[];
  latest_favorites: Favorite[];
  latest_playlists: Playlist[];
}
