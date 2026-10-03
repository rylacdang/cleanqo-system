import { useTranslation } from '@/localization';
import React from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  ModalProps,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useReducedMotion } from 'react-native-reanimated';
import Feather from '@expo/vector-icons/Feather';
import { shadows } from '@/constants/shadows';

export type ModalVariant = 'page-sheet' | 'bottom-sheet' | 'dialog';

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
   * Underlying React Native Modal animation override ('none' | 'slide' | 'fade').
   */
  animationType?: ModalProps['animationType'];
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
}: BaseModalProps) {
  const { t } = useTranslation();
  const reduceMotion = useReducedMotion();
  const isPageSheet = variant === 'page-sheet';
  const isBottomSheet = variant === 'bottom-sheet';
  const isDialog = variant === 'dialog';

  const defaultShowHandle = showHandle !== undefined ? showHandle : !isDialog;
  const resolvedAnimationType: ModalProps['animationType'] = reduceMotion
    ? 'none'
    : (animationType ?? 'slide');

  // RENDER: Page Sheet (Fullscreen slide)
  if (isPageSheet) {
    return (
      <Modal
        visible={visible}
        animationType={resolvedAnimationType}
        onRequestClose={onClose}
        statusBarTranslucent
      >
        <SafeAreaView
          className="flex-1 bg-[#F8FAFC]"
          edges={footer ? ['top'] : ['top', 'bottom']}
          style={{ flex: 1 }}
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
              <View className="px-5 pt-3 pb-3 bg-[#F8FAFC] border-b border-slate-100">
                {defaultShowHandle && (
                  <View className="items-center mb-2">
                    <View className="h-1.5 w-12 rounded-full bg-slate-200" />
                  </View>
                )}

                <View className="flex-row items-center justify-between">
                  <View className="flex-1 pr-3">
                    {eyebrow && (
                      <View className="flex-row items-center mb-0.5">
                        <View
                          className="h-1.5 w-1.5 rounded-full mr-1.5"
                          style={{ backgroundColor: eyebrowColor }}
                        />
                        <Text
                          className="text-[10px] font-black uppercase tracking-[2px]"
                          style={{ color: eyebrowColor }}
                        >
                          {eyebrow}
                        </Text>
                      </View>
                    )}

                    <View className="flex-row items-center gap-2.5">
                      {badge}
                      {title && (
                        <Text className="text-xl font-black text-slate-900" numberOfLines={1}>
                          {title}
                        </Text>
                      )}
                    </View>

                    {subtitle && (
                      <Text className="text-xs font-semibold text-slate-400 mt-0.5">
                        {subtitle}
                      </Text>
                    )}
                  </View>

                  {showCloseButton && (
                    <TouchableOpacity
                      onPress={onClose}
                      activeOpacity={0.7}
                      accessibilityLabel={t('Close modal')}
                      className="h-11 w-11 items-center justify-center rounded-full bg-white border border-slate-200 shrink-0"
                      style={shadows.compact}
                    >
                      <Feather name="x" size={20} color="#475569" />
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
        </SafeAreaView>
      </Modal>
    );
  }

  // RENDER: Bottom Sheet (Anchored drawer)
  if (isBottomSheet) {
    return (
      <Modal
        visible={visible}
        transparent
        animationType={resolvedAnimationType}
        onRequestClose={onClose}
        statusBarTranslucent
      >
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
            className={`max-h-[85%] rounded-t-[32px] bg-white px-6 pb-8 pt-6 ${className}`}
            style={sheetHeight !== undefined ? { height: sheetHeight } : undefined}
          >
            {defaultShowHandle && (
              <View className="items-center mb-3">
                <View className="h-1 w-12 rounded-full bg-slate-200" />
              </View>
            )}

            {customHeader ? (
              customHeader
            ) : (
              <View className="flex-row items-center justify-between border-b border-slate-100 pb-3 mb-2">
                <View className="flex-1 pr-3">
                  <View className="flex-row items-center gap-2.5">
                    {badge}
                    {title && <Text className="text-base font-black text-slate-900">{title}</Text>}
                  </View>
                  {subtitle && (
                    <Text className="text-xs font-semibold text-slate-400 mt-0.5">{subtitle}</Text>
                  )}
                </View>

                {showCloseButton && (
                  <TouchableOpacity
                    onPress={onClose}
                    activeOpacity={0.7}
                    accessibilityLabel={t('Close sheet')}
                    className="h-11 w-11 items-center justify-center rounded-full bg-slate-100 shrink-0"
                  >
                    <Feather name="x" size={20} color="#64748B" />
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
      </Modal>
    );
  }

  // RENDER: Dialog (Centered floating card)
  return (
    <Modal
      visible={visible}
      transparent
      animationType={resolvedAnimationType}
      onRequestClose={onClose}
      statusBarTranslucent
    >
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
          className={`w-full max-w-md rounded-[28px] bg-white p-6 ${className}`}
          style={shadows.modal}
        >
          {customHeader ? (
            customHeader
          ) : (
            <View className="flex-row items-center justify-between mb-3">
              <View className="flex-1 pr-2">
                {eyebrow && (
                  <Text
                    className="text-[10px] font-black uppercase tracking-[2px] mb-0.5"
                    style={{ color: eyebrowColor }}
                  >
                    {eyebrow}
                  </Text>
                )}
                {title && (
                  <Text className="text-lg font-black text-slate-900" numberOfLines={1}>
                    {title}
                  </Text>
                )}
                {subtitle && (
                  <Text className="text-xs font-semibold text-slate-400 mt-0.5">{subtitle}</Text>
                )}
              </View>

              {showCloseButton && (
                <TouchableOpacity
                  onPress={onClose}
                  activeOpacity={0.7}
                  accessibilityLabel={t('Close dialog')}
                  className="h-11 w-11 items-center justify-center rounded-full bg-slate-100 shrink-0"
                >
                  <Feather name="x" size={20} color="#64748B" />
                </TouchableOpacity>
              )}
            </View>
          )}

          {children}

          {footer}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
