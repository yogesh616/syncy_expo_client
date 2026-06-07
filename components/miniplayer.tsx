// components/miniplayer.tsx

import { useAudioPlayerContext } from "@/context/Context";
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Image, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

export default function MiniPlayer() {
  const router = useRouter();
  const { 
    currentTrack, 
    status, 
    togglePlayPause,
  } = useAudioPlayerContext();

  const translateY = useSharedValue(100);
  const opacity = useSharedValue(0);
  const scale = useSharedValue(0.85);

  useEffect(() => {
    if (currentTrack) {
      // Entry animation: slide up + fade in + scale up with slight bounce
      translateY.value = withSpring(0, {
        damping: 18,
        stiffness: 120,
        mass: 0.8,
      });
      
      opacity.value = withTiming(1, {
        duration: 300,
        easing: Easing.out(Easing.ease),
      });
      
      scale.value = withSequence(
        withTiming(1.05, { duration: 200, easing: Easing.out(Easing.cubic) }),
        withSpring(1, { damping: 12, stiffness: 150 })
      );
    } else {
      // Exit animation: slide down + fade out + scale down
      translateY.value = withTiming(100, { 
        duration: 250,
        easing: Easing.in(Easing.ease),
      });
      
      opacity.value = withTiming(0, { 
        duration: 200,
        easing: Easing.in(Easing.ease),
      });
      
      scale.value = withTiming(0.85, { 
        duration: 200,
        easing: Easing.in(Easing.cubic),
      });
    }
  }, [currentTrack]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: translateY.value },
      { scale: scale.value },
    ],
    opacity: opacity.value,
  }));

  if (!currentTrack) return null;

  const albumArt = 
    currentTrack.image?.find((img) => img.quality === "150x150")?.link ||
    currentTrack.image?.[2]?.link || 
    currentTrack.image?.[1]?.link || 
    currentTrack.image?.[0]?.link ||
    'https://via.placeholder.com/150';

  const isPlaying = status?.playing || false;

  const artistName = 
    currentTrack.artists?.primary?.[0]?.name || 
    currentTrack.primaryArtists ||
    currentTrack.artist || 
    'Unknown Artist';

  return (
    <Animated.View style={[styles.container, animatedStyle]}>
      <TouchableOpacity 
        style={styles.content}
        onPress={() => router.push('/player')}
        activeOpacity={0.95}
      >
        {/* Album Art */}
        <Image 
          source={{ uri: albumArt }} 
          style={styles.albumArt}
        />
        
        {/* Track Info */}
        <View style={styles.info}>
          <Text style={styles.title} numberOfLines={1}>
            {currentTrack.name.replace(/&quot;/g, '"') || currentTrack.title.replace(/&quot;/g, '"') || 'Unknown Track'}
          </Text>
          <Text style={styles.artist} numberOfLines={1}>
            {artistName.replace(/&quot;/g, '"')}
          </Text>
        </View>

        {/* Play/Pause Button */}
        <TouchableOpacity 
          onPress={(e) => {
            e.stopPropagation();
            togglePlayPause();
          }}
          style={styles.playButton}
        >
          <Ionicons 
            name={isPlaying ? 'pause' : 'play'} 
            size={22} 
            color="#fff" 
          />
        </TouchableOpacity>
      </TouchableOpacity>

      {/* Progress Bar */}
      {status?.isLoaded && status?.duration > 0 && (
        <View style={styles.progressBarContainer}>
          <View 
            style={[
              styles.progressBar, 
              { 
                width: `${((status.currentTime || 0) / (status.duration || 1)) * 100}%` 
              }
            ]} 
          />
        </View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 96 : 96,
    left: 8,
    right: 8,
    height: 56,
    backgroundColor: '#1a1a1a',
    borderRadius: 8,
    overflow: 'hidden',
    zIndex: 100,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    height: 56,
  },
  albumArt: {
    width: 40,
    height: 40,
    borderRadius: 4,
    backgroundColor: '#2a2a2a',
  },
  info: {
    flex: 1,
    marginLeft: 10,
    justifyContent: 'center',
  },
  title: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 2,
  },
  artist: {
    color: '#9a9a9a',
    fontSize: 11,
  },
  playButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 4,
  },
  progressBarContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: '#333',
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#1DB954',
  },
});
