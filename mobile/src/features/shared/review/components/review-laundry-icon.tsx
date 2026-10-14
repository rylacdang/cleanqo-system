import Svg, { Circle, Path } from 'react-native-svg';
import { useTheme } from '@/theme';

export function ReviewLaundryIcon({ selected, size }: { selected: boolean; size: number }) {
  const { isDark } = useTheme();
  const outline = selected ? '#0968B9' : '#94A3B8';
  const blue = '#208BE0';
  const light = '#8DD3FF';
  const foam = '#D8F1FF';
  const fabric = isDark ? '#EAF7FF' : '#F0FAFF';
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" accessible={false}>
      <Path
        d="M7 34C1 23 9 10 21 6C31 2 43 7 43 17C43 23 38 25 35 21C33 18 34 15 30 15C24 15 20 21 22 27C24 34 34 36 41 32C37 44 16 47 7 34Z"
        fill={selected ? blue : 'none'}
        stroke={outline}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <Path
        d="M10 21C15 12 25 6 33 9C38 10 41 14 40 18C38 20 36 19 36 16C35 11 28 10 22 13C16 16 12 19 10 21Z"
        fill={selected ? foam : 'none'}
      />
      <Path
        d="M25 24L29 22H33L37 24L43 30L38 34L35 31V40H25V31L22 34L18 30Z"
        fill={selected ? fabric : 'none'}
        stroke={outline}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <Path d="M28 23C29 28 34 28 35 23" fill="none" stroke={outline} strokeWidth="2" />
      <Path
        d="M5 32C13 27 19 28 27 33C33 37 40 37 44 32C40 43 29 46 18 41C12 39 8 36 5 32Z"
        fill={selected ? blue : 'none'}
        stroke={outline}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <Path
        d="M8 33C15 30 20 32 27 36C32 39 38 40 41 37"
        fill="none"
        stroke={selected ? light : outline}
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <Circle
        cx="9"
        cy="8"
        r="4"
        fill={selected ? light : 'none'}
        stroke={selected ? blue : outline}
        strokeWidth="2"
      />
      <Path
        d="M7.5 7.5Q8 6.5 9 6.5"
        fill="none"
        stroke={selected ? '#FFFFFF' : outline}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </Svg>
  );
}
