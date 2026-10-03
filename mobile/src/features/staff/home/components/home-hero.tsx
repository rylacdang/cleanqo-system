import { useTranslation } from '@/localization';
import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { Image } from 'expo-image';
import Feather from '@expo/vector-icons/Feather';
import { staffHomeStyles as styles } from './home-styles';

const MASCOT_FRONTAL = require('../../../../../assets/images/mascots/frontal-standing-post.avif');

interface StaffHomeHeroProps {
  subtitle: string;
  onViewBookings: () => void;
}

export const StaffHomeHero = React.memo(function StaffHomeHero({
  subtitle,
  onViewBookings,
}: StaffHomeHeroProps) {
  const { t } = useTranslation();
  return (
    <View className="px-5 pt-8">
      <View style={styles.heroCard}>
        <View style={styles.heroMascotPopout}>
          <View style={styles.heroMascotBodyClip} pointerEvents="none">
            <Image
              source={MASCOT_FRONTAL}
              accessibilityLabel={t('CleanQo staff mascot')}
              style={[styles.heroMascotImage, styles.heroMascotBodyImage]}
              contentFit="contain"
            />
          </View>
        </View>

        <View style={styles.heroContentRight}>
          <Text className="text-[17px] font-black text-white leading-tight">
            {t("Today's Booking Queue")}
          </Text>
          <Text className="text-xs font-semibold text-white/90 mt-1">{subtitle}</Text>

          <TouchableOpacity onPress={onViewBookings} activeOpacity={0.85} style={styles.heroButton}>
            <Text style={styles.heroButtonText}>{t('View Bookings')}</Text>
            <View style={styles.heroButtonArrowCircle}>
              <Feather name="arrow-right" size={11} color="#020617" />
            </View>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
});
