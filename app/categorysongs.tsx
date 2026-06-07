// app/categorysongs.tsx

import React, { useEffect, useState, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useAudioPlayerContext } from "@/context/Context";

const CACHE_PREFIX = "playlist_";
const CACHE_DURATION = 30 * 60 * 1000; // 30 minutes

export default function CategorySongsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { playTrack, currentTrack } = useAudioPlayerContext();

  const [playlistData, setPlaylistData] = useState(null);
  const [songs, setSongs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const abortControllerRef = useRef(null);
  const isMountedRef = useRef(true);

  

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  useEffect(() => {
    if (params.data) {
      try {
        const parsed = JSON.parse(params.data);
        setPlaylistData(parsed);
        loadPlaylistSongs(parsed.id, false);
        
      } catch (e) {
        setError("Invalid playlist data");
        setLoading(false);
      }
    } else {
      setError("No playlist data provided");
      setLoading(false);
    }
  }, [params.data]);

  async function loadPlaylistSongs(playlistId, forceRefresh = false) {
    if (!playlistId) return;

    // Cancel previous request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;

    if (forceRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError("");

    const cacheKey = `${CACHE_PREFIX}${playlistId}`;

    try {
      // Try cache first
      if (!forceRefresh) {
        const cached = await loadFromCache(cacheKey);
        if (cached) {
          if (!isMountedRef.current) return;
          setSongs(cached);
          setLoading(false);
        }
      }

      // Fetch fresh data
      const { data } = await axios.get(
        `https://jiosaavn-api-privatecvc2.vercel.app/playlists?id=${playlistId}`,
        { signal: controller.signal, timeout: 10000 }
      );

      if (!isMountedRef.current) return;

      const results = data?.data?.songs || [];
      setSongs(results);

      // Save to cache
      await saveToCache(cacheKey, results);
    } catch (err) {
      if (axios.isCancel(err) || err.name === "CanceledError") return;
      if (!isMountedRef.current) return;

      if (songs.length === 0) {
        setError("Failed to load songs. Please try again.");
      }
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }

  async function loadFromCache(key) {
    try {
      const stored = await AsyncStorage.getItem(key);
      if (!stored) return null;

      const { data, timestamp } = JSON.parse(stored);
      const age = Date.now() - timestamp;

      if (age < CACHE_DURATION && Array.isArray(data) && data.length > 0) {
        return data;
      }

      await AsyncStorage.removeItem(key);
      return null;
    } catch (e) {
      return null;
    }
  }

  async function saveToCache(key, data) {
    try {
      const cacheData = { data, timestamp: Date.now() };
      await AsyncStorage.setItem(key, JSON.stringify(cacheData));
    } catch (e) {
      // Silent fail
    }
  }

  function onRefresh() {
    if (playlistData?.id) {
      loadPlaylistSongs(playlistData.id, true);
    }
  }

  function handlePlaySong(song, index) {
    if (!song) return;
    playTrack(song, songs); // Pass entire songs array as queue
  }

  function handlePlayAll() {
    if (songs.length > 0) {
      playTrack(songs[0], songs);
    }
  }

  function handleShuffle() {
    if (songs.length === 0) return;
    
    // Shuffle songs array
    const shuffled = [...songs].sort(() => Math.random() - 0.5);
    playTrack(shuffled[0], shuffled);
  }

  const renderSongItem = ({ item, index }) => {
    const albumArt =
      item.image?.find((img) => img.quality === "500x500")?.link ||
      item.image?.[1]?.url ||
      item.image?.[0]?.url ||
      "https://via.placeholder.com/150";

    const artistName = 
      item.artists?.primary?.[0]?.name || 
      item.artists?.all?.[0]?.name || item?.primaryArtists ||
      "Unknown Artist";

    const duration = item.duration 
      ? `${Math.floor(item.duration / 60)}:${String(item.duration % 60).padStart(2, '0')}`
      : null;

      const isPlaying = currentTrack?.id === item.id;


    return (
      <TouchableOpacity
        style={styles.songItem}
        onPress={() => handlePlaySong(item, index)}
        activeOpacity={0.7}
      >
        <Image source={{ uri: albumArt }} style={styles.songImage} />
        
        <View style={styles.songInfo}>
          <Text style={styles.songTitle} numberOfLines={1}>
            {item.name || item.title}
          </Text>
          <Text style={styles.songArtist} numberOfLines={1}>
            {artistName}
          </Text>
        </View>
        

       

       {isPlaying && (
  <Ionicons
    name="musical-notes"
    size={18}
    color="#1DB954"
    style={{ marginRight: 8 }}
  />
       )}

        {duration && (
          <Text style={styles.songDuration}>{duration}</Text>
        )}
      </TouchableOpacity>
    );
  };

  const ListHeaderComponent = () => (
    <View style={styles.playlistHeader}>
      {/* Playlist Cover */}
      {playlistData?.image && (
        <Image 
          source={{ uri: playlistData.image }} 
          style={styles.playlistCover}
        />
      )}

      {/* Playlist Info */}
      <Text style={styles.playlistTitle}>{playlistData?.title}</Text>
      {playlistData?.language && (
        <Text style={styles.playlistSubtitle}>
          {playlistData.language.charAt(0).toUpperCase() + playlistData.language.slice(1)} · {songs.length} songs
        </Text>
      )}

     
    </View>
  );

  return (
    <SafeAreaView style={styles.root} edges={["top", "left", "right"]}>
      <StatusBar style="light" backgroundColor="#050509" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity 
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <Ionicons name="chevron-back" size={28} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {playlistData?.title || "Playlist"}
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      {/* Loading State */}
      {loading && songs.length === 0 && (
        <View style={styles.center}>
          <ActivityIndicator color="#1DB954" size="large" />
          <Text style={styles.loadingText}>Loading songs...</Text>
        </View>
      )}

      {/* Error State */}
      {!loading && error && songs.length === 0 && (
        <View style={styles.center}>
          <Ionicons name="alert-circle-outline" size={64} color="#ff6b6b" />
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={onRefresh}
          >
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Song List */}
      {songs.length > 0 && (
        <FlatList
          data={songs}
          keyExtractor={(item, index) => item.id || index.toString()}
          renderItem={renderSongItem}
          ListHeaderComponent={ListHeaderComponent}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor="#1DB954"
              colors={["#1DB954"]}
            />
          }
          removeClippedSubviews={true}
          maxToRenderPerBatch={15}
          initialNumToRender={10}
          windowSize={5}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#050509",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#1a1a1a",
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: {
    flex: 1,
    color: "#fff",
    fontSize: 18,
    fontWeight: "700",
    marginHorizontal: 8,
  },
  headerSpacer: {
    width: 40,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 32,
  },
  loadingText: {
    marginTop: 12,
    color: "#9a9a9a",
    fontSize: 14,
  },
  errorText: {
    color: "#ff6b6b",
    fontSize: 14,
    marginTop: 12,
    marginBottom: 16,
    textAlign: "center",
  },
  retryButton: {
    paddingHorizontal: 24,
    paddingVertical: 10,
    backgroundColor: "#1DB954",
    borderRadius: 20,
  },
  retryText: {
    color: "#000",
    fontSize: 14,
    fontWeight: "700",
  },
  listContent: {
    paddingBottom: 140, // Space for tab bar + mini player
  },
  playlistHeader: {
    alignItems: "center",
    paddingVertical: 24,
    paddingHorizontal: 16,
  },
  playlistCover: {
    width: 200,
    height: 200,
    borderRadius: 12,
    backgroundColor: "#1a1a1a",
    marginBottom: 16,
  },
  playlistTitle: {
    color: "#fff",
    fontSize: 24,
    fontWeight: "800",
    textAlign: "center",
    marginBottom: 8,
  },
  playlistSubtitle: {
    color: "#9a9a9a",
    fontSize: 13,
    textAlign: "center",
    marginBottom: 24,
  },
  actionButtons: {
    flexDirection: "row",
    gap: 12,
  },
  playButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1DB954",
    paddingHorizontal: 32,
    paddingVertical: 12,
    borderRadius: 24,
    gap: 8,
  },
  playButtonText: {
    color: "#000",
    fontSize: 16,
    fontWeight: "700",
  },
  shuffleButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1a1a1a",
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "#333",
    gap: 8,
  },
  shuffleButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  songItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  songImage: {
    width: 56,
    height: 56,
    borderRadius: 6,
    backgroundColor: "#1a1a1a",
  },
  songInfo: {
    flex: 1,
    marginLeft: 12,
  },
  songTitle: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "600",
    marginBottom: 4,
  },
  songArtist: {
    color: "#9a9a9a",
    fontSize: 13,
  },
  songDuration: {
    color: "#9a9a9a",
    fontSize: 13,
    marginRight: 8,
  },
  moreButton: {
    width: 32,
    height: 32,
    justifyContent: "center",
    alignItems: "center",
  },
});
