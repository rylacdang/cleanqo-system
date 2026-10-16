import { themeStyle, themeColor, useTheme } from '@/theme';
import { useOperationGuard } from '@/hooks/use-operation-guard';
import { useTranslation } from '@/localization';
import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { Image } from 'expo-image';
import Feather from '@expo/vector-icons/Feather';
import { customerHomeStyles as styles } from './home-styles';

const CUSTOMER_MASCOT = require('../../../../../assets/images/mascots/side-angle-pose.avif');

interface CustomerHomeHeroProps {
  bookButtonRef?: React.Ref<View>;
  onBookPress: () => void;
}

export const CustomerHomeHero = React.memo(function CustomerHomeHero({
  bookButtonRef,
  onBookPress,
}: CustomerHomeHeroProps) {
  useTheme();
  const { t } = useTranslation();
  const ensureOperationOpen = useOperationGuard();
  return (
    <View className="px-5 pt-8">
      <View style={themeStyle(styles.heroCard)}>
        {/* Right: Prominent 3D Mascot Illustration */}
        <View style={themeStyle(styles.heroMascotPopout)} pointerEvents="none">
          <View style={themeStyle(styles.heroMascotBodyClip)}>
            <Image
              source={CUSTOMER_MASCOT}
              accessibilityLabel={t('CleanQo mascot holding fresh laundry')}
              style={themeStyle([styles.heroMascotImage, styles.heroMascotBodyImage])}
              contentFit="contain"
            />
          </View>
        </View>

        {/* Left: Customer booking details and primary action */}
        <View style={themeStyle(styles.heroContentRight)}>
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
            ref={bookButtonRef}
            onPress={() => {
              if (ensureOperationOpen()) onBookPress();
            }}
            activeOpacity={0.85}
            style={themeStyle(styles.heroButton)}
          >
            <Text style={themeStyle(styles.heroButtonText)}>{t('Book now')}</Text>
            <View style={themeStyle(styles.heroButtonArrowCircle)}>
              <Feather name="arrow-right" size={11} color={themeColor('#020617')} />
            </View>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
});
