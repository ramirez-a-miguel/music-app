# Local Sounddeck

Local Sounddeck is a Spotify and Apple Music inspired web player for local audio files. It is built with Next.js, Tailwind CSS, and shadcn/ui-style components, and it keeps playback private by using browser-selected files instead of uploading music anywhere.

## Features

- Import individual audio files or an entire local folder.
- Drag and drop audio files directly onto the app.
- Play, pause, seek, skip forward, skip backward, shuffle, repeat all, and repeat one.
- Search by track title, artist, album, or filename.
- Queue view with upcoming tracks.
- Responsive layout with a desktop sidebar and compact bottom player.
- Browser Media Session metadata for the current track where supported.
- Object URL cleanup when tracks are removed, cleared, or the app unmounts.

## Tech Stack

- **Next.js App Router** for the application shell and routing.
- **React client components** for playback state and browser audio APIs.
- **Tailwind CSS** for utility-first styling and responsive layout.
- **shadcn/ui conventions** for local, owned UI primitives in `src/components/ui`.
- **Lucide React** for iconography.

## Getting Started

Install dependencies:

```bash
npm install
```

Run the development server:

```bash
npm run dev
```

Open the local URL printed by Next.js, usually `http://localhost:3000`.

Build for production:

```bash
npm run build
```

Start the production server:

```bash
npm run start
```

## Using The Player

1. Click **Import** or **Add files** to select one or more audio files.
2. Click **Add folder** to select a folder of music. Browser support varies, but Chromium-based browsers support folder selection through `webkitdirectory`.
3. Use the search field to filter the library.
4. Click a track row to play it.
5. Use the bottom player or now-playing panel for transport controls, shuffle, repeat, seeking, and volume.

The app does not upload or persist music files. Your library exists in memory for the current browser session.

## Architecture

```text
src/
  app/
    globals.css          Tailwind layers, design tokens, app-specific utilities.
    layout.tsx           Root HTML shell, font setup, and metadata.
    page.tsx             Server component entry that renders the player.
  components/
    music-app.tsx        Main client component and local playback engine.
    ui/                  shadcn/ui-style primitives owned by this codebase.
  lib/
    utils.ts             Shared `cn()` helper for class merging.
```

### Application Flow

`src/app/page.tsx` renders `MusicApp`, which is marked with `"use client"` because it depends on browser-only APIs: `HTMLAudioElement`, `File`, `FileList`, object URLs, drag/drop events, and `navigator.mediaSession`.

`MusicApp` owns the complete playback model:

- `tracks`: the imported local library.
- `currentIndex`: the active track.
- `isPlaying`: transport state.
- `progress`: current playback time.
- `volume` and `isMuted`: audio output state.
- `shuffle` and `repeatMode`: queue behavior.
- `query`: library filtering.

When files are imported, `createTrack()` derives display metadata from the filename and folder path. For example, `Artist - Song.mp3` becomes artist `Artist` and title `Song`. If the filename does not match that pattern, the app uses `Local Library` as the artist and the filename as the title.

Each local file receives a temporary object URL through `URL.createObjectURL(file)`. The audio element plays that URL directly. The app revokes object URLs when a track is removed, the library is cleared, or the component unmounts.

### UI Structure

The interface is split into four major regions:

- **Sidebar**: library navigation, import actions, and collection stats.
- **Main library view**: search, current album art, now-playing controls, and the track table.
- **Right rail**: queue preview and playback mode summary on wide screens.
- **Bottom player**: persistent transport controls and progress bar.

The reusable UI primitives in `src/components/ui` follow shadcn/ui ownership conventions: they are source files in the repo, not opaque package components. This keeps styling and behavior easy to adjust.

### Styling

Tailwind is configured in `tailwind.config.ts`, with shadcn-compatible CSS variables in `src/app/globals.css`. The palette intentionally mixes green, teal, violet, rose, amber, and neutral surfaces so the app feels like a hybrid music product rather than a single-brand clone.

### Browser Limitations

Web apps cannot scan arbitrary local folders without the user choosing files or granting access. This app uses file inputs, folder input support, and drag/drop so playback stays simple and private.

Some metadata embedded inside audio files, such as ID3 album art, is not parsed yet. The app currently derives display metadata from filenames and folder names.

## Future Enhancements

- Parse ID3 tags and embedded artwork.
- Persist playlists and library metadata in IndexedDB.
- Add favorite tracks and custom playlists.
- Add keyboard shortcuts.
- Add waveform previews or loudness normalization.
- Add an optional file-system-access mode for browsers that support persistent directory handles.
