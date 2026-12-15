export interface ApiEnvelope<T> {
  message: string;
  data: T;
}

export type ValidationErrors = Record<string, string[]>;

export interface User {
  id: number;
  name: string;
  email: string;
}

export interface AuthSession {
  user: User;
  token: string;
}

export interface SongSummary {
  lrclib_id: number;
  track_name: string;
  artist_name: string;
  album_name: string | null;
  duration: number | null;
  instrumental: boolean;
  has_synced: boolean;
  has_plain: boolean;
}

export interface SyncedLyricLine {
  time: number;
  text: string;
}

export interface Song extends SongSummary {
  id: number;
  plain_lyrics: string | null;
  synced_lines: SyncedLyricLine[] | null;
  is_favorite?: boolean;
}

export interface PlaylistSummary {
  id: number;
  name: string;
  description: string | null;
  songs_count?: number;
}

export type HistoryAction = 'viewed' | 'practiced';
