// app/_layout.tsx

import { useEffect } from "react";
import { Stack, useRouter, useSegments } from "expo-router";
import { View, Text, ActivityIndicator } from "react-native";
import { ErrorBoundary } from "react-error-boundary";
import { ClerkProvider, ClerkLoaded, useAuth } from '@clerk/clerk-expo';
import * as SecureStore from 'expo-secure-store';
import { AudioPlayerProvider } from "../context/Context";
import MiniPlayer from "@/components/miniplayer";


// Token cache for Clerk
const tokenCache = {
  async getToken(key: string) {
    try {
      return await SecureStore.getItemAsync(key);
    } catch (err) {
     // console.error('SecureStore get error:', err);
      return null;
    }
  },
  async saveToken(key: string, value: string) {
    try {
      return await SecureStore.setItemAsync(key, value);
    } catch (err) {
     // console.error('SecureStore save error:', err);
    }
  },
};

function ErrorFallback({ error, resetErrorBoundary }: any) {
  return (
    <View style={{ 
      flex: 1, 
      justifyContent: "center", 
      alignItems: "center", 
      backgroundColor: "#050509", 
      padding: 20 
    }}>
      <Text style={{ 
        color: "#fff", 
        fontSize: 18, 
        fontWeight: "bold", 
        marginBottom: 8 
      }}>
        App Error
      </Text>
      <Text style={{ 
        color: "#ff6b6b", 
        textAlign: "center",
        marginBottom: 20
      }}>
        {error?.message || "Something went wrong"}
      </Text>
      <Text 
        style={{ 
          color: "#1DB954", 
          fontWeight: "600",
          textDecorationLine: "underline" 
        }}
        onPress={resetErrorBoundary}
      >
        Try Again
      </Text>
    </View>
  );
}

// Navigation protection logic
function InitialLayout() {
  const { isSignedIn, isLoaded } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (!isLoaded) return;

    const inAuthGroup = segments[0] === "(auth)";

  //  console.log('Auth state:', { isSignedIn, inAuthGroup, segments });

    if (isSignedIn && inAuthGroup) {
      // User is signed in but viewing auth screens - redirect to app
      router.replace("/(tabs)");
    } else if (!isSignedIn && !inAuthGroup) {
      // User is not signed in but trying to access protected routes
      router.replace("/(auth)/sign-in");
    }
  }, [isSignedIn, isLoaded, segments]);

  // Show loading while Clerk initializes
  if (!isLoaded) {
    return (
      <View style={{ 
        flex: 1, 
        justifyContent: "center", 
        alignItems: "center", 
        backgroundColor: "#050509" 
      }}>
        <ActivityIndicator color="#1DB954" size="large" />
        <Text style={{ color: "#fff", marginTop: 12 }}>Loading...</Text>
      </View>
    );
  }

  return (
    <AudioPlayerProvider>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="artist" />
        <Stack.Screen name="songs" />
        <Stack.Screen name="categorysongs" />
        <Stack.Screen 
          name="player" 
          options={{ presentation: "modal" }}
        />
        <Stack.Screen name="(auth)/sign-in" />
        <Stack.Screen name="(auth)/sign-up" />
        <Stack.Screen name="oauth-native-callback" />
      </Stack>
      <MiniPlayer />
    </AudioPlayerProvider>
  );
}

export default function RootLayout() {
  const publishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY;

  if (!publishableKey) {
    throw new Error('Missing EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY in .env');
  }

  return (
    <ErrorBoundary FallbackComponent={ErrorFallback}>
      <ClerkProvider 
        publishableKey={publishableKey}
        tokenCache={tokenCache}
      >
        <InitialLayout />
      </ClerkProvider>
    </ErrorBoundary>
  );
}
