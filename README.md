# LyriSync

LyriSync is a lyrics and karaoke practice app built for the Integrative Programming and Technologies 2 finals project. Users can discover songs, read lyrics, practice karaoke against timed lyrics, save favorites, organize playlists, and review their listening/practice history.

## Features

- Token-based registration and login with persistent mobile sessions.
- Search LRCLIB through the Laravel backend and cache selected song/lyric data locally.
- Read plain and timestamp-synced lyrics.
- Timer-based karaoke with line highlighting, seeking, and adjustable lyric size.
- Favorites, ordered playlists, history, dashboard, and editable profile.
- Postman collection and API reference for endpoint testing.

## Tech stack

| Layer | Technologies |
|---|---|
| Backend | PHP 8.2, Laravel 12, Laravel Sanctum, Laravel HTTP Client |
| Database | MySQL through XAMPP |
| Mobile | React Native, Expo, TypeScript, Expo Router, Context API |
| Mobile persistence/networking | Expo SecureStore, Fetch API |
| Lyrics provider | LRCLIB |

## Repository structure

```text
LyriSync/
├── README.md
├── .gitignore
├── lyrics-backend/
│   ├── app/                 # API controllers, requests, resources, models, services
│   ├── database/            # Migrations, factories, seeders
│   ├── routes/api.php
│   └── docs/
│       ├── API.md
│       └── LyriSync.postman_collection.json
└── lyrics-mobile/
    ├── app/                 # Expo Router screens and layouts
    ├── src/                 # API client, context, components, hooks, types, utilities
    ├── app.json
    └── eas.json
```

## Backend setup (Windows/XAMPP)

1. Start **MySQL** in the XAMPP Control Panel. Create a database named `lyrisync_db` in phpMyAdmin.
2. Open PowerShell in `lyrics-backend`:

   ```powershell
   cd C:\path\to\LyriSync\lyrics-backend
   composer install
   Copy-Item .env.example .env
   ```

3. Check `.env` contains the local XAMPP values:

   ```dotenv
   DB_CONNECTION=mysql
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_DATABASE=lyrisync_db
   DB_USERNAME=root
   DB_PASSWORD=
   LRCLIB_BASE_URL=https://lrclib.net
   ```

4. Generate the application key, build the schema, and load demo data:

   ```powershell
   php artisan key:generate
   php artisan migrate --seed
   ```

   For a fresh demo database, use `php artisan migrate:fresh --seed`. **This drops and recreates all tables**, so do not use it if you need to keep existing data.

5. Start Laravel so the phone can reach the PC:

   ```powershell
   php artisan serve --host=0.0.0.0 --port=8000
   ```

6. Confirm `http://<PC_IP>:8000/api/ping` responds with `{"message":"LyriSync API is running"}`. Use the PC's current IPv4 address from `ipconfig`, and allow inbound TCP port 8000 through Windows Firewall if needed.

### Seed account

`DatabaseSeeder` creates:

- Email: `test@lyrisync.com`
- Password: `password123`
- Two sample songs and one sample playlist

Use the seed account for demoing login without creating a new account. For the register demo, use a unique email address.

## Mobile setup (Expo Go)

1. Find the PC's IPv4 address with `ipconfig`. The phone and PC must be reachable on the same Wi-Fi/LAN.
2. Open a second PowerShell window:

   ```powershell
   cd C:\path\to\LyriSync\lyrics-mobile
   npm install
   Copy-Item .env.example .env
   ```

3. Set the private, ignored `.env` file to the PC's actual address:

   ```dotenv
   EXPO_PUBLIC_API_URL=http://<PC_IP>:8000/api
   ```

   Example format: `http://192.168.1.39:8000/api`. Never use `localhost` for a physical phone: it would point to the phone itself. If the PC's IP changes, update this value and restart Expo.

4. Start Expo with a clean Metro cache and scan the QR code in Expo Go:

   ```powershell
   npx expo start -c
   ```

## API reference

Detailed request/response examples and validation/provider errors are in [lyrics-backend/docs/API.md](lyrics-backend/docs/API.md). Import [lyrics-backend/docs/LyriSync.postman_collection.json](lyrics-backend/docs/LyriSync.postman_collection.json) into Postman; set `base_url` to the PC's API address and run **Login (saves token)** before protected requests.

| Method | URL | Auth | Purpose |
|---|---|---:|---|
| GET | `/api/ping` | No | Check API availability |
| POST | `/api/register` | No | Create an account and token |
| POST | `/api/login` | No | Sign in and issue a token |
| POST | `/api/logout` | Yes | Revoke the current token |
| GET | `/api/user` | Yes | Get the authenticated user |
| PUT | `/api/profile` | Yes | Update profile |
| GET | `/api/songs/search?q={query}` | Yes | Search LRCLIB via Laravel |
| GET | `/api/songs/{lrclibId}` | Yes | Load/cache song lyrics |
| GET, POST | `/api/favorites` | Yes | List/add favorites |
| DELETE | `/api/favorites/{song}` | Yes | Remove favorite |
| GET, POST | `/api/playlists` | Yes | List/create playlists |
| GET, PUT, PATCH, DELETE | `/api/playlists/{playlist}` | Yes | View/update/delete playlist |
| POST | `/api/playlists/{playlist}/songs` | Yes | Add song to playlist |
| DELETE | `/api/playlists/{playlist}/songs/{song}` | Yes | Remove song from playlist |
| GET, POST, DELETE | `/api/history` | Yes | List, record, or clear history |
| GET | `/api/dashboard` | Yes | Load dashboard summaries |

## LRCLIB and karaoke limitation

LRCLIB provides song metadata, lyrics, and timestamps; it does **not** provide audio. LyriSync karaoke advances lyrics using a timer. The user must start their own music separately, so synchronization depends on starting the timer and audio together.

## Demo and defense materials

- [EAS APK build profile](lyrics-mobile/eas.json)

## Android APK with EAS Build

Install and sign in to EAS from `lyrics-mobile`:

```powershell
npm install -g eas-cli
cd C:\path\to\LyriSync\lyrics-mobile
eas login
eas build -p android --profile preview
```

Before building, set the EAS project environment variable `EXPO_PUBLIC_API_URL` for the `preview` environment to `http://<PC_IP>:8000/api` (or configure it in the EAS project environment settings). A built APK embeds the URL used at build time. The phone must still be able to reach that PC address and port; if the PC's IP changes, update the EAS variable and rebuild the APK. For Expo Go development, update the local `.env` and restart with `npx expo start -c`.

The preview profile is configured to create an installable APK for internal testing/demo use. A production deployment should use a stable, secured API host rather than a changing local PC address.
