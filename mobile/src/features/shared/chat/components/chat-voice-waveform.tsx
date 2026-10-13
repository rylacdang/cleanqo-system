import { View } from 'react-native';

const DEFAULT_HEIGHTS = [8, 16, 26, 12, 32, 20, 10, 24, 36, 18, 28, 12, 22, 30, 14, 8, 24, 16];

export function ChatVoiceWaveform({
  heights = DEFAULT_HEIGHTS,
  color,
  progress = 0,
}: {
  heights?: number[];
  color: string;
  progress?: number;
}) {
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      className="h-9 min-w-0 flex-1 flex-row items-center justify-between overflow-hidden"
    >
      {heights.map((height, index) => (
        <View
          key={index}
          style={{
            width: 3,
            height,
            borderRadius: 2,
            backgroundColor: color,
            opacity: progress === 0 || index / heights.length < progress ? 1 : 0.35,
          }}
        />
      ))}
    </View>
  );
}
