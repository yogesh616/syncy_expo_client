// app/(auth)/sign-in.tsx

import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Animated,
  Dimensions,
  FlatList,
  NativeScrollEvent,
  NativeSyntheticEvent,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useOAuth } from '@clerk/clerk-expo';
import { Link } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import { LinearGradient } from 'expo-linear-gradient';

WebBrowser.maybeCompleteAuthSession();
const { width, height } = Dimensions.get('window');

const slidesData = [
  {
    title: 'Discover Music',
    subtitle: 'Search songs, artists, and playlists',
    icon: 'search',
    gradient: ['#1DB954', '#1ed760'],
  },
  {
    title: 'Play Without Limits',
    subtitle: 'Background play, queue, repeat, shuffle',
    icon: 'musical-notes',
    gradient: ['#8b5cf6', '#a78bfa'],
  },
  {
    title: 'Personalized For You',
    subtitle: 'Smart recommendations that learn you',
    icon: 'heart',
    gradient: ['#ec4899', '#f472b6'],
  },
];

// Create infinite scroll data: [last, ...original, first]
const slides = [
  slidesData[slidesData.length - 1],
  ...slidesData,
  slidesData[0],
];

export default function SignInScreen() {
  const { startOAuthFlow } = useOAuth({ strategy: 'oauth_google' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [currentIndex, setCurrentIndex] = useState(1); // Start at first real slide
  const scrollX = useRef(new Animated.Value(width)).current; // Start at index 1
  const flatListRef = useRef<FlatList>(null);
  const isScrolling = useRef(false);

  // Initialize to first real slide
  useEffect(() => {
    setTimeout(() => {
      flatListRef.current?.scrollToOffset({
        offset: width,
        animated: false,
      });
    }, 100);
  }, []);

  const handleMomentumScrollEnd = (
    e: NativeSyntheticEvent<NativeScrollEvent>
  ) => {
    const offsetX = e.nativeEvent.contentOffset.x;
    const index = Math.round(offsetX / width);

    setCurrentIndex(index);

    // Handle infinite loop
    if (index === 0) {
      // Scrolled to fake last slide, jump to real last
      setTimeout(() => {
        flatListRef.current?.scrollToOffset({
          offset: width * slidesData.length,
          animated: false,
        });
        setCurrentIndex(slidesData.length);
      }, 50);
    } else if (index === slides.length - 1) {
      // Scrolled to fake first slide, jump to real first
      setTimeout(() => {
        flatListRef.current?.scrollToOffset({
          offset: width,
          animated: false,
        });
        setCurrentIndex(1);
      }, 50);
    }
  };

  async function onGoogleSignIn() {
    setLoading(true);
    setError('');

    try {
      const { createdSessionId, setActive } = await startOAuthFlow();

      if (createdSessionId) {
        await setActive({ session: createdSessionId });
      } else {
        setError('Sign in incomplete. Please try again.');
      }
    } catch (err: any) {
      if (err?.code !== 'user_cancelled') {
        setError('Google sign-in failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  }

  // Get actual dot index (0-2) for pagination
  const getActualIndex = (index: number) => {
    if (index === 0) return slidesData.length - 1;
    if (index === slides.length - 1) return 0;
    return index - 1;
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'left', 'right', 'bottom']}>
      <StatusBar style="light" backgroundColor="#050509" />
      
      {/* Animated Background Gradient */}
      <View style={styles.backgroundGradient}>
        {slidesData.map((slide, index) => {
          const actualIndex = index + 1; // Real slides start at index 1
          const inputRange = [
            (actualIndex - 1) * width,
            actualIndex * width,
            (actualIndex + 1) * width,
          ];
          const opacity = scrollX.interpolate({
            inputRange,
            outputRange: [0, 1, 0],
            extrapolate: 'clamp',
          });

          return (
            <Animated.View
              key={index}
              style={[
                StyleSheet.absoluteFillObject,
                { opacity },
              ]}
            >
              <LinearGradient
                colors={[...slide.gradient, '#050509']}
                style={StyleSheet.absoluteFillObject}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              />
            </Animated.View>
          );
        })}
      </View>

      <View style={styles.container}>
        {/* Brand Logo */}
        <View style={styles.brandContainer}>
          <View style={styles.logoCircle}>
            <Ionicons name="musical-notes" size={40} color="#fff" />
          </View>
          <Text style={styles.brandName}>Syncy</Text>
        </View>

        {/* Carousel Section */}
        <View style={styles.carouselContainer}>
          <Animated.FlatList
            ref={flatListRef}
            data={slides}
            keyExtractor={(_, i) => i.toString()}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            decelerationRate="fast"
            snapToAlignment="center"
            bounces={false}
            scrollEventThrottle={16}
            onScroll={Animated.event(
              [{ nativeEvent: { contentOffset: { x: scrollX } } }],
              { useNativeDriver: false }
            )}
            onMomentumScrollEnd={handleMomentumScrollEnd}
            renderItem={({ item, index }) => {
              const inputRange = [
                (index - 1) * width,
                index * width,
                (index + 1) * width,
              ];

              const scale = scrollX.interpolate({
                inputRange,
                outputRange: [0.8, 1, 0.8],
                extrapolate: 'clamp',
              });

              const opacity = scrollX.interpolate({
                inputRange,
                outputRange: [0.4, 1, 0.4],
                extrapolate: 'clamp',
              });

              return (
                <View style={styles.slide}>
                  <Animated.View
                    style={[
                      styles.slideContent,
                      { transform: [{ scale }], opacity },
                    ]}
                  >
                    <View style={styles.iconContainer}>
                      <Ionicons name={item.icon as any} size={72} color="#fff" />
                    </View>
                    <Text style={styles.slideTitle}>{item.title}</Text>
                    <Text style={styles.slideSubtitle}>{item.subtitle}</Text>
                  </Animated.View>
                </View>
              );
            }}
          />

          {/* Pagination Dots */}
          <View style={styles.pagination}>
            {slidesData.map((_, i) => {
              const actualIndex = getActualIndex(currentIndex);
              const isActive = i === actualIndex;

              return (
                <Animated.View
                  key={i}
                  style={[
                    styles.dot,
                    {
                      width: isActive ? 24 : 8,
                      opacity: isActive ? 1 : 0.3,
                    },
                  ]}
                />
              );
            })}
          </View>
        </View>

        {/* Bottom Section */}
        <View style={styles.bottomSection}>
          {/* Error Message */}
          {error ? (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle" size={18} color="#ff6b6b" />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          {/* Google Sign In Button */}
          <TouchableOpacity
            style={[styles.googleButton, loading && styles.buttonDisabled]}
            onPress={onGoogleSignIn}
            disabled={loading}
            activeOpacity={0.8}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Ionicons name="logo-google" size={24} color="#fff" />
                <Text style={styles.googleButtonText}>Continue with Google</Text>
              </>
            )}
          </TouchableOpacity>

          {/* Divider */}
          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>or</Text>
            <View style={styles.dividerLine} />
          </View>

          {/* Footer */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>Don't have an account? </Text>
            <Link href="/(auth)/sign-up" asChild>
              <TouchableOpacity>
                <Text style={styles.link}>Sign Up</Text>
              </TouchableOpacity>
            </Link>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}



const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#050509',
  },
  backgroundGradient: {
    ...StyleSheet.absoluteFillObject,
  },
  container: {
    flex: 1,
    paddingHorizontal: 24,
  },
  brandContainer: {
    alignItems: 'center',
    marginTop: 40,
    marginBottom: 20,
  },
  logoCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#1DB954',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#1DB954',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 16,
    elevation: 10,
  },
  brandName: {
    color: '#fff',
    fontSize: 36,
    fontWeight: '900',
    marginTop: 16,
    letterSpacing: -1,
  },
  carouselContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  slide: {
    width,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
  },
  slideContent: {
    alignItems: 'center',
    width: '100%',
  },
  iconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 32,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  slideTitle: {
    color: '#fff',
    fontSize: 28,
    fontWeight: '800',
    marginBottom: 12,
    textAlign: 'center',
  },
  slideSubtitle: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
  },
  pagination: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 32,
    gap: 8,
  },
  dot: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#fff',
  },
  bottomSection: {
    paddingBottom: 20,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 107, 107, 0.15)',
    borderWidth: 1,
    borderColor: '#ff6b6b',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  errorText: {
    color: '#ff6b6b',
    fontSize: 14,
    marginLeft: 10,
    flex: 1,
  },
  googleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 30,
    padding: 18,
    gap: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
    marginTop: 8
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  googleButtonText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 24,
    gap: 16,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  dividerText: {
    color: 'rgba(255, 255, 255, 0.5)',
    fontSize: 14,
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  footerText: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 15,
  },
  link: {
    color: '#1DB954',
    fontSize: 15,
    fontWeight: '700',
  },
});
