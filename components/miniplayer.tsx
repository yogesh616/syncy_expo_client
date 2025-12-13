// components/miniplayer.tsx

import { View, Text, Image, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAudioPlayerContext } from "@/context/Context";
import Animated, { 
  useSharedValue, 
  useAnimatedStyle, 
  withSpring,
  withTiming 
} from 'react-native-reanimated';
import { useEffect } from 'react';

export default function MiniPlayer() {
  const router = useRouter();
  const { 
    currentTrack, 
    status, 
    togglePlayPause,
  } = useAudioPlayerContext();

  const translateY = useSharedValue(100);

  useEffect(() => {
    if (currentTrack) {
      translateY.value = withSpring(0, {
        damping: 15,
        stiffness: 150,
      });
    } else {
      translateY.value = withTiming(100, { duration: 200 });
    }
  }, [currentTrack]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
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
            {currentTrack.name || currentTrack.title || 'Unknown Track'}
          </Text>
          <Text style={styles.artist} numberOfLines={1}>
            {artistName}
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
    bottom: Platform.OS === 'ios' ? 88 : 64, // Tab bar height
    left: 8,
    right: 8,
    height: 56, // Compact height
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
