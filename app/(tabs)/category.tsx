// app/(tabs)/categories.tsx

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
import axios from "axios";
import { router } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";

const LANGUAGES = [
  { key: "hindi", label: "Hindi" },
  { key: "english", label: "English" },
  { key: "punjabi", label: "Punjabi" },
  { key: "haryanvi", label: "Haryanvi" },
];

const CACHE_PREFIX = "categories_";
const CACHE_DURATION = 60 * 60 * 1000; // 1 hour

export default function CategoriesScreen() {
  const [activeLang, setActiveLang] = useState("hindi");
  const [charts, setCharts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const abortControllerRef = useRef(null);
  const requestInProgressRef = useRef(false);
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
    loadCategories(false);
  }, [activeLang]);

  async function loadCategories(forceRefresh = false) {
    // Prevent duplicate requests
    if (requestInProgressRef.current) return;
    requestInProgressRef.current = true;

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

    const cacheKey = `${CACHE_PREFIX}${activeLang}`;

    try {
      // Try cache first (if not force refresh)
      if (!forceRefresh) {
        const cached = await loadFromCache(cacheKey);
        if (cached) {
          if (!isMountedRef.current) return;
          setCharts(cached);
          setLoading(false);
        }
      }

      // Fetch fresh data
      const { data } = await axios.get(
        `https://jiosaavn-api-privatecvc2.vercel.app/modules?language=${activeLang}`,
        { signal: controller.signal, timeout: 10000 }
      );

      if (!isMountedRef.current) return;

      const results = data?.data?.charts || [];
      setCharts(results);

      // Save to cache
      await saveToCache(cacheKey, results);
    } catch (err) {
      if (axios.isCancel(err) || err.name === "CanceledError") return;
      if (!isMountedRef.current) return;

      // Only show error if no cached data
      if (charts.length === 0) {
        setError("Failed to load categories. Please try again.");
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

      if (age < CACHE_DURATION && Array.isArray(data) && data.length > 0) {
        return data;
      }

      // Expired
      await AsyncStorage.removeItem(key);
      return null;
    } catch (e) {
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
      // Silent fail
    }
  }

  function onRefresh() {
    loadCategories(true);
  }

  const renderLanguageChip = ({ item }) => {
    const isActive = item.key === activeLang;
    return (
      <TouchableOpacity
        style={[styles.chip, isActive && styles.chipActive]}
        onPress={() => setActiveLang(item.key)}
        activeOpacity={0.8}
      >
        <Text style={[styles.chipText, isActive && styles.chipTextActive]}>
          {item.label}
        </Text>
      </TouchableOpacity>
    );
  };

  function navigateToPlaylist(item) {
    if (!item) return;

    const imageLink =
      item.image?.find((img) => img.quality === "500x500")?.link ||
      item.image?.[2]?.link ||
      item.image?.[1]?.link ||
      item.image?.[0]?.link ||
      "https://via.placeholder.com/500";

    const data = {
      id: item.id,
      title: item.title,
      language: item.language,
      image: imageLink,
    };

    router.push({
      pathname: "/categorysongs",
      params: { data: JSON.stringify(data) },
    });
  }

  const renderChartCard = ({ item }) => {
    const cover =
      item.image?.find((img) => img.quality === "500x500") ||
      item.image?.[2] ||
      item.image?.[1] ||
      item.image?.[0];

    return (
      <TouchableOpacity
        style={styles.card}
        activeOpacity={0.8}
        onPress={() => navigateToPlaylist(item)}
      >
        <View style={styles.cardImageWrapper}>
          <Image
            source={{ uri: cover?.link || "https://via.placeholder.com/500" }}
            style={styles.cardImage}
            defaultSource={require('../../assets/placeholder.png')} // Optional
          />
        </View>
        <Text style={styles.cardTitle} numberOfLines={2}>
          {item.title}
        </Text>
        <Text style={styles.cardSubtitle} numberOfLines={1}>
          {item.subtitle || item.language}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.root} edges={["top", "left", "right"]}>
      <StatusBar style="light" backgroundColor="#050509" />
      
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Browse Categories</Text>
        <Text style={styles.headerSubtitle}>
          Handpicked playlists and charts by language
        </Text>
      </View>

      {/* Language Chips */}
      <View style={styles.chipRow}>
        <FlatList
          data={LANGUAGES}
          keyExtractor={(item) => item.key}
          renderItem={renderLanguageChip}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipContent}
        />
      </View>

      {/* Content */}
      <View style={styles.content}>
        {/* Loading State */}
        {loading && charts.length === 0 && (
          <View style={styles.center}>
            <ActivityIndicator color="#1DB954" size="large" />
            <Text style={styles.loadingText}>
              Loading {activeLang} charts...
            </Text>
          </View>
        )}

        {/* Error State */}
        {!loading && error && charts.length === 0 && (
          <View style={styles.center}>
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity
              style={styles.retryButton}
              onPress={() => loadCategories(true)}
              activeOpacity={0.8}
            >
              <Text style={styles.retryText}>Retry</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Chart Grid */}
        {charts.length > 0 && (
          <FlatList
            data={charts}
            keyExtractor={(item) => item.id}
            renderItem={renderChartCard}
            numColumns={2}
            columnWrapperStyle={styles.row}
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
            maxToRenderPerBatch={10}
            initialNumToRender={8}
            windowSize={5}
          />
        )}

        {/* Empty State */}
        {!loading && !error && charts.length === 0 && (
          <View style={styles.center}>
            <Text style={styles.emptyText}>
              No charts available for {activeLang}
            </Text>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}


const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#050509",
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  headerTitle: {
    color: "#fff",
    fontSize: 22,
    fontWeight: "800",
  },
  headerSubtitle: {
    color: "#9a9a9a",
    fontSize: 13,
    marginTop: 4,
  },
  chipRow: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#444",
    marginRight: 8,
  },
  chipActive: {
    backgroundColor: "#1DB954",
    borderColor: "#1DB954",
  },
  chipText: {
    color: "#ccc",
    fontSize: 13,
    fontWeight: "500",
  },
  chipTextActive: {
    color: "#000",
    fontWeight: "700",
  },
  content: {
    flex: 1,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    marginTop: 10,
    color: "#9a9a9a",
  },
  errorText: {
    color: "#ff6b6b",
  },
  emptyText: {
    color: "#9a9a9a",
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 32,
    paddingTop: 8,
  },
  row: {
    justifyContent: "space-between",
    marginBottom: 18,
  },
  card: {
    flex: 1,
    marginRight: 10,
  },
  cardImageWrapper: {
    width: "100%",
    aspectRatio: 1,
    borderRadius: 14,
    overflow: "hidden",
    backgroundColor: "#151515",
    marginBottom: 8,
  },
  cardImage: {
    width: "100%",
    height: "100%",
  },
  cardTitle: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
  },
  cardSubtitle: {
    color: "#9a9a9a",
    fontSize: 11,
    marginTop: 2,
  },
});
