import { themeStyle, themeColor, useTheme } from '@/theme';
import { useTranslation } from '@/localization';
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  KeyboardAvoidingView,
  ModalProps,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useReducedMotion } from 'react-native-reanimated';
import Feather from '@expo/vector-icons/Feather';
import { shadows } from '@/constants/shadows';

export type ModalVariant = 'page-sheet' | 'bottom-sheet' | 'dialog' | 'custom';

export interface BaseModalProps {
  /**
   * Whether the modal is currently visible.
   */
  visible: boolean;
  /**
   * Callback fired when closing the modal (via close button, backdrop tap, or Android back button).
   */
  onClose: () => void;
  /**
   * Visual variant:
   * - 'page-sheet': Fullscreen slide-up modal with top/bottom safe areas (ideal for booking & intake flows).
   * - 'bottom-sheet': Sliding drawer anchored to the bottom with rounded top corners and dark backdrop.
   * - 'dialog': Centered floating card with dark backdrop (ideal for alerts and stage confirmations).
   * - 'custom': Animate existing content without adding a header or sheet layout.
   */
  variant?: ModalVariant;
  /**
   * Modal title displayed in the header.
   */
  title?: string;
  /**
   * Optional subtitle or secondary text below the title.
   */
  subtitle?: string;
  /**
   * Optional eyebrow tag shown above the title (e.g. "COUNTER INTAKE", "FAST BOOKING").
   */
  eyebrow?: string;
  /**
   * Accent color for the eyebrow tag dot and text (defaults to '#01B5E5').
   */
  eyebrowColor?: string;
  /**
   * Optional custom badge or element to display next to the title (e.g. machine code pill).
   */
  badge?: React.ReactNode;
  /**
   * Custom header component. If provided, replaces the default title/eyebrow header layout.
   */
  customHeader?: React.ReactNode;
  /**
   * Whether to display the circular close button in the header. Defaults to true.
   */
  showCloseButton?: boolean;
  /**
   * Whether to display the top handle pill.
   * Defaults to true for 'page-sheet' and 'bottom-sheet', false for 'dialog'.
   */
  showHandle?: boolean;
  /**
   * Whether tapping the backdrop closes the modal. Defaults to true for 'bottom-sheet' and 'dialog'.
   */
  closeOnBackdropPress?: boolean;
  /**
   * Whether to wrap children in a vertical ScrollView automatically. Defaults to false.
   */
  scrollable?: boolean;
  /**
   * Content container style when scrollable is true.
   */
  contentContainerClassName?: string;
  /**
   * Optional fixed footer container pinned at the bottom of the modal.
   */
  footer?: React.ReactNode;
  /**
   * Additional className applied to the root sheet/dialog card.
   */
  className?: string;
  /**
   * Optional explicit height for the bottom sheet.
   */
  sheetHeight?: number;
  /**
   * Modal body children.
   */
  children?: React.ReactNode;
  /**
   * Transition style ('none' | 'slide' | 'fade').
   */
  animationType?: ModalProps['animationType'];
  statusBarTranslucent?: boolean;
  navigationBarTranslucent?: ModalProps['navigationBarTranslucent'];
  /** Called after the entrance finishes, for work that can wait until the form is visible. */
  onOpened?: () => void;
}

export function BaseModal({
  visible,
  onClose,
  variant = 'page-sheet',
  title,
  subtitle,
  eyebrow,
  eyebrowColor = '#01B5E5',
  badge,
  customHeader,
  showCloseButton = true,
  showHandle,
  closeOnBackdropPress = true,
  scrollable = false,
  contentContainerClassName = '',
  footer,
  className = '',
  sheetHeight,
  children,
  animationType,
  statusBarTranslucent = true,
  navigationBarTranslucent = false,
  onOpened,
}: BaseModalProps) {
  useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const isPageSheet = variant === 'page-sheet';
  const isBottomSheet = variant === 'bottom-sheet';
  const isDialog = variant === 'dialog';

  const defaultShowHandle = showHandle !== undefined ? showHandle : !isDialog;
  const resolvedAnimationType: ModalProps['animationType'] = reduceMotion
    ? 'none'
    : (animationType ?? (isDialog ? 'fade' : 'slide'));

  const { height } = useWindowDimensions();
  const immediate = resolvedAnimationType === 'none';
  const [presented, setPresented] = useState(visible);
  const [progress] = useState(() => new Animated.Value(immediate && visible ? 1 : 0));

  const openingStarted = useRef(false);

  const startOpening = () => {
    if (!visible || openingStarted.current) return;
    openingStarted.current = true;

    Animated.timing(progress, {
      toValue: 1,
      duration: immediate ? 0 : 300,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
      isInteraction: false,
    }).start(({ finished }) => {
      if (finished) onOpened?.();
    });
  };

  useEffect(() => {
    if (visible) {
      // Native layout events start the entrance directly, without another React commit.
      return () => progress.stopAnimation();
    }
    openingStarted.current = false;
    const animation = Animated.timing(progress, {
      toValue: 0,
      duration: immediate ? 0 : 240,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
      isInteraction: false,
    });
    animation.start(({ finished }) => {
      if (finished) {
        setPresented(false);
      }
    });
    return () => animation.stop();
  }, [visible, immediate, progress]);

  const renderContent = () => {
    if (variant === 'custom') return children;
    // RENDER: Page Sheet (Fullscreen slide)
    if (isPageSheet) {
      return (
        <View
          className="flex-1 bg-[#F8FAFC] dark:bg-[#020617]"
          // Use the provider's settled insets; native SafeAreaView can shift during the slide.
          style={{ flex: 1, paddingTop: insets.top, paddingBottom: footer ? 0 : insets.bottom }}
        >
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            className="flex-1"
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            {/* Header */}
            {customHeader ? (
              customHeader
            ) : (
              <View className="px-5 pt-3 pb-3 bg-[#F8FAFC] border-b border-slate-100 dark:border-slate-800 dark:bg-[#020617]">
                {defaultShowHandle && (
                  <View className="items-center mb-2">
                    <View className="h-1.5 w-12 rounded-full bg-slate-200 dark:bg-slate-700" />
                  </View>
                )}

                <View className="flex-row items-center justify-between">
                  <View className="flex-1 pr-3">
                    {eyebrow && (
                      <View className="flex-row items-center mb-0.5">
                        <View
                          className="h-1.5 w-1.5 rounded-full mr-1.5"
                          style={themeStyle({ backgroundColor: eyebrowColor })}
                        />
                        <Text
                          className="text-[10px] font-black uppercase tracking-[2px]"
                          style={themeStyle({ color: eyebrowColor })}
                        >
                          {eyebrow}
                        </Text>
                      </View>
                    )}

                    <View className="flex-row items-center gap-2.5">
                      {badge}
                      {title && (
                        <Text
                          className="text-xl font-black text-slate-900 dark:text-slate-100"
                          numberOfLines={1}
                        >
                          {title}
                        </Text>
                      )}
                    </View>

                    {subtitle && (
                      <Text className="text-xs font-semibold text-slate-400 mt-0.5 dark:text-slate-400">
                        {subtitle}
                      </Text>
                    )}
                  </View>

                  {showCloseButton && (
                    <TouchableOpacity
                      onPress={onClose}
                      activeOpacity={0.7}
                      accessibilityLabel={t('Close modal')}
                      className="h-11 w-11 items-center justify-center rounded-full bg-white border border-slate-200 shrink-0 dark:bg-slate-900 dark:border-slate-700"
                      style={themeStyle(shadows.compact)}
                    >
                      <Feather name="x" size={20} color={themeColor('#475569')} />
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            )}

            {/* Content Body */}
            {scrollable ? (
              <ScrollView
                style={{ flex: 1, flexShrink: 1 }}
                className={`flex-1 ${className}`}
                contentContainerStyle={{ padding: 16, paddingBottom: 24 }}
                keyboardShouldPersistTaps="handled"
                contentInsetAdjustmentBehavior="never"
                automaticallyAdjustContentInsets={false}
                showsVerticalScrollIndicator={false}
              >
                {children}
              </ScrollView>
            ) : (
              <View style={{ flex: 1, flexShrink: 1 }} className={`flex-1 ${className}`}>
                {children}
              </View>
            )}

            {/* Footer */}
            {footer ? <View style={{ flexShrink: 0 }}>{footer}</View> : null}
          </KeyboardAvoidingView>
        </View>
      );
    }

    // RENDER: Bottom Sheet (Anchored drawer)
    if (isBottomSheet) {
      return (
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          className="flex-1 justify-end bg-slate-900/60"
        >
          {closeOnBackdropPress && (
            <TouchableOpacity
              activeOpacity={1}
              onPress={onClose}
              className="flex-1"
              accessibilityLabel={t('Dismiss sheet')}
            />
          )}

          <View
            className={`max-h-[85%] rounded-t-[32px] bg-white px-6 pb-8 pt-6  dark:bg-slate-900 ${className}`}
            style={themeStyle(sheetHeight !== undefined ? { height: sheetHeight } : undefined)}
          >
            {defaultShowHandle && (
              <View className="items-center mb-3">
                <View className="h-1 w-12 rounded-full bg-slate-200 dark:bg-slate-700" />
              </View>
            )}

            {customHeader ? (
              customHeader
            ) : (
              <View className="flex-row items-center justify-between border-b border-slate-100 pb-3 mb-2 dark:border-slate-800">
                <View className="flex-1 min-w-0 pr-3">
                  <View className="flex-row items-center gap-2.5">
                    {badge}
                    {title && (
                      <Text className="flex-1 min-w-0 text-base font-black text-slate-900 dark:text-slate-100">
                        {title}
                      </Text>
                    )}
                  </View>
                  {subtitle && (
                    <Text className="text-xs font-semibold text-slate-400 mt-0.5 dark:text-slate-400">
                      {subtitle}
                    </Text>
                  )}
                </View>

                {showCloseButton && (
                  <TouchableOpacity
                    onPress={onClose}
                    activeOpacity={0.7}
                    accessibilityLabel={t('Close sheet')}
                    className="h-11 w-11 items-center justify-center rounded-full bg-slate-100 shrink-0 dark:bg-slate-800"
                  >
                    <Feather name="x" size={20} color={themeColor('#64748B')} />
                  </TouchableOpacity>
                )}
              </View>
            )}

            {/* Content Body */}
            {scrollable ? (
              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingVertical: 12, gap: 8 }}
                className={contentContainerClassName}
              >
                {children}
              </ScrollView>
            ) : (
              children
            )}

            {/* Footer */}
            {footer}
          </View>
        </KeyboardAvoidingView>
      );
    }

    // RENDER: Dialog (Centered floating card)
    return (
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1 bg-slate-900/60 items-center justify-center p-5"
      >
        {closeOnBackdropPress && (
          <TouchableOpacity
            activeOpacity={1}
            onPress={onClose}
            className="absolute inset-0"
            accessibilityLabel={t('Dismiss dialog')}
          />
        )}

        <View
          className={`w-full max-w-md rounded-[28px] bg-white p-6  dark:bg-slate-900 ${className}`}
          style={themeStyle(shadows.modal)}
        >
          {customHeader ? (
            customHeader
          ) : (
            <View className="flex-row items-center justify-between mb-3">
              <View className="flex-1 pr-2">
                {eyebrow && (
                  <Text
                    className="text-[10px] font-black uppercase tracking-[2px] mb-0.5"
                    style={themeStyle({ color: eyebrowColor })}
                  >
                    {eyebrow}
                  </Text>
                )}
                {title && (
                  <Text
                    className="text-lg font-black text-slate-900 dark:text-slate-100"
                    numberOfLines={1}
                  >
                    {title}
                  </Text>
                )}
                {subtitle && (
                  <Text className="text-xs font-semibold text-slate-400 mt-0.5 dark:text-slate-400">
                    {subtitle}
                  </Text>
                )}
              </View>

              {showCloseButton && (
                <TouchableOpacity
                  onPress={onClose}
                  activeOpacity={0.7}
                  accessibilityLabel={t('Close dialog')}
                  className="h-11 w-11 items-center justify-center rounded-full bg-slate-100 shrink-0 dark:bg-slate-800"
                >
                  <Feather name="x" size={20} color={themeColor('#64748B')} />
                </TouchableOpacity>
              )}
            </View>
          )}

          {children}

          {footer}
        </View>
      </KeyboardAvoidingView>
    );
  };
  return (
    <Modal
      visible={visible || presented}
      transparent
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent={statusBarTranslucent}
      navigationBarTranslucent={navigationBarTranslucent}
      onShow={() => {
        if (visible) {
          setPresented(true);

          startOpening();
        }
      }}
    >
      <Animated.View
        onLayout={startOpening}
        pointerEvents={visible ? 'auto' : 'none'}
        style={{
          flex: 1,
          opacity: immediate ? 1 : progress,
          transform:
            resolvedAnimationType === 'slide'
              ? [
                  {
                    translateY: progress.interpolate({
                      inputRange: [0, 1],
                      outputRange: [height, 0],
                    }),
                  },
                ]
              : [
                  {
                    scale: immediate
                      ? 1
                      : progress.interpolate({ inputRange: [0, 1], outputRange: [0.97, 1] }),
                  },
                ],
        }}
      >
        {renderContent()}
      </Animated.View>
    </Modal>
  );
}
