// app/player.jsx
import { useAudioPlayerContext } from "@/context/Context";
import { getNextSongRecommendations } from "@/utility/algorithm";
import { Ionicons } from "@expo/vector-icons";
import Slider from "@react-native-community/slider";
import { useLocalSearchParams, router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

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
    recentPlayedTracks
  } = useAudioPlayerContext();

  const [isSeeking, setIsSeeking] = useState(false);
  const [seekProgress, setSeekProgress] = useState(0);
  const seekTimeoutRef = useRef(null);
  const previousTrackId = useRef(null);
  const [recommendations, setRecommendations] = useState([]);
  const [isRecDrawerOpen, setIsRecDrawerOpen] = useState(false);

  // Generate recommendations whenever current track or recent tracks change
  useEffect(() => {
    const generateRecommendations = async () => {
      if (!currentTrack?.id) return;

      try {
        const recs = await getNextSongRecommendations(
          currentTrack,
          recentPlayedTracks,
          20
        );
        setRecommendations(Array.isArray(recs) ? recs.slice(0, 10) : []);
      } catch (error) {
       // console.error("❌ Recommendation error:", error.message);
        setRecommendations([]);
      }
    };

    generateRecommendations();
  }, [currentTrack?.id, recentPlayedTracks]);

  // Parse song param
  const songFromParams = useMemo(() => {
    if (!song) return null;
    try {
      return typeof song === "string" ? JSON.parse(song) : song;
    } catch (e) {
      return null;
    }
  }, [song]);

  // Play song when currentTrack changes 
  useEffect(() => {
   playTrack(currentTrack);
  }, [currentTrack]);

  // Auto-play when track changes (from params or context)
  useEffect(() => {
    if (songFromParams && songFromParams.id !== currentTrack?.id) {
      playTrack(songFromParams);
      previousTrackId.current = songFromParams.id;
    }
  }, [songFromParams]);

  // Auto-play when currentTrack changes (next/previous/shuffle)
  useEffect(() => {
    if (currentTrack && currentTrack.id !== previousTrackId.current) {
      // Track changed, ensure it's playing
      if (!status?.playing) {
        togglePlayPause();
      }
      previousTrackId.current = currentTrack.id;
    }
  }, [currentTrack?.id]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (seekTimeoutRef.current) clearTimeout(seekTimeoutRef.current);
    };
  }, []);

  const track = currentTrack || songFromParams;

  if (!track) {
    return (
      <SafeAreaView
        style={styles.root}
        edges={["top", "left", "right", "bottom"]}
      >
        <StatusBar style="light" backgroundColor="#050509" />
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
  const getRepeatIcon = () => {
    if (repeatMode === "one") return "repeat";
    if (repeatMode === "all") return "repeat";
    return "repeat";
  };

  function searchSinger(artistName) {
    router.push({
      pathname: "/search",
      params: { artistName: artistName }
    })
  }

  return (
    <SafeAreaView
      style={styles.root}
      edges={["top", "left", "right", "bottom"]}
    >
      <StatusBar style="light" backgroundColor="#050509" />

      {/* Top bar */}
      <View style={styles.topBar}>
        <Text style={{color: "#050509"}}>.</Text>
        <Text style={styles.topTitle}>Now Playing</Text>

        <TouchableOpacity
          onPress={() => setIsRecDrawerOpen(v => !v)}
          activeOpacity={0.7}
        >
          <Ionicons name="list" size={22} color="#fff" />
        </TouchableOpacity>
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
          <Pressable onPress={() =>searchSinger(track.primaryArtists)} >
            <Text style={styles.subtitle} numberOfLines={1}>
              {track.primaryArtists.replace(/&quot;/g, '"')}
            </Text>
          </Pressable>
        </View>

        {/* Seekbar with time */}
        <View style={styles.seekbarWrapper}>
          <View style={styles.timeRow}>
            <Text style={styles.timeText}>{formatTime(displayTime)}</Text>
            <Text style={styles.timeText}>{formatTime(duration)}</Text>
          </View>

          <View style={styles.seekbarContainer}>
            {/* Slider (must be first to calculate thumb position) */}
            <Slider
              style={styles.slider}
              minimumValue={0}
              maximumValue={1}
              value={displayProgress}
              minimumTrackTintColor="#1DB954"
              maximumTrackTintColor="#2a2a2a"
              thumbTintColor="#1DB954"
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
            
            {/* Glow effect on thumb */}
            <View
              style={[
                styles.thumbGlow,
                {
                  left: `${displayProgress * 100}%`,
                },
              ]}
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
              size={22}
              color={isShuffled ? "#1DB954" : "#6b6b6b"}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={toggleRepeat}
            activeOpacity={0.7}
          >
            <View style={styles.repeatButtonContent}>
              <Ionicons
                name={getRepeatIcon()}
                size={22}
                color={repeatMode !== "off" ? "#1DB954" : "#6b6b6b"}
              />
              {repeatMode === "one" && (
                <View style={styles.repeatOneBadge}>
                  <Text style={styles.repeatOneText}>1</Text>
                </View>
              )}
            </View>
          </TouchableOpacity>
        </View>

        {/* Main Controls */}
        <View style={styles.controlsRow}>
          <TouchableOpacity
            style={styles.controlIconWrapper}
            activeOpacity={0.8}
            onPress={playPrevious}
          >
            <Ionicons name="play-back" size={36} color="#fff" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.playButton}
            activeOpacity={0.9}
            onPress={togglePlayPause}
          >
            <Ionicons
              name={isPlaying ? "pause" : "play"}
              size={36}
              color="#000"
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.controlIconWrapper}
            activeOpacity={0.8}
            onPress={playNext}
          >
            <Ionicons name="play-forward" size={36} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>
   
      {isRecDrawerOpen && (
        <View style={styles.recDrawer}>
          <View style={styles.topBar}>
            <Text style={styles.recTitle}>Suggestions</Text>
            <TouchableOpacity
              onPress={() => setIsRecDrawerOpen(v => !v)}
              activeOpacity={0.7}
            >
              <Ionicons name="close" size={22} color="#fff" />
            </TouchableOpacity>
          </View>

          {recommendations.length > 0 ? (
            recommendations.map((song) => (
              <TouchableOpacity
                key={song.id}
                style={styles.recItem}
                onPress={() => {
                  playTrack(song);
                  setIsRecDrawerOpen(false);
                }}
              >
                <Image
                  source={{ uri: song.image?.[1]?.link }}
                  style={styles.recImage}
                />
                <View style={{ flex: 1 }}>
                  <Text style={styles.recSong} numberOfLines={1}>
                    {song.name.replace(/&quot;/g, '"')}
                  </Text>
                  <Text style={styles.recArtist} numberOfLines={1}>
                    {song.primaryArtists}
                  </Text>
                </View>
              </TouchableOpacity>
            ))
          ) : (
            <Text style={styles.recArtist}>No recommendations available</Text>
          )}
        </View>
      )}
    </SafeAreaView>
  );
}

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
  justifyContent: "space-between",
  paddingHorizontal: 18,
  paddingTop: 12,
  paddingBottom: 4,
},

  topTitleWrapper: { 
    flex: 1,
    justifyContent: "space-between",
    alignItems: "center" },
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
  metaWrapper: { alignItems: "center", marginBottom: 28 },
  title: { color: "#ffffff", fontSize: 22, fontWeight: "800" },
  subtitle: { marginTop: 6, color: "#a0a0a0", fontSize: 14 },

  // Seekbar styles
  seekbarWrapper: { width: "100%", marginBottom: 28 },
  timeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  timeText: { color: "#a0a0a0", fontSize: 12, fontWeight: "500" },
  seekbarContainer: {
    height: 40,
    justifyContent: "center",
    position: "relative",
  },
  seekbarBackground: {
    position: "absolute",
    left: 0,
    right: 0,
    height: 4,
    backgroundColor: "#2a2a2a",
    borderRadius: 2,
  },
  seekbarProgress: {
    position: "absolute",
    left: 0,
    height: 4,
    backgroundColor: "#1DB954",
    borderRadius: 2,
    overflow: "visible",
  },
  progressGlow: {
    position: "absolute",
    right: 0,
    top: -2,
    width: 8,
    height: 8,
    backgroundColor: "#1DB954",
    borderRadius: 4,
    shadowColor: "#1DB954",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 6,
    elevation: 5,
  },
  slider: {
    width: "100%",
    height: 40,
  },

  // Secondary controls (shuffle/repeat)
  secondaryControls: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: "60%",
    marginBottom: 20,
  },
  secondaryButton: {
    padding: 8,
  },
  repeatButtonContent: {
    position: "relative",
  },
  repeatOneBadge: {
    position: "absolute",
    top: -4,
    right: -4,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: "#1DB954",
    alignItems: "center",
    justifyContent: "center",
  },
  repeatOneText: {
    color: "#000",
    fontSize: 9,
    fontWeight: "900",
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
    width: 74,
    height: 74,
    borderRadius: 37,
    backgroundColor: "#1DB954",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#1DB954",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },

  // Skeleton styles
  skeletonBox: { backgroundColor: "#1a1a1a" },
  skeletonTitle: {
    width: 180,
    height: 20,
    borderRadius: 6,
    backgroundColor: "#1a1a1a",
    marginBottom: 8,
  },
  skeletonSubtitle: {
    width: 120,
    height: 12,
    borderRadius: 4,
    backgroundColor: "#1a1a1a",
  },
  // Seekbar styles
seekbarWrapper: { width: "100%", marginBottom: 28 },
timeRow: {
  flexDirection: "row",
  justifyContent: "space-between",
  marginBottom: 12,
  paddingHorizontal: 4,
},
timeText: { color: "#a0a0a0", fontSize: 12, fontWeight: "500" },
seekbarContainer: {
  height: 40,
  justifyContent: "center",
  position: "relative",
},
slider: {
  width: "100%",
  height: 40,
},
thumbGlow: {
  position: "absolute",
  top: "50%",
  width: 12,
  height: 12,
  marginLeft: -6, // Center the glow on the thumb
  marginTop: -6,
  backgroundColor: "#050509",
  borderRadius: 6,
  shadowColor: "#1DB954",
  shadowOffset: { width: 0, height: 0 },
  shadowOpacity: 0.9,
  shadowRadius: 8,
  elevation: 8,
  pointerEvents: "none", // Don't block slider interactions
},
recDrawer: {
  position: "absolute",
  right: 0,
  top: 0,
  bottom: 0,
  width: "72%",
  backgroundColor: "#0b0b0f",
  paddingTop: 60,
  paddingHorizontal: 16,
  borderLeftWidth: 1,
  borderLeftColor: "#1a1a1a",
  zIndex: 50
},

recTitle: {
  color: "#fff",
  fontSize: 16,
  fontWeight: "700",
  marginBottom: 16,
},

recItem: {
  flexDirection: "row",
  alignItems: "center",
  marginBottom: 14,
},

recImage: {
  width: 44,
  height: 44,
  borderRadius: 6,
  marginRight: 12,
},

recSong: {
  color: "#fff",
  fontSize: 14,
  fontWeight: "600",
},

recArtist: {
  color: "#a0a0a0",
  fontSize: 12,
},

});
