# LyriSync API

Base URL examples use `http://127.0.0.1:8000`. For a physical phone or another device on the same LAN, use `http://<PC_IP>:8000` and replace `<PC_IP>` with the backend PC's IPv4 address. Start Laravel with `php artisan serve --host=0.0.0.0 --port=8000` so it listens on the LAN interface.

Protected endpoints require:

```http
Authorization: Bearer <token>
Accept: application/json
Content-Type: application/json
```

Successful responses use `message` and `data`. Validation responses use Laravel's `message` and `errors` format. API `401`, `403`, and default `404` errors include `data: null`.

## Endpoint table

| Method | URL | Auth | Success |
|---|---|---:|---|
| GET | `/api/ping` | No | 200 |
| POST | `/api/register` | No | 201 |
| POST | `/api/login` | No | 200 |
| POST | `/api/logout` | Yes | 200 |
| GET | `/api/user` | Yes | 200 |
| PUT | `/api/profile` | Yes | 200 |
| GET | `/api/songs/search?q={query}` | Yes | 200 |
| GET | `/api/songs/{lrclibId}` | Yes | 200 |
| GET | `/api/favorites` | Yes | 200 |
| POST | `/api/favorites` | Yes | 201 |
| DELETE | `/api/favorites/{song}` | Yes | 200 |
| GET | `/api/playlists` | Yes | 200 |
| POST | `/api/playlists` | Yes | 201 |
| GET | `/api/playlists/{playlist}` | Yes | 200 |
| PUT or PATCH | `/api/playlists/{playlist}` | Yes | 200 |
| DELETE | `/api/playlists/{playlist}` | Yes | 200 |
| POST | `/api/playlists/{playlist}/songs` | Yes | 201 |
| DELETE | `/api/playlists/{playlist}/songs/{song}` | Yes | 200 |
| GET | `/api/history` | Yes | 200 |
| POST | `/api/history` | Yes | 201 or 200 when deduplicated |
| DELETE | `/api/history` | Yes | 200 |
| GET | `/api/dashboard` | Yes | 200 |

Laravel registers `HEAD` alongside each GET endpoint; it behaves as the GET equivalent and is omitted from the endpoint table. Playlist updates accept both `PUT` and `PATCH`; send at least one of `name` or `description`.

## Common error responses

Unauthenticated:

```json
{"message":"Unauthenticated.","data":null}
```

Forbidden:

```json
{"message":"This action is unauthorized.","data":null}
```

Default not found:

```json
{"message":"Not found.","data":null}
```

Validation error (the field names and messages vary):

```json
{
  "message": "The given data was invalid.",
  "errors": {
    "field": ["The field is required."]
  }
}
```

LRCLIB provider failure:

```json
{
  "message": "The song provider is temporarily unavailable. Please try again later.",
  "data": null
}
```

The LRCLIB endpoints may return **502** when the provider is unavailable. LRCLIB not-found responses return **404**. The error message is endpoint-specific.

## Health

### GET `/api/ping`

- **Auth header:** Not required.
- **Request JSON:** None.
- **Success (200):**

```json
{"message":"LyriSync API is running"}
```

- **Errors:** None expected.

## Authentication and profile

### POST `/api/register`

- **Auth header:** Not required.
- **Request JSON:**

```json
{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "password": "password123",
  "password_confirmation": "password123"
}
```

- **Success (201):**

```json
{
  "message": "Account registered successfully.",
  "data": {
    "user": {
      "id": 8,
      "name": "Jane Doe",
      "email": "jane@example.com",
      "created_at": "2026-12-15T06:00:00.000000Z",
      "updated_at": "2026-12-15T06:00:00.000000Z"
    },
    "token": "8|plain-text-token"
  }
}
```

- **Errors:** 422 for invalid fields or an email already in use. The user resource never contains the password.

### POST `/api/login`

- **Auth header:** Not required.
- **Request JSON:**

```json
{"email":"jane@example.com","password":"password123"}
```

- **Success (200):**

```json
{
  "message": "Login successful.",
  "data": {
    "user": {
      "id": 8,
      "name": "Jane Doe",
      "email": "jane@example.com",
      "created_at": "2026-12-15T06:00:00.000000Z",
      "updated_at": "2026-12-15T06:00:00.000000Z"
    },
    "token": "8|plain-text-token"
  }
}
```

- **Errors:** 422 for invalid input or wrong credentials. Wrong credentials use `errors.email`.

```json
{
  "message": "The provided credentials are incorrect.",
  "errors": {
    "email": ["The provided credentials are incorrect."]
  }
}
```

### POST `/api/logout`

- **Auth header:** Required.
- **Request JSON:** None.
- **Success (200):**

```json
{"message":"Logout successful.","data":null}
```

- **Errors:** 401 if the token is missing or invalid. The current access token is revoked.

### GET `/api/user`

- **Auth header:** Required.
- **Request JSON:** None.
- **Success (200):** `data` is a user object containing `id`, `name`, `email`, `created_at`, and `updated_at`.

```json
{
  "message": "Authenticated user retrieved successfully.",
  "data": {
    "id": 8,
    "name": "Jane Doe",
    "email": "jane@example.com",
    "created_at": "2026-12-15T06:00:00.000000Z",
    "updated_at": "2026-12-15T06:00:00.000000Z"
  }
}
```

- **Errors:** 401 if the token is missing or invalid.

### PUT `/api/profile`

- **Auth header:** Required.
- **Request JSON:** Name and email are required. Password fields are optional; when changing the password, send the current password and confirmation.

```json
{
  "name": "Jane Updated",
  "email": "jane@example.com",
  "current_password": "password123",
  "password": "newpassword123",
  "password_confirmation": "newpassword123"
}
```

- **Success (200):**

```json
{
  "message": "Profile updated successfully.",
  "data": {
    "user": {
      "id": 8,
      "name": "Jane Updated",
      "email": "jane@example.com",
      "created_at": "2026-12-15T06:00:00.000000Z",
      "updated_at": "2026-12-15T06:01:00.000000Z"
    }
  }
}
```

- **Errors:** 401 unauthenticated; 422 for invalid fields, duplicate email, or an incorrect current password when changing the password.

## Songs

### GET `/api/songs/search?q={query}`

- **Auth header:** Required.
- **Request JSON:** None. Query parameter `q` is required and must be at least two characters.
- **Success (200):**

```json
{
  "message": "Songs searched successfully.",
  "data": [
    {
      "lrclib_id": 12345,
      "track_name": "Demo Track",
      "artist_name": "Demo Artist",
      "album_name": "Demo Album",
      "duration": 180,
      "instrumental": false,
      "has_synced": true,
      "has_plain": true
    }
  ]
}
```

- **Errors:** 401 unauthenticated; 422 invalid or missing `q`; 502 LRCLIB unavailable. An empty LRCLIB result is a 200 response with `"data":[]`.

### GET `/api/songs/{lrclibId}`

- **Auth header:** Required.
- **Request JSON:** None. `lrclibId` is the LRCLIB song ID.
- **Success (200):**

```json
{
  "message": "Song lyrics loaded successfully.",
  "data": {
    "id": 15,
    "lrclib_id": 12345,
    "track_name": "Demo Track",
    "artist_name": "Demo Artist",
    "album_name": "Demo Album",
    "duration": 180,
    "instrumental": false,
    "plain_lyrics": "Example lyric line",
    "synced_lines": [
      {"time": 0.0, "text": "Example lyric line"}
    ],
    "is_favorite": false
  }
}
```

- **Errors:** 401 unauthenticated; 404 LRCLIB song not found; 502 LRCLIB unavailable.

## Favorites

### GET `/api/favorites`

- **Auth header:** Required.
- **Request JSON:** None. Optional `page` query parameter; 20 favorites per page.
- **Success (200):**

```json
{
  "message": "Favorites retrieved successfully.",
  "data": {
    "favorites": [
      {
        "id": 4,
        "song": {
          "id": 15,
          "lrclib_id": 12345,
          "track_name": "Demo Track",
          "artist_name": "Demo Artist",
          "album_name": "Demo Album",
          "duration": 180,
          "instrumental": false
        },
        "created_at": "2026-12-15T06:00:00.000000Z"
      }
    ],
    "pagination": {
      "current_page": 1,
      "last_page": 1,
      "per_page": 20,
      "total": 1
    }
  }
}
```

- **Errors:** 401 unauthenticated.

### POST `/api/favorites`

- **Auth header:** Required.
- **Request JSON:** Send exactly one identifier:

```json
{"song_id":15}
```

or

```json
{"lrclib_id":12345}
```

An LRCLIB song is fetched and cached if necessary.
- **Success (201):** `data` is a favorite object with `id`, `song`, and `created_at`.
- **Errors:** 401 unauthenticated; 422 invalid identifier or duplicate favorite; 404 LRCLIB song not found; 502 provider unavailable.

Example success response:

```json
{
  "message": "Song added to favorites.",
  "data": {
    "id": 4,
    "song": {
      "id": 15,
      "lrclib_id": 12345,
      "track_name": "Demo Track",
      "artist_name": "Demo Artist",
      "album_name": "Demo Album",
      "duration": 180,
      "instrumental": false
    },
    "created_at": "2026-12-15T06:00:00.000000Z"
  }
}
```

Duplicate response:

```json
{
  "message": "This song is already in your favorites.",
  "errors": {
    "song_id": ["This song is already in your favorites."]
  }
}
```

### DELETE `/api/favorites/{song}`

- **Auth header:** Required.
- **Request JSON:** None. `{song}` is the local song ID.
- **Success (200):**

```json
{"message":"Song removed from favorites.","data":null}
```

- **Errors:** 401 unauthenticated; 404 if the current user has no favorite for that song.

## Playlists

### GET `/api/playlists`

- **Auth header:** Required.
- **Request JSON:** None.
- **Success (200):** `data` is the current user's playlist array. Each object includes `id`, `name`, `description`, `songs_count`, `created_at`, and `updated_at`.

```json
{
  "message": "Playlists retrieved successfully.",
  "data": [
    {
      "id": 3,
      "name": "Practice Mix",
      "description": null,
      "songs_count": 2,
      "created_at": "2026-12-15T06:00:00.000000Z",
      "updated_at": "2026-12-15T06:00:00.000000Z"
    }
  ]
}
```

- **Errors:** 401 unauthenticated.

### POST `/api/playlists`

- **Auth header:** Required.
- **Request JSON:** `name` is required, maximum 100 characters; `description` is optional, maximum 255 characters.

```json
{"name":"Practice Mix","description":"Songs to practice."}
```

- **Success (201):** `data` is the created playlist resource with `songs_count: 0`.
- **Errors:** 401 unauthenticated; 422 invalid or missing name/description.

Example success response:

```json
{
  "message": "Playlist created successfully.",
  "data": {
    "id": 3,
    "name": "Practice Mix",
    "description": "Songs to practice.",
    "songs_count": 0,
    "created_at": "2026-12-15T06:00:00.000000Z",
    "updated_at": "2026-12-15T06:00:00.000000Z"
  }
}
```

### GET `/api/playlists/{playlist}`

- **Auth header:** Required.
- **Request JSON:** None.
- **Success (200):** `data` contains the playlist and its songs ordered by pivot `position`. Song objects include `position`.

```json
{
  "message": "Playlist retrieved successfully.",
  "data": {
    "id": 3,
    "name": "Practice Mix",
    "description": null,
    "songs_count": 1,
    "songs": [
      {
        "id": 15,
        "lrclib_id": 12345,
        "track_name": "Demo Track",
        "artist_name": "Demo Artist",
        "album_name": "Demo Album",
        "duration": 180,
        "instrumental": false,
        "position": 0
      }
    ],
    "created_at": "2026-12-15T06:00:00.000000Z",
    "updated_at": "2026-12-15T06:00:00.000000Z"
  }
}
```

- **Errors:** 401 unauthenticated; 403 playlist belongs to another user; 404 playlist not found.

### PUT or PATCH `/api/playlists/{playlist}`

- **Auth header:** Required.
- **Request JSON:** Send `name`, `description`, or both. Empty update bodies are invalid.

```json
{"name":"Evening Practice"}
```

- **Success (200):**

```json
{
  "message": "Playlist updated successfully.",
  "data": {
    "id": 3,
    "name": "Evening Practice",
    "description": "Songs to practice.",
    "songs_count": 0,
    "created_at": "2026-12-15T06:00:00.000000Z",
    "updated_at": "2026-12-15T06:01:00.000000Z"
  }
}
```

- **Errors:** 401 unauthenticated; 403 playlist belongs to another user; 404 playlist not found; 422 invalid or empty update.

### DELETE `/api/playlists/{playlist}`

- **Auth header:** Required.
- **Request JSON:** None.
- **Success (200):**

```json
{"message":"Playlist deleted successfully.","data":null}
```

- **Errors:** 401 unauthenticated; 403 playlist belongs to another user; 404 playlist not found.

### POST `/api/playlists/{playlist}/songs`

- **Auth header:** Required.
- **Request JSON:** Send exactly one local or LRCLIB ID:

```json
{"song_id":15}
```

or

```json
{"lrclib_id":12345}
```

- **Success (201):** `data` is the playlist with its songs ordered by position. The new song is appended.

```json
{
  "message": "Song added to playlist.",
  "data": {
    "id": 3,
    "name": "Practice Mix",
    "description": null,
    "songs_count": 1,
    "songs": [
      {
        "id": 15,
        "lrclib_id": 12345,
        "track_name": "Demo Track",
        "artist_name": "Demo Artist",
        "album_name": "Demo Album",
        "duration": 180,
        "instrumental": false,
        "position": 0
      }
    ],
    "created_at": "2026-12-15T06:00:00.000000Z",
    "updated_at": "2026-12-15T06:00:00.000000Z"
  }
}
```

- **Errors:** 401 unauthenticated; 403 playlist belongs to another user; 422 invalid identifier or duplicate song; 404 playlist/song not found; 502 LRCLIB unavailable.

Duplicate response:

```json
{
  "message": "This song is already in the playlist.",
  "errors": {
    "song_id": ["This song is already in the playlist."]
  }
}
```

### DELETE `/api/playlists/{playlist}/songs/{song}`

- **Auth header:** Required.
- **Request JSON:** None. `{song}` is the local song ID.
- **Success (200):**

```json
{"message":"Song removed from playlist.","data":null}
```

- **Errors:** 401 unauthenticated; 403 playlist belongs to another user; 404 playlist or song membership not found.

## History

### GET `/api/history`

- **Auth header:** Required.
- **Request JSON:** None.
- **Success (200):** `data` is up to 30 unique songs, ordered newest first. Each song appears once with its latest action.

```json
{
  "message": "History retrieved successfully.",
  "data": [
    {
      "id": 9,
      "action": "practiced",
      "song": {
        "id": 15,
        "lrclib_id": 12345,
        "track_name": "Demo Track",
        "artist_name": "Demo Artist",
        "album_name": "Demo Album",
        "duration": 180,
        "instrumental": false
      },
      "created_at": "2026-12-15T06:00:00.000000Z"
    }
  ]
}
```

- **Errors:** 401 unauthenticated.

### POST `/api/history`

- **Auth header:** Required.
- **Request JSON:** Send exactly one song identifier and an action of `viewed` or `practiced`.

```json
{"song_id":15,"action":"viewed"}
```

or

```json
{"lrclib_id":12345,"action":"practiced"}
```

- **Success (201):** A new history resource under `data`.

```json
{
  "message": "History recorded successfully.",
  "data": {
    "id": 9,
    "action": "viewed",
    "song": {
      "id": 15,
      "lrclib_id": 12345,
      "track_name": "Demo Track",
      "artist_name": "Demo Artist",
      "album_name": "Demo Album",
      "duration": 180,
      "instrumental": false
    },
    "created_at": "2026-12-15T06:00:00.000000Z"
  }
}
```

- **Duplicate within five minutes (200):** Returns the existing history resource and does not insert another row.
- **Errors:** 401 unauthenticated; 422 invalid ID/action; 404 LRCLIB song not found; 502 provider unavailable.

### DELETE `/api/history`

- **Auth header:** Required.
- **Request JSON:** None.
- **Success (200):**

```json
{
  "message": "History cleared successfully.",
  "data": {"deleted_count": 3}
}
```

- **Errors:** 401 unauthenticated.

## Dashboard

### GET `/api/dashboard`

- **Auth header:** Required.
- **Request JSON:** None.
- **Success (200):** Returns the current user's name, favorite/playlist counts, five latest unique history songs, and three latest favorites and playlists.

```json
{
  "message": "Dashboard retrieved successfully.",
  "data": {
    "user_name": "Jane Doe",
    "counts": {"favorites": 4, "playlists": 2},
    "recent_history": [],
    "latest_favorites": [],
    "latest_playlists": []
  }
}
```

- **Errors:** 401 unauthenticated.
