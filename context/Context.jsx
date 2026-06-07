// context/AudioPlayerContext.jsx

import React, { createContext, useContext, useMemo, useState, useEffect } from "react";
import { useAudioPlayer, useAudioPlayerStatus, setAudioModeAsync } from "expo-audio";
import AsyncStorage from "@react-native-async-storage/async-storage";

const AudioPlayerContext = createContext(null);
const RECENT_PLAYED_KEY = "RECENT_PLAYED";
const MAX_RECENT_TRACKS = 10;

export function AudioPlayerProvider({ children }) {
  const [currentTrack, setCurrentTrack] = useState(null);
  const [source, setSource] = useState(null);
  const [recentPlayedTracks, setRecentPlayedTracks] = useState([]);
  
  // Queue system
  const [queue, setQueue] = useState([]); // Array of songs
  const [currentIndex, setCurrentIndex] = useState(0); // Current position in queue
  const [originalQueue, setOriginalQueue] = useState([]); // For unshuffle
  const [isShuffled, setIsShuffled] = useState(false);
  const [repeatMode, setRepeatMode] = useState("off"); // "off" | "all" | "one"

  

  const player = useAudioPlayer(source, {
    updateInterval: 500,
  });
  const status = useAudioPlayerStatus(player);

  // Load recent tracks on mount
  useEffect(() => {
    loadRecentPlayedTracks();
  }, []);

   useEffect(() => {
    async function setupAudio() {
      try {
        await setAudioModeAsync({
          playsInSilentMode: true, // iOS: play when muted
          shouldPlayInBackground: true, // Background playback
          interruptionMode: 'duckOthers', // iOS: lower other audio
          interruptionModeAndroid: 'duckOthers', // Android: lower other audio
        });
       // console.log('✅ Audio mode configured for background playback');
      } catch (error) {
       // console.error('❌ Failed to configure audio mode:', error);
      }
    }

    setupAudio();
  }, []);

  // Auto-play next song when current ends
  useEffect(() => {
    if (status?.isLoaded && status?.didJustFinish) {
      handleTrackEnd();
    }
  }, [status?.didJustFinish]);

  async function loadRecentPlayedTracks() {
    try {
      const stored = await AsyncStorage.getItem(RECENT_PLAYED_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        setRecentPlayedTracks(Array.isArray(parsed) ? parsed : []);
      }
    } catch (e) {
      //console.log("Failed to load recent tracks:", e);
    }
  }

  async function saveRecentPlayedTracks(song) {
    if (!song || !song.id) return;

    try {
      const filtered = recentPlayedTracks.filter(track => track.id !== song.id);
      const updated = [song, ...filtered].slice(0, MAX_RECENT_TRACKS);
      await AsyncStorage.setItem(RECENT_PLAYED_KEY, JSON.stringify(updated));
      setRecentPlayedTracks(updated);
    } catch (e) {
     // console.log("Failed to save recent track:", e);
    }
  }

  function handleTrackEnd() {
    if (repeatMode === "one") {
      // Replay current song
      player.seekTo(0);
      player.play();
    } else if (repeatMode === "all" || currentIndex < queue.length - 1) {
      // Play next song (loop if repeat all)
      playNext();
    } else {
      // End of queue, stop
      player.seekTo(0);
      player.pause();
    }
  }

  const playTrack = (song, newQueue = null) => {
    if (!song) return;

    const audioUrl =
      song.downloadUrl?.find((d) => d.quality === "320kbps")?.link ||
      song.downloadUrl?.[song.downloadUrl.length - 1]?.link;

    if (!audioUrl) return;

    // If new queue provided, replace queue
    if (newQueue && Array.isArray(newQueue)) {
      setQueue(newQueue);
      setOriginalQueue(newQueue);
      setIsShuffled(false);
      const index = newQueue.findIndex(s => s.id === song.id);
      setCurrentIndex(index >= 0 ? index : 0);
    } else if (queue.length === 0) {
      // No queue, create single-song queue
      setQueue([song]);
      setOriginalQueue([song]);
      setCurrentIndex(0);
    } else {
      // Playing from existing queue
      const index = queue.findIndex(s => s.id === song.id);
      if (index >= 0) {
        setCurrentIndex(index);
      } else {
        // Song not in queue, add it
        setQueue(prev => [...prev, song]);
        setOriginalQueue(prev => [...prev, song]);
        setCurrentIndex(queue.length);
      }
    }

    setCurrentTrack(song);
    saveRecentPlayedTracks(song);
    setSource(audioUrl);
    player.play();
  };

  const playNext = () => {
    if (queue.length === 0) return;

    let nextIndex;
    if (repeatMode === "all" && currentIndex === queue.length - 1) {
      nextIndex = 0; // Loop to start
    } else {
      nextIndex = currentIndex + 1;
    }

    if (nextIndex < queue.length) {
      const nextSong = queue[nextIndex];
      setCurrentIndex(nextIndex);
      playTrack(nextSong);
    }
  };

  const playPrevious = () => {
    if (queue.length === 0) return;

    // If more than 3 seconds played, restart current song
    if (status?.currentTime > 3) {
      player.seekTo(0);
      return;
    }

    let prevIndex;
    if (repeatMode === "all" && currentIndex === 0) {
      prevIndex = queue.length - 1; // Loop to end
    } else {
      prevIndex = currentIndex - 1;
    }

    if (prevIndex >= 0) {
      const prevSong = queue[prevIndex];
      setCurrentIndex(prevIndex);
      playTrack(prevSong);
    }
  };

  const toggleShuffle = () => {
    if (isShuffled) {
      // Unshuffle: restore original order
      const currentSong = queue[currentIndex];
      setQueue(originalQueue);
      const newIndex = originalQueue.findIndex(s => s.id === currentSong?.id);
      setCurrentIndex(newIndex >= 0 ? newIndex : 0);
      setIsShuffled(false);
    } else {
      // Shuffle: randomize queue except current song
      const currentSong = queue[currentIndex];
      const remaining = queue.filter((_, i) => i !== currentIndex);
      
      // Fisher-Yates shuffle
      for (let i = remaining.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [remaining[i], remaining[j]] = [remaining[j], remaining[i]];
      }

      const shuffled = [currentSong, ...remaining];
      setQueue(shuffled);
      setCurrentIndex(0);
      setIsShuffled(true);
    }
  };

  const toggleRepeat = () => {
    const modes = ["off", "all", "one"];
    const currentModeIndex = modes.indexOf(repeatMode);
    const nextMode = modes[(currentModeIndex + 1) % modes.length];
    setRepeatMode(nextMode);
  };

  const togglePlayPause = () => {
    if (!source) return;
    // Check if song finished (position >= duration - 1 second tolerance)
     const isAtEnd = status?.currentTime >= (status?.duration - 1);
    if (status?.playing) { player.pause();
    }
    else { 
      if(isAtEnd) {
        player.seekTo(0);
      }
      player.play();
    }
  };

  const seekToStart = () => {
    if (!source) return;
    player.seekTo(0);
  };

  const seekTo = (seconds) => {
    if (!source || !Number.isFinite(seconds)) return;
    player.seekTo(seconds);
  };

  const value = useMemo(
    () => ({
      currentTrack,
      status,
      playTrack,
      togglePlayPause,
      seekToStart,
      seekTo,
      recentPlayedTracks,
      // Queue controls
      queue,
      currentIndex,
      playNext,
      playPrevious,
      isShuffled,
      toggleShuffle,
      repeatMode,
      toggleRepeat,
    }),
    [currentTrack, status, recentPlayedTracks, queue, currentIndex, isShuffled, repeatMode]
  );

  return (
    <AudioPlayerContext.Provider value={value}>
      {children}
    </AudioPlayerContext.Provider>
  );
}

export function useAudioPlayerContext() {
  const ctx = useContext(AudioPlayerContext);
  if (!ctx) {
    throw new Error("useAudioPlayerContext must be used inside AudioPlayerProvider");
  }
  return ctx;
}
