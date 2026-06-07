// app/(tabs)/home/artist/[token].jsx

import React, { useEffect, useState, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  Image,
  FlatList,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { useLocalSearchParams, router } from "expo-router";
import { getSongs } from "../utility/functions";
import { useAudioPlayerContext } from "@/context/Context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
const CACHE_PREFIX = "artist_songs_";
const CACHE_DURATION = 30 * 60 * 1000; // 30 minutes

export default function ArtistScreen() {
  const { token, name, subtitle, image, follower_count } = useLocalSearchParams();
  const { playTrack, currentTrack} = useAudioPlayerContext();

  const [topSongs, setTopSongs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const isMountedRef = useRef(true);
  const requestInProgressRef = useRef(false);

  useEffect(() => {
    isMountedRef.current = true;

    if (!name) {
      setLoading(false);
      setError("No artist name provided.");
      return;
    }

    loadArtistSongs(false);

    return () => {
      isMountedRef.current = false;
    };
  }, [name]);

  async function loadArtistSongs(forceRefresh = false) {
    // Prevent duplicate requests
    if (requestInProgressRef.current) return;
    requestInProgressRef.current = true;

    if (forceRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError("");

    const cacheKey = `${CACHE_PREFIX}${name}`;

    try {
      // 1. Try loading from cache first (if not force refresh)
      if (!forceRefresh) {
        const cached = await loadFromCache(cacheKey);
        if (cached) {
          if (!isMountedRef.current) return;
          setTopSongs(cached);
          setLoading(false);
          // Continue to fetch fresh data in background
        }
      }

      // 2. Fetch fresh data
      const results = await getSongs(name, 1);

      if (!isMountedRef.current) return;

      const songs = results || [];
      setTopSongs(songs);

      // 3. Cache the results
      await saveToCache(cacheKey, songs);
    } catch (err) {
      if (!isMountedRef.current) return;

     // console.log("getSongs error:", err);

      // Only show error if no cached data
      if (topSongs.length === 0) {
        setError("Failed to load songs.");
      }
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
        setRefreshing(false);
      }
      requestInProgressRef.current = false;
    }
  }

  async function loadFromCache(key) {
    try {
      const stored = await AsyncStorage.getItem(key);
      if (!stored) return null;

      const { data, timestamp } = JSON.parse(stored);
      const age = Date.now() - timestamp;

      // Return cached data if less than CACHE_DURATION old
      if (age < CACHE_DURATION && Array.isArray(data)) {
        return data;
      }

      // Cache expired, remove it
      await AsyncStorage.removeItem(key);
      return null;
    } catch (e) {
     // console.log("Cache load error:", e);
      return null;
    }
  }

  async function saveToCache(key, data) {
    try {
      const cacheData = {
        data,
        timestamp: Date.now(),
      };
      await AsyncStorage.setItem(key, JSON.stringify(cacheData));
    } catch (e) {
     // console.log("Cache save error:", e);
    }
  }

  function onRefresh() {
    loadArtistSongs(true);
  }

  function sendSongToPlayer(song, index) {
    if (!song) return;
    // Pass entire song list as queue with selected song
    playTrack(song, topSongs);
    router.push("/player");
  }

  const renderSongTile = ({ item, index }) => {
    const largeImage =
      item.image?.find((img) => img.quality === "500x500") ||
      item.image?.[2] ||
      item.image?.[0];
    const isPlaying = currentTrack?.id === item.id;

    return (
      <TouchableOpacity
        style={styles.songTile}
        activeOpacity={0.7}
        onPress={() => sendSongToPlayer(item, index)}
      >
        <View style={styles.songTileImageWrapper}>
          <Image
            source={{ uri: largeImage?.link || "https://via.placeholder.com/500" }}
            style={styles.songTileImage}
            // Add cache control
            cachePolicy="memory-disk"
          />
          {isPlaying && (
    <View
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: "rgba(0,0,0,0.35)",
      }}
    >
      <Ionicons name="musical-notes" size={22} color="#1DB954" />
    </View>
  )}
        </View>
        <Text style={styles.songTileTitle} numberOfLines={1}>
          {item.name}
        </Text>
        <Text style={styles.songTileSubtitle} numberOfLines={1}>
          {item.primaryArtists}
        </Text>
        <Text style={styles.songTileMeta} numberOfLines={1}>
          {item.year} · {Number(item.playCount || 0).toLocaleString("en-IN")} plays
        </Text>
      </TouchableOpacity>
    );
  };

  if (loading && topSongs.length === 0) {
    return (
      <SafeAreaView style={styles.root} edges={["top", "right", "left", "bottom"]}>
        <StatusBar style="light" backgroundColor="#242424" />
        <View style={styles.center}>
          <ActivityIndicator color="#1DB954" size="large" />
          <Text style={styles.loadingText}>Loading songs...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error && topSongs.length === 0) {
    return (
      <SafeAreaView style={styles.root} edges={["top", "right", "left", "bottom"]}>
        <StatusBar style="light" backgroundColor="#242424" />
        <View style={styles.center}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={() => loadArtistSongs(true)}
            activeOpacity={0.8}
          >
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const displayImage = image || "https://via.placeholder.com/120";
  const formattedFollowers = Number.isFinite(Number(follower_count))
    ? Number(follower_count).toLocaleString("en-IN")
    : "0";

  return (
    <SafeAreaView
      style={styles.root}
      edges={["top", "right", "left", "bottom"]}
    >
      <StatusBar style="light" backgroundColor="#242424" />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#1DB954"
            colors={["#1DB954"]}
          />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <Image
            source={{ uri: displayImage }}
            style={styles.heroImage}
            cachePolicy="memory-disk"
          />
          <View style={styles.headerTextWrapper}>
            <Text style={styles.heroLabel}>Artist</Text>
            <Text style={styles.heroName}>{name || token}</Text>
            {subtitle ? (
              <Text style={styles.heroSubtitle} numberOfLines={1}>
                {subtitle}
              </Text>
            ) : null}
            <Text style={styles.heroMeta}>{formattedFollowers} followers</Text>
          </View>
        </View>

        {/* Top Songs */}
        {topSongs.length > 0 ? (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Top Songs</Text>
              <Text style={styles.songCount}>{topSongs.length} songs</Text>
            </View>
            <FlatList
              data={topSongs}
              keyExtractor={(item) => item.id}
              renderItem={renderSongTile}
              numColumns={2}
              columnWrapperStyle={styles.songRow}
              scrollEnabled={false}
              removeClippedSubviews={true}
              maxToRenderPerBatch={10}
              initialNumToRender={6}
              windowSize={5}
            />
          </View>
        ) : (
          <View style={styles.center}>
            <Text style={styles.errorText}>No songs found for this artist.</Text>
          </View>
        )}

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </SafeAreaView>
  );
}


const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#242424",
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 32,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 40,
  },
  loadingText: {
    marginTop: 10,
    color: "#b3b3b3",
    fontSize: 14,
  },
  errorText: {
    color: "#ff6b6b",
  },
  header: {
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 20,
    alignItems: "center",
  },
  heroImage: {
    width: 120,
    height: 120,
    borderRadius: 12,
    marginRight: 16,
    backgroundColor: "#333",
  },
  headerTextWrapper: {
    flex: 1,
  },
  heroLabel: {
    color: "#b3b3b3",
    fontSize: 12,
    textTransform: "uppercase",
    marginBottom: 4,
  },
  heroName: {
    color: "#fff",
    fontSize: 24,
    fontWeight: "800",
    marginBottom: 4,
  },
  heroSubtitle: {
    color: "#b3b3b3",
    fontSize: 13,
    marginBottom: 4,
  },
  heroMeta: {
    color: "#b3b3b3",
    fontSize: 12,
  },
  section: {
    marginTop: 4,
    paddingHorizontal: 16,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  sectionTitle: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "700",
  },
  songRow: {
    justifyContent: "space-between",
    marginBottom: 16,
  },
  songTile: {
    flex: 1,
    marginRight: 10,
  },
  songTileImageWrapper: {
    width: "100%",
    aspectRatio: 1,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: "#333",
    marginBottom: 6,
  },
  songTileImage: {
    width: "100%",
    height: "100%",
  },
  songTileTitle: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
  },
  songTileSubtitle: {
    color: "#b3b3b3",
    fontSize: 11,
    marginTop: 2,
  },
  songTileMeta: {
    color: "#8d8d8d",
    fontSize: 11,
    marginTop: 2,
  },
  bottomSpacer: {
    height: 40,
  },
});
