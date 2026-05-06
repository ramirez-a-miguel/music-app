"use client";

import {
  Album,
  AudioLines,
  Disc3,
  FolderOpen,
  Heart,
  Library,
  ListMusic,
  Pause,
  Play,
  Plus,
  Repeat,
  Repeat1,
  Search,
  Shuffle,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
} from "lucide-react";
import * as React from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

type RepeatMode = "off" | "one" | "all";

type Track = {
  id: string;
  title: string;
  artist: string;
  album: string;
  file: File;
  url: string;
  duration: number;
  addedAt: number;
};

const AUDIO_TYPES = new Set(["audio/mpeg", "audio/mp4", "audio/wav", "audio/ogg", "audio/flac", "audio/aac"]);
const AUDIO_EXTENSIONS = new Set(["aac", "aiff", "alac", "flac", "m4a", "mp3", "ogg", "opus", "wav"]);

function createTrackId(file: File) {
  return `${file.name}-${file.size}-${file.lastModified}`;
}

function createTrack(file: File): Track {
  const cleanName = file.name.replace(/\.[^/.]+$/, "");
  const [artistPart, titlePart] = cleanName.includes(" - ")
    ? cleanName.split(" - ", 2)
    : ["Local Library", cleanName];

  return {
    id: createTrackId(file),
    title: titlePart?.trim() || cleanName,
    artist: artistPart?.trim() || "Unknown Artist",
    album: file.webkitRelativePath?.split("/").at(-2) || "Local Files",
    file,
    url: URL.createObjectURL(file),
    duration: 0,
    addedAt: Date.now(),
  };
}

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds <= 0) {
    return "0:00";
  }

  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.floor(seconds % 60)
    .toString()
    .padStart(2, "0");

  return `${minutes}:${remainingSeconds}`;
}

function isAudioFile(file: File) {
  const extension = file.name.split(".").pop()?.toLowerCase();
  return (
    file.type.startsWith("audio/") ||
    AUDIO_TYPES.has(file.type) ||
    Boolean(extension && AUDIO_EXTENSIONS.has(extension))
  );
}

function getArtworkTone(seed: string) {
  const tones = [
    "from-emerald-400 via-cyan-500 to-indigo-500",
    "from-rose-400 via-orange-400 to-amber-300",
    "from-sky-400 via-violet-500 to-fuchsia-500",
    "from-lime-300 via-teal-400 to-blue-500",
    "from-red-400 via-pink-500 to-purple-500",
    "from-yellow-300 via-green-400 to-cyan-500",
  ];

  const index = [...seed].reduce((total, char) => total + char.charCodeAt(0), 0) % tones.length;
  return tones[index];
}

function AlbumArtwork({
  track,
  className,
}: {
  track?: Track;
  className?: string;
}) {
  const initials =
    track?.title
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word[0]?.toUpperCase())
      .join("") || "LS";

  return (
    <div
      className={cn(
        "grid aspect-square place-items-center overflow-hidden rounded-lg border border-white/10 bg-gradient-to-br shadow-2xl shadow-black/30",
        getArtworkTone(track?.id || "local-sounddeck"),
        className,
      )}
    >
      <div className="grid h-[72%] w-[72%] place-items-center rounded-full border border-white/30 bg-black/20 backdrop-blur-sm">
        <span className="text-4xl font-black tracking-normal text-white drop-shadow-lg md:text-6xl">
          {initials}
        </span>
      </div>
    </div>
  );
}

export function MusicApp() {
  const audioRef = React.useRef<HTMLAudioElement>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const folderInputRef = React.useRef<HTMLInputElement>(null);
  const tracksRef = React.useRef<Track[]>([]);
  const [tracks, setTracks] = React.useState<Track[]>([]);
  const [currentIndex, setCurrentIndex] = React.useState(0);
  const [isPlaying, setIsPlaying] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [progress, setProgress] = React.useState(0);
  const [volume, setVolume] = React.useState(0.85);
  const [isMuted, setIsMuted] = React.useState(false);
  const [shuffle, setShuffle] = React.useState(false);
  const [repeatMode, setRepeatMode] = React.useState<RepeatMode>("all");
  const [isDragging, setIsDragging] = React.useState(false);

  const currentTrack = tracks[currentIndex];
  const filteredTracks = React.useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    if (!normalizedQuery) {
      return tracks;
    }

    return tracks.filter((track) =>
      [track.title, track.artist, track.album]
        .join(" ")
        .toLowerCase()
        .includes(normalizedQuery),
    );
  }, [query, tracks]);

  const knownDuration = tracks.reduce((total, track) => total + track.duration, 0);
  const artists = new Set(tracks.map((track) => track.artist)).size;
  const albums = new Set(tracks.map((track) => track.album)).size;

  React.useEffect(() => {
    folderInputRef.current?.setAttribute("webkitdirectory", "");
    folderInputRef.current?.setAttribute("directory", "");
  }, []);

  React.useEffect(() => {
    tracksRef.current = tracks;
  }, [tracks]);

  React.useEffect(() => {
    return () => {
      tracksRef.current.forEach((track) => URL.revokeObjectURL(track.url));
    };
  }, []);

  React.useEffect(() => {
    const audio = audioRef.current;
    if (!audio) {
      return;
    }

    audio.volume = volume;
    audio.muted = isMuted;
  }, [isMuted, volume]);

  React.useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !currentTrack) {
      return;
    }

    if (isPlaying) {
      audio.play().catch(() => setIsPlaying(false));
    }
  }, [currentTrack, isPlaying]);

  React.useEffect(() => {
    if (!("mediaSession" in navigator) || !currentTrack) {
      return;
    }

    navigator.mediaSession.metadata = new MediaMetadata({
      title: currentTrack.title,
      artist: currentTrack.artist,
      album: currentTrack.album,
    });
  }, [currentTrack]);

  const addFiles = React.useCallback((fileList: FileList | File[]) => {
    const incomingFiles = Array.from(fileList).filter(isAudioFile);

    if (incomingFiles.length === 0) {
      return;
    }

    setTracks((existingTracks) => {
      const existingIds = new Set(existingTracks.map((track) => track.id));
      const newTracks = incomingFiles
        .filter((file) => !existingIds.has(createTrackId(file)))
        .map(createTrack);

      return [...existingTracks, ...newTracks];
    });
  }, []);

  const playTrack = React.useCallback((trackId: string) => {
    const nextIndex = tracks.findIndex((track) => track.id === trackId);
    if (nextIndex >= 0) {
      setCurrentIndex(nextIndex);
      setIsPlaying(true);
    }
  }, [tracks]);

  const playNext = React.useCallback(() => {
    if (tracks.length === 0) {
      return;
    }

    if (shuffle && tracks.length > 1) {
      let randomIndex = currentIndex;
      while (randomIndex === currentIndex) {
        randomIndex = Math.floor(Math.random() * tracks.length);
      }
      setCurrentIndex(randomIndex);
      setIsPlaying(true);
      return;
    }

    if (currentIndex < tracks.length - 1) {
      setCurrentIndex((index) => index + 1);
      setIsPlaying(true);
      return;
    }

    if (repeatMode === "all") {
      setCurrentIndex(0);
      setIsPlaying(true);
      return;
    }

    setIsPlaying(false);
  }, [currentIndex, repeatMode, shuffle, tracks.length]);

  const playPrevious = React.useCallback(() => {
    if (tracks.length === 0) {
      return;
    }

    const audio = audioRef.current;
    if (audio && audio.currentTime > 3) {
      audio.currentTime = 0;
      return;
    }

    setCurrentIndex((index) => (index === 0 ? tracks.length - 1 : index - 1));
    setIsPlaying(true);
  }, [tracks.length]);

  const removeTrack = React.useCallback((trackId: string) => {
    setTracks((existingTracks) => {
      const removedIndex = existingTracks.findIndex((track) => track.id === trackId);
      const removedTrack = existingTracks[removedIndex];

      if (removedTrack) {
        URL.revokeObjectURL(removedTrack.url);
      }

      const nextTracks = existingTracks.filter((track) => track.id !== trackId);
      setCurrentIndex((index) => {
        if (nextTracks.length === 0) {
          return 0;
        }

        if (removedIndex < index) {
          return Math.max(0, index - 1);
        }

        return Math.min(index, nextTracks.length - 1);
      });

      if (nextTracks.length === 0) {
        setIsPlaying(false);
      }

      return nextTracks;
    });
  }, []);

  const clearLibrary = React.useCallback(() => {
    setTracks((existingTracks) => {
      existingTracks.forEach((track) => URL.revokeObjectURL(track.url));
      return [];
    });
    setCurrentIndex(0);
    setIsPlaying(false);
    setProgress(0);
  }, []);

  const cycleRepeat = React.useCallback(() => {
    setRepeatMode((mode) => {
      if (mode === "off") return "all";
      if (mode === "all") return "one";
      return "off";
    });
  }, []);

  const handleEnded = React.useCallback(() => {
    if (repeatMode === "one" && audioRef.current) {
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(() => setIsPlaying(false));
      return;
    }

    playNext();
  }, [playNext, repeatMode]);

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    addFiles(event.dataTransfer.files);
  };

  const activeRepeatIcon =
    repeatMode === "one" ? <Repeat1 /> : <Repeat className={repeatMode === "off" ? "opacity-55" : ""} />;

  return (
    <main
      className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(20,184,166,0.18),_transparent_32rem),linear-gradient(135deg,_hsl(222_25%_7%)_0%,_hsl(230_24%_8%)_48%,_hsl(218_22%_6%)_100%)]"
      onDragOver={(event) => {
        event.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
    >
      <input
        ref={fileInputRef}
        className="hidden"
        type="file"
        accept="audio/*"
        multiple
        onChange={(event) => {
          if (event.target.files) {
            addFiles(event.target.files);
          }
          event.currentTarget.value = "";
        }}
      />
      <input
        ref={folderInputRef}
        className="hidden"
        type="file"
        accept="audio/*"
        multiple
        onChange={(event) => {
          if (event.target.files) {
            addFiles(event.target.files);
          }
          event.currentTarget.value = "";
        }}
      />

      <div
        className={cn(
          "mx-auto grid min-h-screen w-full max-w-[1720px] grid-rows-[auto_1fr_auto] gap-4 p-3 transition md:grid-cols-[280px_1fr] md:grid-rows-[1fr_auto] md:p-4",
          isDragging && "ring-2 ring-primary",
        )}
      >
        <aside className="hidden rounded-lg border border-white/10 bg-black/25 p-4 backdrop-blur-xl md:block">
          <div className="mb-6 flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-lg bg-primary text-primary-foreground">
              <AudioLines className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-normal">Local Sounddeck</h1>
              <p className="text-xs text-muted-foreground">Private local playback</p>
            </div>
          </div>

          <nav className="space-y-1">
            {[
              ["Library", Library],
              ["Albums", Album],
              ["Queue", ListMusic],
              ["Mix", SlidersHorizontal],
            ].map(([label, Icon]) => (
              <button
                key={label as string}
                className="flex h-10 w-full items-center gap-3 rounded-md px-3 text-sm font-medium text-muted-foreground transition hover:bg-white/10 hover:text-foreground"
              >
                <Icon className="h-4 w-4" />
                {label as string}
              </button>
            ))}
          </nav>

          <Separator className="my-6 bg-white/10" />

          <div className="grid gap-3">
            <Button className="justify-start" onClick={() => fileInputRef.current?.click()}>
              <Plus />
              Add files
            </Button>
            <Button
              className="justify-start"
              variant="secondary"
              onClick={() => folderInputRef.current?.click()}
            >
              <FolderOpen />
              Add folder
            </Button>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3">
            <Card className="border-white/10 bg-white/[0.04]">
              <CardHeader className="p-3">
                <CardDescription>Tracks</CardDescription>
                <CardTitle className="text-xl">{tracks.length}</CardTitle>
              </CardHeader>
            </Card>
            <Card className="border-white/10 bg-white/[0.04]">
              <CardHeader className="p-3">
                <CardDescription>Artists</CardDescription>
                <CardTitle className="text-xl">{artists}</CardTitle>
              </CardHeader>
            </Card>
            <Card className="border-white/10 bg-white/[0.04]">
              <CardHeader className="p-3">
                <CardDescription>Albums</CardDescription>
                <CardTitle className="text-xl">{albums}</CardTitle>
              </CardHeader>
            </Card>
            <Card className="border-white/10 bg-white/[0.04]">
              <CardHeader className="p-3">
                <CardDescription>Time</CardDescription>
                <CardTitle className="text-xl">{formatTime(knownDuration)}</CardTitle>
              </CardHeader>
            </Card>
          </div>
        </aside>

        <section className="grid min-h-[calc(100vh-8rem)] gap-4 overflow-hidden md:min-h-0 md:grid-cols-[minmax(0,1fr)_360px]">
          <div className="flex min-h-0 flex-col rounded-lg border border-white/10 bg-black/20 backdrop-blur-xl">
            <header className="flex flex-col gap-3 border-b border-white/10 p-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <Badge variant="secondary" className="mb-2 border-white/10 bg-white/10">
                  Hybrid music player
                </Badge>
                <h2 className="text-2xl font-bold tracking-normal md:text-4xl">Your local library</h2>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="relative min-w-0 sm:w-72">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    className="border-white/10 bg-white/[0.06] pl-9"
                    placeholder="Search tracks, artists, albums"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                  />
                </div>
                <Button variant="secondary" onClick={() => fileInputRef.current?.click()}>
                  <Upload />
                  Import
                </Button>
              </div>
            </header>

            <div className="grid gap-4 p-4 lg:grid-cols-[minmax(18rem,24rem)_1fr]">
              <AlbumArtwork track={currentTrack} className="mx-auto w-full max-w-sm" />

              <Card className="border-white/10 bg-white/[0.04]">
                <CardHeader>
                  <CardDescription>Now playing</CardDescription>
                  <CardTitle className="line-clamp-2 text-3xl md:text-5xl">
                    {currentTrack?.title || "No track selected"}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-5">
                  <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                    <span>{currentTrack?.artist || "Add local audio to begin"}</span>
                    {currentTrack && (
                      <>
                        <span aria-hidden="true">/</span>
                        <span>{currentTrack.album}</span>
                      </>
                    )}
                  </div>

                  <div className="space-y-2">
                    <input
                      className="player-range h-2 w-full cursor-pointer"
                      type="range"
                      min={0}
                      max={currentTrack?.duration || 0}
                      step={0.1}
                      value={progress}
                      onChange={(event) => {
                        const nextTime = Number(event.target.value);
                        setProgress(nextTime);
                        if (audioRef.current) {
                          audioRef.current.currentTime = nextTime;
                        }
                      }}
                    />
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>{formatTime(progress)}</span>
                      <span>{formatTime(currentTrack?.duration || 0)}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-center gap-2">
                    <Button
                      aria-label="Shuffle"
                      size="icon"
                      variant={shuffle ? "default" : "ghost"}
                      onClick={() => setShuffle((value) => !value)}
                    >
                      <Shuffle />
                    </Button>
                    <Button aria-label="Previous track" size="icon" variant="ghost" onClick={playPrevious}>
                      <SkipBack />
                    </Button>
                    <Button
                      aria-label={isPlaying ? "Pause" : "Play"}
                      className="h-14 w-14 rounded-full"
                      disabled={!currentTrack}
                      size="icon"
                      onClick={() => setIsPlaying((value) => !value)}
                    >
                      {isPlaying ? <Pause className="h-6 w-6" /> : <Play className="h-6 w-6 translate-x-0.5" />}
                    </Button>
                    <Button aria-label="Next track" size="icon" variant="ghost" onClick={playNext}>
                      <SkipForward />
                    </Button>
                    <Button
                      aria-label="Repeat mode"
                      size="icon"
                      variant={repeatMode === "off" ? "ghost" : "default"}
                      onClick={cycleRepeat}
                    >
                      {activeRepeatIcon}
                    </Button>
                  </div>

                  <div className="flex items-center gap-3">
                    <Button
                      aria-label={isMuted ? "Unmute" : "Mute"}
                      size="icon"
                      variant="ghost"
                      onClick={() => setIsMuted((value) => !value)}
                    >
                      {isMuted ? <VolumeX /> : <Volume2 />}
                    </Button>
                    <input
                      className="player-range h-2 w-full cursor-pointer"
                      type="range"
                      min={0}
                      max={1}
                      step={0.01}
                      value={volume}
                      onChange={(event) => setVolume(Number(event.target.value))}
                    />
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="min-h-0 flex-1 overflow-hidden px-4 pb-4">
              <div className="library-scrollbar h-full overflow-auto rounded-lg border border-white/10">
                {filteredTracks.length > 0 ? (
                  <div className="min-w-[720px]">
                    <div className="grid grid-cols-[3rem_1fr_12rem_10rem_7rem_3rem] border-b border-white/10 px-4 py-3 text-xs font-semibold uppercase tracking-normal text-muted-foreground">
                      <span>#</span>
                      <span>Title</span>
                      <span>Artist</span>
                      <span>Album</span>
                      <span>Length</span>
                      <span />
                    </div>
                    {filteredTracks.map((track) => {
                      const globalIndex = tracks.findIndex((item) => item.id === track.id);
                      const active = currentTrack?.id === track.id;

                      return (
                        <div
                          key={track.id}
                          className={cn(
                            "grid grid-cols-[3rem_1fr_12rem_10rem_7rem_3rem] items-center px-4 py-3 text-sm transition hover:bg-white/[0.06]",
                            active && "bg-primary/10 text-primary",
                          )}
                        >
                          <button
                            className="grid h-8 w-8 place-items-center rounded-md text-muted-foreground hover:bg-white/10 hover:text-foreground"
                            onClick={() => playTrack(track.id)}
                            aria-label={`Play ${track.title}`}
                          >
                            {active && isPlaying ? <AudioLines className="h-4 w-4" /> : globalIndex + 1}
                          </button>
                          <button
                            className="min-w-0 text-left"
                            onClick={() => playTrack(track.id)}
                          >
                            <span className="block truncate font-medium">{track.title}</span>
                            <span className="block truncate text-xs text-muted-foreground">
                              {track.file.name}
                            </span>
                          </button>
                          <span className="truncate text-muted-foreground">{track.artist}</span>
                          <span className="truncate text-muted-foreground">{track.album}</span>
                          <span className="text-muted-foreground">{formatTime(track.duration)}</span>
                          <Button
                            aria-label={`Remove ${track.title}`}
                            size="icon"
                            variant="ghost"
                            onClick={() => removeTrack(track.id)}
                          >
                            <Trash2 />
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="grid min-h-[18rem] place-items-center p-8 text-center">
                    <div>
                      <Disc3 className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
                      <h3 className="text-xl font-semibold tracking-normal">Drop music here</h3>
                      <p className="mt-2 max-w-sm text-sm text-muted-foreground">
                        Choose audio files or a folder to build a private browser-only library.
                      </p>
                      <div className="mt-5 flex justify-center gap-2">
                        <Button onClick={() => fileInputRef.current?.click()}>
                          <Plus />
                          Files
                        </Button>
                        <Button variant="secondary" onClick={() => folderInputRef.current?.click()}>
                          <FolderOpen />
                          Folder
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          <aside className="hidden min-h-0 flex-col gap-4 lg:flex">
            <Card className="border-white/10 bg-black/25 backdrop-blur-xl">
              <CardHeader>
                <CardDescription>Up next</CardDescription>
                <CardTitle className="text-2xl">Queue</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {tracks.slice(currentIndex + 1, currentIndex + 6).map((track) => (
                  <button
                    key={track.id}
                    className="flex w-full items-center gap-3 rounded-md p-2 text-left transition hover:bg-white/[0.06]"
                    onClick={() => playTrack(track.id)}
                  >
                    <AlbumArtwork track={track} className="h-12 w-12 shrink-0 rounded-md" />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{track.title}</span>
                      <span className="block truncate text-xs text-muted-foreground">{track.artist}</span>
                    </span>
                  </button>
                ))}
                {tracks.length === 0 && (
                  <p className="text-sm text-muted-foreground">Your queue will appear after import.</p>
                )}
              </CardContent>
            </Card>

            <Card className="border-white/10 bg-black/25 backdrop-blur-xl">
              <CardHeader>
                <CardDescription>Collection</CardDescription>
                <CardTitle className="text-2xl">Made local</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-3 text-sm">
                <div className="flex items-center justify-between rounded-md bg-white/[0.05] p-3">
                  <span className="flex items-center gap-2 text-muted-foreground">
                    <Heart className="h-4 w-4" />
                    Favorites
                  </span>
                  <span>Ready</span>
                </div>
                <div className="flex items-center justify-between rounded-md bg-white/[0.05] p-3">
                  <span className="flex items-center gap-2 text-muted-foreground">
                    <Shuffle className="h-4 w-4" />
                    Shuffle
                  </span>
                  <span>{shuffle ? "On" : "Off"}</span>
                </div>
                <div className="flex items-center justify-between rounded-md bg-white/[0.05] p-3">
                  <span className="flex items-center gap-2 text-muted-foreground">
                    <Repeat className="h-4 w-4" />
                    Repeat
                  </span>
                  <span className="capitalize">{repeatMode}</span>
                </div>
                <Button
                  className="mt-2"
                  variant="outline"
                  disabled={tracks.length === 0}
                  onClick={clearLibrary}
                >
                  <Trash2 />
                  Clear library
                </Button>
              </CardContent>
            </Card>
          </aside>
        </section>

        <div className="rounded-lg border border-white/10 bg-black/45 p-3 backdrop-blur-xl md:col-span-2">
          <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(20rem,36rem)_minmax(12rem,1fr)] md:items-center">
            <div className="flex min-w-0 items-center gap-3">
              <AlbumArtwork track={currentTrack} className="h-14 w-14 shrink-0 rounded-md" />
              <div className="min-w-0">
                <p className="truncate font-medium">{currentTrack?.title || "Local Sounddeck"}</p>
                <p className="truncate text-sm text-muted-foreground">
                  {currentTrack?.artist || "Import files to start playback"}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-center gap-2">
                <Button aria-label="Previous track" size="icon" variant="ghost" onClick={playPrevious}>
                  <SkipBack />
                </Button>
                <Button
                  aria-label={isPlaying ? "Pause" : "Play"}
                  className="rounded-full"
                  disabled={!currentTrack}
                  size="icon"
                  onClick={() => setIsPlaying((value) => !value)}
                >
                  {isPlaying ? <Pause /> : <Play className="translate-x-0.5" />}
                </Button>
                <Button aria-label="Next track" size="icon" variant="ghost" onClick={playNext}>
                  <SkipForward />
                </Button>
              </div>
              <div className="grid grid-cols-[3rem_1fr_3rem] items-center gap-2 text-xs text-muted-foreground">
                <span>{formatTime(progress)}</span>
                <input
                  className="player-range h-2 w-full cursor-pointer"
                  type="range"
                  min={0}
                  max={currentTrack?.duration || 0}
                  step={0.1}
                  value={progress}
                  onChange={(event) => {
                    const nextTime = Number(event.target.value);
                    setProgress(nextTime);
                    if (audioRef.current) {
                      audioRef.current.currentTime = nextTime;
                    }
                  }}
                />
                <span className="text-right">{formatTime(currentTrack?.duration || 0)}</span>
              </div>
            </div>

            <div className="hidden items-center justify-end gap-2 md:flex">
              <Button
                aria-label="Shuffle"
                size="icon"
                variant={shuffle ? "default" : "ghost"}
                onClick={() => setShuffle((value) => !value)}
              >
                <Shuffle />
              </Button>
              <Button
                aria-label="Repeat mode"
                size="icon"
                variant={repeatMode === "off" ? "ghost" : "default"}
                onClick={cycleRepeat}
              >
                {activeRepeatIcon}
              </Button>
              <Button
                aria-label={isMuted ? "Unmute" : "Mute"}
                size="icon"
                variant="ghost"
                onClick={() => setIsMuted((value) => !value)}
              >
                {isMuted ? <VolumeX /> : <Volume2 />}
              </Button>
              <input
                className="player-range h-2 w-28 cursor-pointer"
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={volume}
                onChange={(event) => setVolume(Number(event.target.value))}
              />
            </div>
          </div>
        </div>
      </div>

      <audio
        ref={audioRef}
        src={currentTrack?.url}
        onEnded={handleEnded}
        onLoadedMetadata={(event) => {
          const duration = event.currentTarget.duration;
          setTracks((existingTracks) =>
            existingTracks.map((track) =>
              track.id === currentTrack?.id ? { ...track, duration } : track,
            ),
          );
        }}
        onPause={() => setIsPlaying(false)}
        onPlay={() => setIsPlaying(true)}
        onTimeUpdate={(event) => setProgress(event.currentTarget.currentTime)}
      />
    </main>
  );
}
