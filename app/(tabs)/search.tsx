// app/(tabs)/search.jsx

import { useAudioPlayerContext } from "@/context/Context";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import { router, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { API_URL } from "../../utility/functions";

const SEARCH_DELAY = 500;
const RECENT_SEARCHES_KEY = "recent_searches";
const MAX_RECENT = 5;
const PAGE_SIZE = 20;

export default function SearchScreen() {
  const { artistName } = useLocalSearchParams();
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [results, setResults] = useState([]);
  const [recentSearches, setRecentSearches] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [touched, setTouched] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  const debounceTimer = useRef(null);
  const isFetchingRef = useRef(false);
  const abortControllerRef = useRef(null);

  const { playTrack, currentTrack } = useAudioPlayerContext();

  // Load recent searches on mount
  useEffect(() => {
    loadRecentSearches();
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
      if (abortControllerRef.current) abortControllerRef.current.abort();
    };
  }, []);

  async function loadRecentSearches() {
    try {
      const stored = await AsyncStorage.getItem(RECENT_SEARCHES_KEY);
      if (stored) setRecentSearches(JSON.parse(stored));
    } catch (e) {
      // console.log("loadRecentSearches error:", e);
    }
  }

  async function saveRecentSearch(q) {
    if (!q) return;
    try {
      const cleaned = recentSearches.filter(
        (item) => item.toLowerCase() !== q.toLowerCase()
      );
      const updated = [q, ...cleaned].slice(0, MAX_RECENT);
      await AsyncStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated));
      setRecentSearches(updated);
    } catch (e) {
      // console.log("saveRecentSearch error:", e);
    }
  }

  // Debounce query changes
  useEffect(() => {
    if (debounceTimer.current) clearTimeout(debounceTimer.current);

    if (!query) {
      setDebouncedQuery("");
      setResults([]);
      setError("");
      setPage(1);
      setHasMore(true);
      return;
    }

    debounceTimer.current = setTimeout(() => {
      setDebouncedQuery(query.trim());
      setPage(1);
      setHasMore(true);
    }, SEARCH_DELAY);

    return () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
    };
  }, [query]);

  // Fetch on debounced query change
  useEffect(() => {
    if (!debouncedQuery) return;
    fetchSongs(debouncedQuery, 1, { append: false });
  }, [debouncedQuery]);

  // Fetch singer from player component if artistName param is present

  useEffect(() => {
    if (artistName) {
      setQuery(artistName);
      setDebouncedQuery(artistName);
      setPage(1);
      setHasMore(true);
    }
  }, [artistName]);


  async function fetchSongs(q, pageNumber, { append }) {
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;

    // Cancel previous request
    if (abortControllerRef.current) abortControllerRef.current.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    if (append) {
      setLoadingMore(true);
    } else {
      setLoading(true);
      setError("");
    }

    try {
      const { data } = await axios.get(
        `${API_URL}/search/songs?query=${encodeURIComponent(
          q
        )}&limit=${PAGE_SIZE}&page=${pageNumber}`,
        { signal: controller.signal }
      );

      const total = data?.data?.total ?? 0;
      const resultsArray = data?.data?.results || [];

      setResults((prev) => (append ? [...prev, ...resultsArray] : resultsArray));

      const start = data?.data?.start ?? 0;
      const nextStart = start + resultsArray.length;
      setHasMore(nextStart < total && resultsArray.length >= PAGE_SIZE);

      if (!append) saveRecentSearch(q);
    } catch (err) {
      if (axios.isCancel(err) || err.name === "CanceledError") return;
      // console.log("fetchSongs error:", err?.message || err);
      setError("Failed to search songs.");
    } finally {
      if (append) setLoadingMore(false);
      else setLoading(false);
      isFetchingRef.current = false;
    }
  }

  const onChangeText = (text) => {
    if (!touched) setTouched(true);
    setQuery(text);
  };

  const handleClearInput = () => {
    setQuery("");
    setDebouncedQuery("");
    setResults([]);
    setError("");
    setPage(1);
    setHasMore(true);
  };

  const handleRecentPress = (value) => {
    setQuery(value);
    setDebouncedQuery(value);
    setPage(1);
    setHasMore(true);
  };

  const handleLoadMore = () => {
    if (!debouncedQuery || loading || loadingMore || !hasMore || isFetchingRef.current) return;
    const nextPage = page + 1;
    setPage(nextPage);
    fetchSongs(debouncedQuery, nextPage, { append: true });
  };

  function sendSongToPlayer(song) {
    if (!song) return;
    playTrack(song);
    router.push("/player");
  }

  const renderRecentChip = ({ item }) => (
    <TouchableOpacity
      style={styles.chip}
      onPress={() => handleRecentPress(item)}
      activeOpacity={0.8}
    >
      <Text style={styles.chipText}>{item}</Text>
    </TouchableOpacity>
  );

  const renderResultItem = ({ item }) => {
    const cover =
      item.image?.find((img) => img.quality === "500x500") ||
      item.image?.[1] ||
      item.image?.[0];

    const durationSec = Number(item.duration || 0) || 0;
    const minutes = Math.floor(durationSec / 60);
    const seconds = durationSec % 60;
    const durationLabel =
      minutes || seconds ? `${minutes}:${seconds.toString().padStart(2, "0")}` : "";

    const plays = item.playCount 
  ? Number(item.playCount).toLocaleString("en-IN") 
  : null;
    const isPlaying = currentTrack?.id === item.id

    return (
      <TouchableOpacity
        style={styles.resultRow}
        activeOpacity={0.8}
        onPress={() => sendSongToPlayer(item)}
      >
       <View
  style={{
    width: 56,
    height: 56,
    borderRadius: 8,
    overflow: "hidden",
    backgroundColor: "#333",
    marginBottom: 8,
    position: "relative",
  }}
>
  <Image
    source={{ uri: cover?.url || "https://via.placeholder.com/56" }}
    style={{ width: "100%", height: "100%" }}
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

        
        <View style={styles.resultInfo}>
          <Text style={styles.resultTitle} numberOfLines={1}>
            {item.name?.replace(/&quot;/g, '"') || "Unknown Title"}
          </Text>
         
          <Text style={styles.resultSubtitle} numberOfLines={1}>
             {item.artists?.primary?.map(a => a.name).join(", ")?.replace(/&quot;/g, '"') || "Unknown Artist"}
          </Text>
          <View style={styles.resultMetaRow}>
            {item.language && <Text style={styles.resultMeta}>{item.language}</Text>}
            {item.year && <Text style={styles.resultMeta}> · {item.year}</Text>}
            {durationLabel && <Text style={styles.resultMeta}> · {durationLabel}</Text>}
            {plays && <Text style={styles.resultMeta}> · {plays} plays</Text>}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderListFooter = () => {
    if (!loadingMore) return null;
    return (
      <View style={styles.footerLoading}>
        <ActivityIndicator color="#1DB954" />
      </View>
    );
  };

  const showEmptyState = !loading && touched && debouncedQuery && results.length === 0;

  return (
    <SafeAreaView style={styles.root} edges={["top", "left", "right"]}>
      <StatusBar style="light" backgroundColor="#050509" />
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Search</Text>
        <Text style={styles.headerSubtitle}>Find songs across languages and moods.</Text>
      </View>

      {/* Search input */}
      <View style={styles.inputWrapper}>
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            placeholder="Search for songs, artists, albums"
            placeholderTextColor="#6b6b6b"
            value={query}
            onChangeText={onChangeText}
            autoCorrect={false}
            autoCapitalize="none"
          />
          {query.length > 0 && (
            <TouchableOpacity
              style={styles.clearButton}
              onPress={handleClearInput}
              activeOpacity={0.7}
            >
              <Text style={styles.clearButtonText}>✕</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      

      {/* Results */}
      <View style={styles.content}>
        {loading && !loadingMore && (
          <View style={styles.center}>
            <ActivityIndicator color="#1DB954" size="large" />
            <Text style={styles.loadingText}>Searching…</Text>
          </View>
        )}

        {!loading && error && (
          <View style={styles.center}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        {showEmptyState && !error && (
          <View style={styles.center}>
            <Text style={styles.emptyText}>No songs found.</Text>
          </View>
        )}

        {!loading && !error && results.length > 0 && (
          <FlatList
            data={results}
            keyExtractor={(item, index) => index}
            renderItem={renderResultItem}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            onEndReached={handleLoadMore}
            onEndReachedThreshold={0.6}
            ListFooterComponent={renderListFooter}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#050509" },
  header: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 },
  headerTitle: { color: "#fff", fontSize: 22, fontWeight: "800" },
  headerSubtitle: { color: "#9a9a9a", fontSize: 13, marginTop: 4 },
  inputWrapper: { paddingHorizontal: 16, paddingBottom: 8 },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#151515",
    borderRadius: 999,
    paddingHorizontal: 12,
  },
  input: { flex: 1, paddingVertical: 10, color: "#fff", fontSize: 14 },
  clearButton: { paddingHorizontal: 4, paddingVertical: 4 },
  clearButtonText: { color: "#888", fontSize: 14 },
  recentWrapper: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 4 },
  recentTitle: { color: "#9a9a9a", fontSize: 12, marginBottom: 6 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "#1b1b1b",
    marginRight: 8,
  },
  chipText: { color: "#e0e0e0", fontSize: 12 },
  content: { flex: 1 },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  loadingText: { marginTop: 10, color: "#9a9a9a" },
  errorText: { color: "#ff6b6b" },
  emptyText: { color: "#9a9a9a" },
  listContent: { paddingHorizontal: 16, paddingBottom: 32, paddingTop: 8, marginBottom: 8 },
  resultRow: { flexDirection: "row", alignItems: "center", marginBottom: 14 },
  resultImage: { width: 56, height: 56, borderRadius: 8, backgroundColor: "#222", marginRight: 12 },
  resultInfo: { flex: 1 },
  resultTitle: { color: "#fff", fontSize: 15, fontWeight: "600" },
  resultSubtitle: { color: "#b3b3b3", fontSize: 12, marginTop: 2 },
  resultMetaRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", marginTop: 2 },
  resultMeta: { color: "#7c7c7c", fontSize: 11 },
  footerLoading: { paddingVertical: 12, alignItems: "center" },
});
