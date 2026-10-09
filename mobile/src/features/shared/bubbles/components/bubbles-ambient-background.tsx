import { themeStyle, themeColor, useTheme } from '@/theme';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

export const BubblesAmbientBackground = React.memo(function BubblesAmbientBackground() {
  useTheme();
  return (
    <View style={themeStyle(StyleSheet.absoluteFill)} pointerEvents="none">
      <Svg height="100%" width="100%">
        <Defs>
          <LinearGradient id="bubblesBgGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor={themeColor('#E0F2FE', 'background')} stopOpacity="0.65" />
            <Stop offset="42%" stopColor={themeColor('#FFFFFF', 'background')} stopOpacity="1" />
            <Stop offset="85%" stopColor={themeColor('#F0FDF4', 'background')} stopOpacity="0.45" />
            <Stop offset="100%" stopColor={themeColor('#DCFCE7', 'background')} stopOpacity="0.3" />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#bubblesBgGrad)" />
      </Svg>
    </View>
  );
});
