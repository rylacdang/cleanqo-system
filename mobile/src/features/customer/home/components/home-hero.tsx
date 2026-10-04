import { useOperationStore } from '@/store/use-operation-store';
import { useTranslation } from '@/localization';
import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { Image } from 'expo-image';
import Feather from '@expo/vector-icons/Feather';
import { customerHomeStyles as styles } from './home-styles';

const CUSTOMER_MASCOT = require('../../../../../assets/images/mascots/side-angle-pose.avif');

interface CustomerHomeHeroProps {
  onBookPress: () => void;
}

export const CustomerHomeHero = React.memo(function CustomerHomeHero({
  onBookPress,
}: CustomerHomeHeroProps) {
  const { t } = useTranslation();
  const operationOpen = useOperationStore((state) => state.status?.is_open === true);
  return (
    <View className="px-5 pt-8">
      <View style={styles.heroCard}>
        {/* Right: Prominent 3D Mascot Illustration */}
        <View style={styles.heroMascotPopout} pointerEvents="none">
          <View style={styles.heroMascotBodyClip}>
            <Image
              source={CUSTOMER_MASCOT}
              accessibilityLabel={t('CleanQo mascot holding fresh laundry')}
              style={[styles.heroMascotImage, styles.heroMascotBodyImage]}
              contentFit="contain"
            />
          </View>
        </View>

        {/* Left: Customer booking details and primary action */}
        <View style={styles.heroContentRight}>
          <Text
            className="text-[17px] font-black text-white leading-tight"
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
          >
            {t('Laundry made easy')}
          </Text>
          <Text className="mt-1 text-xs font-semibold text-white/90 leading-4" numberOfLines={1}>
            {t('We do the laundry.')}
          </Text>

          <TouchableOpacity
            disabled={!operationOpen}
            onPress={onBookPress}
            activeOpacity={0.85}
            style={styles.heroButton}
          >
            <Text style={styles.heroButtonText}>{t('Book now')}</Text>
            <View style={styles.heroButtonArrowCircle}>
              <Feather name="arrow-right" size={11} color="#020617" />
            </View>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
});
