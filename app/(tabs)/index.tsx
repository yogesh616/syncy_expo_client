// app/(tabs)/index.jsx - Right-side drawer with smooth transitions

import { useAudioPlayerContext } from "@/context/Context";
import { useAuth, useClerk, useUser } from '@clerk/clerk-expo';
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import { router } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  FlatList,
  Image,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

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
  const { recentPlayedTracks, playTrack, currentTrack } = useAudioPlayerContext();
 

 
  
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
    //  console.error('Sign out error:', err);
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

      const isPlaying = currentTrack?.id === item.id;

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
        <Text style={styles.recentTitle} numberOfLines={1}>
          {item.name.replace(/&quot;/g, '"')}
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
            <Text style={styles.appTitle}><Text style={{color: "#898989"}}>S</Text>yncy</Text>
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
    <Pressable style={styles.overlay} onPress={toggleDrawer}>
      <Animated.View
        style={[styles.overlayBackground, { opacity: overlayAnim }]}
      />
    </Pressable>

    {/* Drawer Panel */}
    <Animated.View
      style={[styles.drawer, { transform: [{ translateX: slideAnim }] }]}
    >
      <SafeAreaView style={styles.drawerContent} edges={["top", "right"]}>
        {/* Header */}
        <View style={styles.drawerHeader}>
          <Text style={styles.drawerTitle}>Menu</Text>
          <TouchableOpacity
            onPress={toggleDrawer}
            style={styles.closeButton}
            activeOpacity={0.7}
          >
            <Text style={styles.closeIcon}>×</Text>
          </TouchableOpacity>
        </View>

        {/* User Info */}
        <View style={styles.userSection}>
          <View style={styles.avatarContainer}>
            {user?.imageUrl ? (
              <Image source={{ uri: user.imageUrl }} style={styles.avatar} />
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

        <View style={styles.divider} />

        {/* Scrollable Menu */}
        <ScrollView
          style={styles.menuScrollView}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.menuItems}>
            {/* Account Section */}
            <View style={styles.sectionHeader}>
              <Text style={{opacity: 0}}>Account</Text>
            </View>

           
          { /*
            <TouchableOpacity
              style={styles.menuItem}
              activeOpacity={0.7}
              onPress={() => {
                // Navigate to settings
                toggleDrawer();
              }}
            >
              <View style={styles.menuItemIconContainer}>
                <Text style={styles.menuItemIcon}>⚙️</Text>
              </View>
              <View style={styles.menuItemContent}>
                <Text style={styles.menuItemText}>Settings</Text>
                <Text style={styles.menuItemSubtext}>
                  Preferences & privacy
                </Text>
              </View>
              <Text style={styles.menuItemChevron}>›</Text>
            </TouchableOpacity>
 */}
            {/* Support Section */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionHeaderText}>Support</Text>
            </View>

            <TouchableOpacity
              style={styles.menuItem}
              activeOpacity={0.7}
              onPress={() => {
                Linking.openURL(`mailto:coding7691@gmail.com?subject=Syncy App Feedback from (${user?.username ||  user?.fullName ||  user?.firstName || ""})`);
                toggleDrawer();
              }}
            >
              <View style={styles.menuItemIconContainer}>
                <Text style={styles.menuItemIcon}>💬</Text>
              </View>
              <View style={styles.menuItemContent}>
                <Text style={styles.menuItemText}>Send Feedback</Text>
                <Text style={styles.menuItemSubtext}>
                  Help us improve
                </Text>
              </View>
              <Text style={styles.menuItemChevron}>›</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.menuItem}
              activeOpacity={0.7}
              onPress={() => {
                Linking.openURL('https://yogeshsaini.vercel.app/');
                toggleDrawer();
              }}
            >
              <View style={styles.menuItemIconContainer}>
                <Text style={styles.menuItemIcon}>👨‍💻</Text>
              </View>
              <View style={styles.menuItemContent}>
                <Text style={styles.menuItemText}>Developer</Text>
                <Text style={styles.menuItemSubtext}>
                  Visit portfolio
                </Text>
              </View>
              <Text style={styles.menuItemChevron}>›</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.menuItem}
              activeOpacity={0.7}
              onPress={() => {
                // Navigate to about
                toggleDrawer();
              }}
            >
              <View style={styles.menuItemIconContainer}>
                <Text style={styles.menuItemIcon}>ℹ️</Text>
              </View>
              <View style={styles.menuItemContent}>
                <Text style={styles.menuItemText}>About</Text>
                <Text style={styles.menuItemSubtext}>
                  App info & licenses
                </Text>
              </View>
              <Text style={styles.menuItemChevron}>›</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>

        {/* Footer */}
        <View style={styles.drawerFooter}>
          <TouchableOpacity
            style={styles.signOutButton}
            activeOpacity={0.8}
            onPress={handleSignOut}
          >
            <Text style={styles.signOutIcon}>🚪</Text>
            <Text style={styles.signOutText}>Sign Out</Text>
          </TouchableOpacity>
          <Text style={styles.versionText}>Version 1.0.0</Text>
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
    position: "relative"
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
    width: 120,
    height: 120,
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

  // Drawer Styles
  drawerContainer: {
    flex: 1,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
  },
  overlayBackground: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
  },
  drawer: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: 320,
    backgroundColor: '#141414',
    borderTopLeftRadius: 24,
    borderBottomLeftRadius: 24,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: -4, height: 0 },
        shadowOpacity: 0.5,
        shadowRadius: 16,
      },
      android: {
        elevation: 24,
      },
    }),
  },
  drawerContent: {
    flex: 1,
  },
  drawerHeader: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#242424',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeIcon: {
    fontSize: 24,
    color: '#fff',
    fontWeight: '300',
  },
  drawerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: 0.5,
  },
  userSection: {
    paddingHorizontal: 20,
    paddingVertical: 20,
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 16,
  },
  avatarContainer: {
    marginBottom: 14,
    ...Platform.select({
      ios: {
        shadowColor: '#1DB954',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.4,
        shadowRadius: 12,
      },
      android: {
        elevation: 8,
      },
    }),
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 3,
   
  },
  avatarPlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#1DB954',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#15a045',
  },
  avatarText: {
    fontSize: 32,
    fontWeight: '800',
    color: '#fff',
  },
  userName: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 4,
    textAlign: 'center',
  },
  userEmail: {
    fontSize: 12,
    color: '#888',
    textAlign: 'center',
  },
  divider: {
    height: 1,
    backgroundColor: '#242424',
    marginVertical: 16,
    marginHorizontal: 16,
  },
  menuScrollView: {
    flex: 1,
  },
  menuItems: {
    paddingTop: 4,
    paddingBottom: 12,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    marginHorizontal: 16,
    marginBottom: 6,
    borderRadius: 12,
    backgroundColor: '#1a1a1a',
  },
  menuItemPressed: {
    backgroundColor: '#242424',
  },
  menuItemIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#242424',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  menuItemIcon: {
    fontSize: 20,
  },
  menuItemContent: {
    flex: 1,
  },
  menuItemText: {
    fontSize: 15,
    color: '#fff',
    fontWeight: '600',
    marginBottom: 2,
  },
  menuItemSubtext: {
    fontSize: 11,
    color: '#666',
  },
  menuItemChevron: {
    fontSize: 18,
    color: '#444',
  },
  sectionHeader: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    marginTop: 8,
  },
  sectionHeaderText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#666',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  drawerFooter: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: '#242424',
  },
  signOutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#d32f2f',
    paddingVertical: 16,
    borderRadius: 14,
    ...Platform.select({
      ios: {
        shadowColor: '#d32f2f',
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
    fontSize: 18,
    marginRight: 10,
  },
  signOutText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: 0.5,
  },
  versionText: {
    textAlign: 'center',
    fontSize: 11,
    color: '#444',
    marginTop: 12,
    fontWeight: '600',
  },
});
