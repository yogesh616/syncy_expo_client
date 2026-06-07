import { LinearGradient as ExpoLinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Stop, Text } from 'react-native-svg';

const SyncyLogo = ({ size = 120 }) => {
  return (
    <View style={[styles.container, { width: size * 2.5, height: size }]}>
      <ExpoLinearGradient
        colors={['#050817', '#141833']}
       
      />
      <Svg
        width={size}
        height={size}
        viewBox="0 0 220 60"
        style={styles.svgText}
      >
        <Defs>
          <LinearGradient id="textGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor="#36E4FF" />
            <Stop offset="50%" stopColor="#6C3BFF" />
            <Stop offset="100%" stopColor="#FF4FD8" />
          </LinearGradient>
        </Defs>
        
        <Text
          x="110"
          y="42"
          textAnchor="middle"
          fontSize="48"
          fontWeight="700"
          fill="url(#textGradient)"
          fontFamily="System"
        >
          Syncy
        </Text>
      </Svg>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  darkBg: {
    position: 'absolute',
  },
  svgText: {
    position: 'absolute',
  },
});

export default SyncyLogo;
