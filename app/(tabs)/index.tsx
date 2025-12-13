// app/(tabs)/index.jsx - Right-side drawer with smooth transitions

import React, { useEffect, useState, useRef } from "react";
import {
  View,
  Text,
  Image,
  FlatList,
  ActivityIndicator,
  StyleSheet,
  TouchableOpacity,
  Platform,
  Modal,
  Animated,
  Pressable,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import { useAudioPlayerContext } from "@/context/Context";
import { useUser, useAuth, useClerk } from '@clerk/clerk-expo';

const API_URL = process.env.EXPO_PUBLIC_API_URL;
const CACHE_KEY = "top_artists";

export default function Index() {
  const [artists, setArtists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [drawerVisible, setDrawerVisible] = useState(false);
  
  const { user } = useUser();
  const { userId } = useAuth();
  const { signOut } = useClerk();
  const abortControllerRef = useRef(null);
  const { recentPlayedTracks, playTrack } = useAudioPlayerContext();


  
  // Animation refs
  const slideAnim = useRef(new Animated.Value(300)).current;
  const overlayAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (drawerVisible) {
      Animated.parallel([
        Animated.spring(slideAnim, {
          toValue: 0,
          useNativeDriver: true,
          damping: 20,
          stiffness: 90,
        }),
        Animated.timing(overlayAnim, {
          toValue: 1,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.spring(slideAnim, {
          toValue: 300,
          useNativeDriver: true,
          damping: 25,
          stiffness: 120,
        }),
        Animated.timing(overlayAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [drawerVisible]);

  const handleSignOut = async () => {
    try {
      await signOut();
      router.replace('/(auth)/sign-in');
    } catch (err) {
      console.error('Sign out error:', err);
    }
  };

  const toggleDrawer = () => setDrawerVisible(!drawerVisible);

  useEffect(() => {
    let isMounted = true;

    const fetchArtists = async () => {
      try {
        const cached = await AsyncStorage.getItem(CACHE_KEY);
        if (cached && isMounted) {
          setArtists(JSON.parse(cached));
          setLoading(false);
        }
      } catch (e) {
        // Silent fail
      }

      if (abortControllerRef.current) abortControllerRef.current.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      try {
        const { data } = await axios.get(API_URL, { signal: controller.signal });

        if (!isMounted) return;

        const artistsData = data.top_artists || [];
        setArtists(artistsData);
        setError(null);

        try {
          await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(artistsData));
        } catch (e) {
          // Silent fail
        }
      } catch (e) {
        if (axios.isCancel(e) || e.name === "CanceledError") return;

        if (!isMounted) return;

        if (artists.length === 0) {
          setError("Failed to load artists.");
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchArtists();

    return () => {
      isMounted = false;
      if (abortControllerRef.current) abortControllerRef.current.abort();
    };
  }, []);

  function goToArtistPage(perma_url, artistData) {
    const token = perma_url.split("/").pop();
    const { name, subtitle, image, follower_count } = artistData;

    router.push({
      pathname: "/artist",
      params: { token, name, subtitle, image, follower_count },
    });
  }

  const renderRecentSong = ({ item }) => {
    const cover =
      item.image?.find((img) => img.quality === "500x500") ||
      item.image?.[2] ||
      item.image?.[1] ||
      item.image?.[0];

    return (
      <TouchableOpacity
        style={styles.recentCard}
        onPress={() => {
          playTrack(item);
          router.push("/player");
        }}
        activeOpacity={0.8}
      >
        <View style={styles.recentImageWrapper}>
          <Image
            source={{ uri: cover?.link || "https://via.placeholder.com/120" }}
            style={styles.recentImage}
          />
        </View>
        <Text style={styles.recentTitle} numberOfLines={1}>
          {item.name}
        </Text>
        <Text style={styles.recentArtist} numberOfLines={1}>
          {item.primaryArtists}
        </Text>
      </TouchableOpacity>
    );
  };

  const renderArtist = ({ item }) => (
    <TouchableOpacity
      style={styles.artistCard}
      onPress={() => goToArtistPage(item.perma_url, item)}
      activeOpacity={0.8}
    >
      <View style={styles.artistImageWrapper}>
        <Image
          source={{ uri: item.image || "https://via.placeholder.com/140" }}
          style={styles.artistImage}
        />
      </View>
      <Text style={styles.artistName} numberOfLines={1}>
        {item.name}
      </Text>
    </TouchableOpacity>
  );

  const getUserDisplayName = () => {
    if (!user) return 'User';
    return user.username || 
           user.fullName || 
           user.firstName || 
           user.primaryEmailAddress?.emailAddress?.split('@')[0] || 
           'User';
  };

  return (
    <SafeAreaView style={styles.root} edges={["top", "left", "right"]}>
      <View style={styles.container}>
        {/* Header with Menu Button on Right */}
        <View style={styles.header}>
          <View style={styles.headerContent}>
            <Text style={styles.appTitle}>Syncy</Text>
            <Text style={styles.appSubtitle}>
              Dive into your favorite artists. Curated vibes, just for you.
            </Text>
          </View>

          <TouchableOpacity 
            onPress={toggleDrawer}
            style={styles.menuButton}
            activeOpacity={0.7}
          >
            <View style={styles.menuIconBar} />
            <View style={styles.menuIconBar} />
            <View style={styles.menuIconBar} />
          </TouchableOpacity>
        </View>

        {/* Content */}
        {loading && artists.length === 0 ? (
          <View style={styles.centerContent}>
            <ActivityIndicator color="#1DB954" size="large" />
            <Text style={styles.loadingText}>Tuning your soundscape...</Text>
          </View>
        ) : !loading && error && artists.length === 0 ? (
          <View style={styles.centerContent}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : (
          <FlatList
            ListHeaderComponent={
              <>
                {recentPlayedTracks.length > 0 && (
                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Recently Played</Text>
                    <FlatList
                      data={recentPlayedTracks}
                      keyExtractor={(item) => item.id}
                      renderItem={renderRecentSong}
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.recentList}
                    />
                  </View>
                )}
                <Text style={styles.sectionTitle}>Top Artists for You</Text>
              </>
            }
            data={artists}
            keyExtractor={(item) => item.artistid}
            renderItem={renderArtist}
            numColumns={2}
            columnWrapperStyle={styles.row}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>

      {/* Right-Side Off-Canvas Drawer */}
      <Modal
        visible={drawerVisible}
        transparent
        animationType="none"
        onRequestClose={toggleDrawer}
        statusBarTranslucent
      >
        <View style={styles.drawerContainer}>
          {/* Overlay */}
          <Pressable 
            style={styles.overlay} 
            onPress={toggleDrawer}
          >
            <Animated.View 
              style={[
                styles.overlayBackground,
                { opacity: overlayAnim }
              ]} 
            />
          </Pressable>

          {/* Drawer Panel - Right Side */}
          <Animated.View 
            style={[
              styles.drawer,
              { transform: [{ translateX: slideAnim }] }
            ]}
          >
            <SafeAreaView style={styles.drawerContent} edges={['top', 'right']}>
              {/* Close Button */}
              <TouchableOpacity 
                onPress={toggleDrawer}
                style={styles.closeButton}
                activeOpacity={0.7}
              >
                <Text style={styles.closeIcon}>×</Text>
              </TouchableOpacity>

              {/* User Info Section */}
              <View style={styles.userSection}>
                <View style={styles.avatarContainer}>
                  {user?.imageUrl ? (
                    <Image 
                      source={{ uri: user.imageUrl }} 
                      style={styles.avatar}
                    />
                  ) : (
                    <View style={styles.avatarPlaceholder}>
                      <Text style={styles.avatarText}>
                        {getUserDisplayName().charAt(0).toUpperCase()}
                      </Text>
                    </View>
                  )}
                </View>
                <Text style={styles.userName}>{getUserDisplayName()}</Text>
                {user?.primaryEmailAddress?.emailAddress && (
                  <Text style={styles.userEmail}>
                    {user.primaryEmailAddress.emailAddress}
                  </Text>
                )}
              </View>

              {/* Divider */}
              <View style={styles.divider} />

              {/* Menu Items */}
              <View style={styles.menuItems}>
                <TouchableOpacity 
                  style={styles.menuItem}
                  activeOpacity={0.7}
                 
                >
                  <Text style={styles.menuItemIcon}>👤</Text>
                  <Text style={styles.menuItemText}>Profile</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  style={styles.menuItem}
                  activeOpacity={0.7}
                 
                >
                  <Text style={styles.menuItemIcon}>⚙️</Text>
                  <Text style={styles.menuItemText}>Settings</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  style={styles.menuItem}
                  activeOpacity={0.7}
                  
                >
                  <Text style={styles.menuItemIcon}>ℹ️</Text>
                  <Text style={styles.menuItemText}>About</Text>
                </TouchableOpacity>
              </View>

              {/* Sign Out Button */}
              <View style={styles.drawerFooter}>
                <TouchableOpacity 
                  style={styles.signOutButton}
                  activeOpacity={0.8}
                  onPress={handleSignOut}
                >
                  <Text style={styles.signOutIcon}>🚪</Text>
                  <Text style={styles.signOutText}>Sign Out</Text>
                </TouchableOpacity>
              </View>
            </SafeAreaView>
          </Animated.View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#242424",
  },
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  headerContent: {
    flex: 1,
  },
  menuButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'flex-end',
    marginLeft: 12,
    marginTop: 4,
  },
  menuIconBar: {
    width: 24,
    height: 3,
    backgroundColor: '#fff',
    marginBottom: 5,
    borderRadius: 2,
  },
  appTitle: {
    fontSize: 28,
    fontWeight: "800",
    color: "#fff",
    letterSpacing: 1,
  },
  appSubtitle: {
    marginTop: 6,
    fontSize: 14,
    color: "#b3b3b3",
  },
  centerContent: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    marginTop: 10,
    color: "#b3b3b3",
  },
  errorText: {
    color: "#ff6b6b",
  },
  section: {
    marginBottom: 24,
    paddingHorizontal: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#fff",
    marginBottom: 12,
    paddingHorizontal: 16,
  },
  recentList: {
    paddingRight: 16,
  },
  recentCard: {
    width: 120,
    marginRight: 12,
  },
  recentImageWrapper: {
    width: 120,
    height: 120,
    borderRadius: 8,
    overflow: "hidden",
    backgroundColor: "#333",
    marginBottom: 8,
  },
  recentImage: {
    width: "100%",
    height: "100%",
  },
  recentTitle: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 2,
  },
  recentArtist: {
    color: "#b3b3b3",
    fontSize: 11,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: Platform.OS === "ios" ? 100 : 80,
  },
  row: {
    justifyContent: "space-between",
    marginBottom: 18,
  },
  artistCard: {
    flex: 1,
    alignItems: "center",
  },
  artistImageWrapper: {
    width: 140,
    height: 140,
    borderRadius: 70,
    overflow: "hidden",
    marginBottom: 8,
    backgroundColor: "#222",
  },
  artistImage: {
    width: "100%",
    height: "100%",
    borderRadius: 70,
  },
  artistName: {
    color: "#f5f5f5",
    fontSize: 14,
    fontWeight: "600",
    textAlign: "center",
  },

  // Drawer Styles - Right Side
  drawerContainer: {
    flex: 1,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
  },
  overlayBackground: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
  },
  drawer: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: 300,
    backgroundColor: '#1a1a1a',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: -2, height: 0 },
        shadowOpacity: 0.4,
        shadowRadius: 12,
      },
      android: {
        elevation: 20,
      },
    }),
  },
  drawerContent: {
    flex: 1,
  },
  closeButton: {
    alignSelf: 'flex-start',
    padding: 12,
    marginLeft: 8,
    marginTop: 4,
  },
  closeIcon: {
    fontSize: 40,
    color: '#fff',
    fontWeight: '200',
    lineHeight: 40,
  },
  userSection: {
    paddingHorizontal: 24,
    paddingVertical: 24,
    alignItems: 'center',
  },
  avatarContainer: {
    marginBottom: 16,
    ...Platform.select({
      ios: {
        shadowColor: '#1DB954',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
      },
      android: {
        elevation: 8,
      },
    }),
  },
  avatar: {
    width: 90,
    height: 90,
    borderRadius: 45,
    borderWidth: 3,
    borderColor: '#1DB954',
  },
  avatarPlaceholder: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: '#1DB954',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#15a045',
  },
  avatarText: {
    fontSize: 36,
    fontWeight: '800',
    color: '#fff',
  },
  userName: {
    fontSize: 22,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 6,
    textAlign: 'center',
  },
  userEmail: {
    fontSize: 13,
    color: '#b3b3b3',
    textAlign: 'center',
  },
  divider: {
    height: 1,
    backgroundColor: '#333',
    marginVertical: 12,
  },
  menuItems: {
    flex: 1,
    paddingTop: 12,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 18,
    paddingHorizontal: 24,
    borderRadius: 8,
    marginHorizontal: 12,
    marginBottom: 4,
  },
  menuItemIcon: {
    fontSize: 22,
    marginRight: 16,
  },
  menuItemText: {
    fontSize: 16,
    color: '#fff',
    fontWeight: '600',
  },
  drawerFooter: {
    paddingHorizontal: 24,
    paddingVertical: 24,
    borderTopWidth: 1,
    borderTopColor: '#333',
  },
  signOutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ff4444',
    paddingVertical: 16,
    borderRadius: 12,
    ...Platform.select({
      ios: {
        shadowColor: '#ff4444',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
      },
      android: {
        elevation: 6,
      },
    }),
  },
  signOutIcon: {
    fontSize: 20,
    marginRight: 10,
  },
  signOutText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: 0.5,
  },
});
