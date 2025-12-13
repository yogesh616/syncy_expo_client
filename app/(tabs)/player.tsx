// app/player.jsx (or wherever your player is)

import React, { useEffect, useMemo, useState, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { useLocalSearchParams } from "expo-router";
import { useAudioPlayerContext } from "@/context/Context";
import { Ionicons } from "@expo/vector-icons";
import Slider from "@react-native-community/slider";

export default function PlayerScreen() {
  const { song } = useLocalSearchParams();
  const {
    currentTrack,
    status,
    playTrack,
    togglePlayPause,
    seekTo,
    playNext,
    playPrevious,
    isShuffled,
    toggleShuffle,
    repeatMode,
    toggleRepeat,
  } = useAudioPlayerContext();

  const [isSeeking, setIsSeeking] = useState(false);
  const [seekProgress, setSeekProgress] = useState(0);
  const seekTimeoutRef = useRef(null);

  // Parse song param
  const songFromParams = useMemo(() => {
    if (!song) return null;
    try {
      return typeof song === "string" ? JSON.parse(song) : song;
    } catch (e) {
      return null;
    }
  }, [song]);

  // Play track if passed via params
  useEffect(() => {
    if (songFromParams && songFromParams.id !== currentTrack?.id) {
      playTrack(songFromParams);
    }
  }, [songFromParams]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (seekTimeoutRef.current) clearTimeout(seekTimeoutRef.current);
    };
  }, []);

  useEffect(() => {
    togglePlayPause();
  }, []);

  const track = currentTrack || songFromParams;

  if (!track) {
    return (
      <SafeAreaView
        style={styles.root}
        edges={["top", "left", "right", "bottom"]}
      >
        <StatusBar style="light" backgroundColor="#050509" />
        {/* Skeleton UI - same as before */}
        <View style={styles.container}>
          <View style={[styles.artWrapper, styles.skeletonBox]} />
          <View style={styles.metaWrapper}>
            <View style={styles.skeletonTitle} />
            <View style={styles.skeletonSubtitle} />
          </View>
        </View>
      </SafeAreaView>
    );
  }

  const cover =
    track.image?.find((img) => img.quality === "500x500") ||
    track.image?.[1] ||
    track.image?.[0];

  const isPlaying = status?.playing;
  const duration = status?.duration ?? 0;
  const position = status?.currentTime ?? 0;

  const progress = duration > 0 ? position / duration : 0;
  const displayProgress = isSeeking ? seekProgress : progress;
  const displayTime = duration * displayProgress;

  // Repeat icon based on mode
  const repeatIcon =
    repeatMode === "one"
      ? "repeat-outline" // Or use "repeat-1" if available
      : "repeat";

  return (
    <SafeAreaView
      style={styles.root}
      edges={["top", "left", "right", "bottom"]}
    >
      <StatusBar style="light" backgroundColor="#050509" />

      {/* Top bar */}
      <View style={styles.topBar}>
        <View style={styles.topTitleWrapper}>
          <Text style={styles.topTitle}>Now Playing</Text>
        </View>
      </View>

      <View style={styles.container}>
        {/* Artwork */}
        <View style={styles.artWrapper}>
          <Image
            source={{ uri: cover?.link || "https://via.placeholder.com/500" }}
            style={styles.art}
          />
        </View>

        {/* Title / artist */}
       <View style={styles.metaWrapper}>
         <Text style={styles.title} numberOfLines={1}>
           {track.name.replace(/&quot;/g, '"')}
         </Text>
         <Text style={styles.subtitle} numberOfLines={1}>
           {track.primaryArtists.replace(/&quot;/g, '"')}
         </Text>
       </View>



        {/* Waveform + Slider */}
        <View style={styles.waveformWrapper}>
          <View style={styles.timeRow}>
            <Text style={styles.timeText}>{formatTime(displayTime)}</Text>
            <Text style={styles.timeText}>{formatTime(duration)}</Text>
          </View>

          <View style={styles.waveRow}>
            <View style={styles.waveSegmentRow}>
              <WaveBar progress={displayProgress} />
            </View>

            <Slider
              style={styles.hiddenSlider}
              minimumValue={0}
              maximumValue={1}
              value={displayProgress}
              minimumTrackTintColor="transparent"
              maximumTrackTintColor="transparent"
              thumbTintColor="transparent"
              onSlidingStart={(val) => {
                setIsSeeking(true);
                setSeekProgress(val);
              }}
              onValueChange={(val) => {
                setSeekProgress(val);
              }}
              onSlidingComplete={(val) => {
                if (duration > 0) {
                  const targetTime = val * duration;
                  const safeTime = Math.min(targetTime, duration - 0.5);
                  seekTo(Math.max(0, safeTime));
                }

                if (seekTimeoutRef.current) clearTimeout(seekTimeoutRef.current);

                seekTimeoutRef.current = setTimeout(() => {
                  setIsSeeking(false);
                }, 200);
              }}
            />
          </View>
        </View>

        {/* Secondary Controls (Shuffle & Repeat) */}
        <View style={styles.secondaryControls}>
          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={toggleShuffle}
            activeOpacity={0.7}
          >
            <Ionicons
              name="shuffle"
              size={20}
              color={isShuffled ? "#1DB954" : "#6b6b6b"}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={toggleRepeat}
            activeOpacity={0.7}
          >
            <Ionicons
              name={repeatIcon}
              size={20}
              color={repeatMode !== "off" ? "#1DB954" : "#6b6b6b"}
            />
            {repeatMode === "one" && (
              <Text style={styles.repeatOneIndicator}>1</Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Main Controls */}
        <View style={styles.controlsRow}>
          <TouchableOpacity
            style={styles.controlIconWrapper}
            activeOpacity={0.8}
            onPress={playPrevious}
          >
            <Ionicons name="play-back" size={32} color="#fff" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.playButton}
            activeOpacity={0.9}
            onPress={togglePlayPause}
          >
            <Ionicons
              name={isPlaying ? "pause" : "play"}
              size={32}
              color="#000"
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.controlIconWrapper}
            activeOpacity={0.8}
            onPress={playNext}
          >
            <Ionicons name="play-forward" size={32} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

// WaveBar component (same as before)
const WaveBar = React.memo(({ progress }) => {
  const segments = useMemo(() => Array.from({ length: 24 }), []);
  
  return segments.map((_, idx) => {
    const ratio = idx / segments.length;
    const height = 6 + Math.sin(ratio * Math.PI) * 18;
    const filled = ratio <= progress;
    
    return (
      <View
        key={idx}
        style={{
          width: 3,
          marginHorizontal: 2,
          borderRadius: 999,
          height,
          backgroundColor: filled ? "#ffffff" : "#444444",
          opacity: filled ? 1 : 0.45,
        }}
      />
    );
  });
});

function formatTime(sec) {
  const s = Math.floor(sec || 0);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, "0")}`;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#050509" },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 4,
  },
  topTitleWrapper: { alignItems: "center" },
  topTitle: { color: "#ffffff", fontSize: 13, fontWeight: "600" },
  container: {
    flex: 1,
    alignItems: "center",
    paddingHorizontal: 24,
    paddingBottom: 32,
  },
  artWrapper: {
    width: "78%",
    aspectRatio: 1,
    borderRadius: 32,
    overflow: "hidden",
    backgroundColor: "#222",
    marginTop: 28,
    marginBottom: 32,
  },
  art: { width: "100%", height: "100%" },
  metaWrapper: { alignItems: "center", marginBottom: 24 },
  title: { color: "#ffffff", fontSize: 20, fontWeight: "800" },
  subtitle: { marginTop: 6, color: "#a0a0a0", fontSize: 13 },
  waveformWrapper: { width: "100%", marginBottom: 24 },
  timeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  timeText: { color: "#a0a0a0", fontSize: 11 },
  waveRow: { alignItems: "center", justifyContent: "center" },
  waveSegmentRow: { flexDirection: "row", alignItems: "flex-end" },
  hiddenSlider: {
    position: "absolute",
    width: "100%",
    height: 40,
    zIndex: 10,
    opacity: 0,
  },
  
  // Secondary controls (shuffle/repeat)
  secondaryControls: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: "60%",
    marginBottom: 16,
  },
  secondaryButton: {
    padding: 8,
    position: "relative",
  },
  repeatOneIndicator: {
    position: "absolute",
    top: 4,
    right: 4,
    color: "#1DB954",
    fontSize: 9,
    fontWeight: "bold",
  },

  // Main controls
  controlsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    width: "75%",
  },
  controlIconWrapper: { padding: 10 },
  playButton: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: "#1DB954",
    alignItems: "center",
    justifyContent: "center",
  },
  
  // Skeleton styles (same as before)
  skeletonBox: { backgroundColor: "#1a1a1a" },
  skeletonTitle: { width: 180, height: 20, borderRadius: 6, backgroundColor: "#1a1a1a", marginBottom: 8 },
  skeletonSubtitle: { width: 120, height: 12, borderRadius: 4, backgroundColor: "#1a1a1a" },
});
