// app/oauth-native-callback.tsx

import { useEffect } from 'react';
import { View, ActivityIndicator, Text } from 'react-native';

export default function OAuthNativeCallback() {
  useEffect(() => {
    // Clerk handles OAuth callback automatically
    // The InitialLayout will redirect once auth state updates
  }, []);

  return (
    <View style={{ 
      flex: 1, 
      justifyContent: 'center', 
      alignItems: 'center', 
      backgroundColor: '#050509' 
    }}>
      <ActivityIndicator size="large" color="#1DB954" />
      <Text style={{ color: '#fff', marginTop: 16, fontSize: 16 }}>
        Completing authentication...
      </Text>
    </View>
  );
}
