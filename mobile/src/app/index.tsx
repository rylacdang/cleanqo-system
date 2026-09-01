import { Text, View } from 'react-native';

export default function HomeScreen() {
  return (
    <View className="flex-1 items-center justify-center bg-white p-6">
      <Text className="text-3xl font-bold text-primary">Cleanqo</Text>
      <Text className="mt-2 text-base text-gray-500">
        Edit src/app/index.tsx to build your screen.
      </Text>
    </View>
  );
}
