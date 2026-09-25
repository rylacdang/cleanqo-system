import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

export const BubblesAmbientBackground = React.memo(function BubblesAmbientBackground() {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg height="100%" width="100%">
        <Defs>
          <LinearGradient id="bubblesBgGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor="#E0F2FE" stopOpacity="0.65" />
            <Stop offset="42%" stopColor="#FFFFFF" stopOpacity="1" />
            <Stop offset="85%" stopColor="#F0FDF4" stopOpacity="0.45" />
            <Stop offset="100%" stopColor="#DCFCE7" stopOpacity="0.3" />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#bubblesBgGrad)" />
      </Svg>
    </View>
  );
});
