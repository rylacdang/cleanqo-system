import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Easing,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Image } from 'expo-image';
import Feather from '@expo/vector-icons/Feather';
import Svg, { Defs, LinearGradient as SvgGradient, Path, Stop } from 'react-native-svg';
import { BubblesMarkdown } from './bubbles-markdown';
import { useBubblesVoiceCommand } from '../hooks/use-bubbles-voice-command';
import { bubblesVoiceService } from '@/services/voice/bubbles-voice.service';
import { withLazyModal } from '@/components/ui/lazy-modal';
import { useReducedMotion } from 'react-native-reanimated';

const MASCOT_FRONTAL = require('../../../../../assets/images/mascots/frontal-standing-post.avif');
const MASCOT_DYNAMIC = require('../../../../../assets/images/mascots/dynamic-pose-action.avif');

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface BubblesVoiceModalProps {
  visible: boolean;
  role: 'customer' | 'staff';
  onClose: () => void;
  onOpenChat?: () => void;
}

export const BubblesVoiceModal = withLazyModal(BubblesVoiceModalContent);

function BubblesVoiceModalContent({ visible, role, onClose, onOpenChat }: BubblesVoiceModalProps) {
  const reduceMotion = useReducedMotion();
  const router = useRouter();

  const {
    isRecording,
    isProcessing,
    recordingSeconds,
    transcription,
    aiResponse,
    isPlayingVoice,
    error,
    startListening,
    stopAndSend,
    cancelListening,
    toggleSpeakResponse,
    stopSpeaking,
  } = useBubblesVoiceCommand({
    role,
    autoSpeakResponse: true,
  });

  // Animated values for Siri glowing energy physics
  const [orbScale] = useState(() => new Animated.Value(1));
  const [orbGlow] = useState(() => new Animated.Value(0.5));
  const [ripple1] = useState(() => new Animated.Value(0.8));
  const [ripple1Opacity] = useState(() => new Animated.Value(0.7));
  const [ripple2] = useState(() => new Animated.Value(0.6));
  const [ripple2Opacity] = useState(() => new Animated.Value(0.5));
  const [screenEdgeGlow] = useState(() => new Animated.Value(0.3));
  const [wavePhase] = useState(() => new Animated.Value(0));

  // Breathing & Ripple loops for Siri Orb
  useEffect(() => {
    let breathingAnim: Animated.CompositeAnimation | null = null;
    let waveAnim: Animated.CompositeAnimation | null = null;

    if (isRecording) {
      // Fast dynamic breathing & ripples when user is speaking
      breathingAnim = Animated.loop(
        Animated.parallel([
          Animated.sequence([
            Animated.timing(orbScale, {
              toValue: 1.18,
              duration: 650,
              easing: Easing.inOut(Easing.ease),
              useNativeDriver: true,
            }),
            Animated.timing(orbScale, {
              toValue: 0.96,
              duration: 650,
              easing: Easing.inOut(Easing.ease),
              useNativeDriver: true,
            }),
          ]),
          Animated.sequence([
            Animated.timing(orbGlow, {
              toValue: 1,
              duration: 650,
              easing: Easing.inOut(Easing.ease),
              useNativeDriver: true,
            }),
            Animated.timing(orbGlow, {
              toValue: 0.45,
              duration: 650,
              easing: Easing.inOut(Easing.ease),
              useNativeDriver: true,
            }),
          ]),
          Animated.sequence([
            Animated.timing(ripple1, {
              toValue: 1.6,
              duration: 1300,
              easing: Easing.out(Easing.ease),
              useNativeDriver: true,
            }),
            Animated.timing(ripple1, {
              toValue: 0.8,
              duration: 0,
              useNativeDriver: true,
            }),
          ]),
          Animated.sequence([
            Animated.timing(ripple1Opacity, {
              toValue: 0,
              duration: 1300,
              useNativeDriver: true,
            }),
            Animated.timing(ripple1Opacity, {
              toValue: 0.7,
              duration: 0,
              useNativeDriver: true,
            }),
          ]),
          Animated.sequence([
            Animated.delay(400),
            Animated.timing(ripple2, {
              toValue: 1.9,
              duration: 1300,
              easing: Easing.out(Easing.ease),
              useNativeDriver: true,
            }),
            Animated.timing(ripple2, {
              toValue: 0.6,
              duration: 0,
              useNativeDriver: true,
            }),
          ]),
          Animated.sequence([
            Animated.delay(400),
            Animated.timing(ripple2Opacity, {
              toValue: 0,
              duration: 1300,
              useNativeDriver: true,
            }),
            Animated.timing(ripple2Opacity, {
              toValue: 0.5,
              duration: 0,
              useNativeDriver: true,
            }),
          ]),
          Animated.sequence([
            Animated.timing(screenEdgeGlow, {
              toValue: 0.8,
              duration: 800,
              useNativeDriver: true,
            }),
            Animated.timing(screenEdgeGlow, {
              toValue: 0.35,
              duration: 800,
              useNativeDriver: true,
            }),
          ]),
        ]),
      );
      breathingAnim.start();

      // Siri wave phase cycle
      waveAnim = Animated.loop(
        Animated.timing(wavePhase, {
          toValue: 1,
          duration: 2000,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
      );
      waveAnim.start();
    } else if (isPlayingVoice) {
      // Gentle rhythmic pulsation when mascot speaks
      breathingAnim = Animated.loop(
        Animated.parallel([
          Animated.sequence([
            Animated.timing(orbScale, {
              toValue: 1.08,
              duration: 500,
              easing: Easing.inOut(Easing.ease),
              useNativeDriver: true,
            }),
            Animated.timing(orbScale, {
              toValue: 0.98,
              duration: 500,
              easing: Easing.inOut(Easing.ease),
              useNativeDriver: true,
            }),
          ]),
          Animated.sequence([
            Animated.timing(orbGlow, {
              toValue: 0.85,
              duration: 500,
              useNativeDriver: true,
            }),
            Animated.timing(orbGlow, {
              toValue: 0.5,
              duration: 500,
              useNativeDriver: true,
            }),
          ]),
        ]),
      );
      breathingAnim.start();
    } else {
      // Ambient idle resting state
      orbScale.setValue(1);
      orbGlow.setValue(0.5);
      ripple1.setValue(0.8);
      ripple1Opacity.setValue(0.7);
      ripple2.setValue(0.6);
      ripple2Opacity.setValue(0.5);
      screenEdgeGlow.setValue(0.3);
      wavePhase.setValue(0);
    }

    return () => {
      breathingAnim?.stop();
      waveAnim?.stop();
    };
  }, [
    isRecording,
    isPlayingVoice,
    orbScale,
    orbGlow,
    ripple1,
    ripple1Opacity,
    ripple2,
    ripple2Opacity,
    screenEdgeGlow,
    wavePhase,
  ]);

  // Start listening automatically on open; stop everything immediately on close
  useEffect(() => {
    if (visible) {
      const timer = setTimeout(() => {
        startListening();
      }, 200);
      return () => clearTimeout(timer);
    } else {
      cancelListening();
      stopSpeaking();
      bubblesVoiceService.stop();
    }
  }, [visible, startListening, cancelListening, stopSpeaking]);

  // Ensure speech stops immediately if component unmounts while active
  useEffect(() => {
    return () => {
      cancelListening();
      stopSpeaking();
      bubblesVoiceService.stop();
    };
  }, [cancelListening, stopSpeaking]);

  const handleClose = () => {
    cancelListening();
    stopSpeaking();
    bubblesVoiceService.stop();
    onClose();
  };

  const handleNavigateToChat = () => {
    cancelListening();
    stopSpeaking();
    bubblesVoiceService.stop();
    handleClose();
    if (onOpenChat) {
      onOpenChat();
    } else {
      if (role === 'staff') {
        router.push('/(staff)/bubbles');
      } else {
        router.push('/(customer)/bubbles');
      }
    }
  };

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType={reduceMotion ? 'none' : 'slide'}
      onRequestClose={handleClose}
      statusBarTranslucent
    >
      <View style={styles.backdrop}>
        {/* Apple Intelligence / Siri Radiant Edge Glow */}
        <Animated.View
          style={[styles.siriPerimeterGlow, { opacity: screenEdgeGlow }]}
          pointerEvents="none"
        />

        {/* Ambient bottom light bloom */}
        <View style={styles.bottomLightBloom} pointerEvents="none" />

        {/* Top Dismiss Area & Close Pill */}
        <View style={styles.topBar}>
          <TouchableOpacity
            onPress={handleClose}
            style={styles.closeCapsule}
            activeOpacity={0.75}
            hitSlop={{ top: 16, bottom: 16, left: 16, right: 16 }}
          >
            <View style={styles.closePillBar} />
          </TouchableOpacity>
        </View>

        {/* Middle Canvas: Floating Transcriptions & Glass Response */}
        <View style={styles.contentCanvas}>
          {isRecording ? (
            <View style={styles.listeningHeroArea}>
              <Text style={styles.siriPromptTitle}>What can I wash for you?</Text>
              <Text style={styles.siriTimerText}>{formatTimer(recordingSeconds)}</Text>
              <Text style={styles.siriSubtitle}>
                {role === 'staff'
                  ? '“Check washer availability” or “Intake 1 load”'
                  : '“Book 1 wash and dry” or “What services do you offer?”'}
              </Text>
            </View>
          ) : isProcessing ? (
            <View style={styles.thinkingArea}>
              <ActivityIndicator size="large" color="#38BDF8" />
              <Text style={styles.thinkingText}>Bubbles is thinking...</Text>
            </View>
          ) : aiResponse ? (
            <View style={styles.responseWrapper}>
              {/* Sticky / Fixed at top: User Spoken Input */}
              {transcription ? (
                <View style={styles.userQueryContainer}>
                  <Text style={styles.userQueryLabel}>YOU SAID</Text>
                  <Text style={styles.userQueryText}>&ldquo;{transcription}&rdquo;</Text>
                </View>
              ) : null}

              {/* Floating Siri Frosted Glass Card for Bubbles Answer */}
              <View style={styles.glassCard}>
                <View style={styles.glassCardHeader}>
                  <View style={styles.mascotBadge}>
                    <View style={styles.mascotBadgeDot} />
                    <Text style={styles.mascotBadgeText}>Bubbles</Text>
                  </View>

                  <TouchableOpacity
                    onPress={toggleSpeakResponse}
                    style={styles.voiceTogglePill}
                    activeOpacity={0.7}
                  >
                    <Feather
                      name={isPlayingVoice ? 'volume-2' : 'volume-1'}
                      size={14}
                      color={isPlayingVoice ? '#38BDF8' : '#94A3B8'}
                    />
                    <Text style={styles.voiceToggleText}>
                      {isPlayingVoice ? 'Speaking' : 'Listen'}
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* ONLY Bubbles' response is scrollable! */}
                <ScrollView
                  style={styles.bubblesResponseScroll}
                  contentContainerStyle={styles.bubblesResponseScrollContent}
                  showsVerticalScrollIndicator={true}
                  nestedScrollEnabled={true}
                  bounces={true}
                >
                  <BubblesMarkdown content={aiResponse} theme="dark" size="lg" />
                </ScrollView>
              </View>
            </View>
          ) : error ? (
            <View style={styles.errorContainer}>
              <Feather name="alert-circle" size={20} color="#FB7185" />
              <Text style={styles.errorDescription}>{error}</Text>
            </View>
          ) : (
            <View style={styles.listeningHeroArea}>
              <Text style={styles.siriPromptTitle}>Ready for Voice</Text>
              <Text style={styles.siriSubtitle}>Tap the glowing orb to speak</Text>
            </View>
          )}
        </View>

        {/* Siri Ambient Waveform Ribbon */}
        {isRecording ? (
          <View style={styles.siriWaveformArea} pointerEvents="none">
            <Svg height="60" width={SCREEN_WIDTH} viewBox={`0 0 ${SCREEN_WIDTH} 60`}>
              <Defs>
                <SvgGradient id="siriGrad" x1="0" y1="0" x2="1" y2="0">
                  <Stop offset="0%" stopColor="#00F5FF" stopOpacity="0.1" />
                  <Stop offset="25%" stopColor="#38BDF8" stopOpacity="0.8" />
                  <Stop offset="50%" stopColor="#818CF8" stopOpacity="0.95" />
                  <Stop offset="75%" stopColor="#C084FC" stopOpacity="0.8" />
                  <Stop offset="100%" stopColor="#00F5FF" stopOpacity="0.1" />
                </SvgGradient>
              </Defs>
              <Path
                d={`M 0 30 Q ${SCREEN_WIDTH * 0.25} 10, ${SCREEN_WIDTH * 0.5} 30 T ${SCREEN_WIDTH} 30`}
                fill="none"
                stroke="url(#siriGrad)"
                strokeWidth="3.5"
              />
              <Path
                d={`M 0 30 Q ${SCREEN_WIDTH * 0.25} 48, ${SCREEN_WIDTH * 0.5} 30 T ${SCREEN_WIDTH} 30`}
                fill="none"
                stroke="url(#siriGrad)"
                strokeWidth="2"
                opacity="0.6"
              />
            </Svg>
          </View>
        ) : null}

        {/* Bottom Siri Glowing Orb & Controls */}
        <View style={styles.bottomControlDeck}>
          {/* Glowing Ripple Waves */}
          {isRecording ? (
            <>
              <Animated.View
                style={[
                  styles.siriRipple,
                  {
                    transform: [{ scale: ripple2 }],
                    opacity: ripple2Opacity,
                  },
                ]}
                pointerEvents="none"
              />
              <Animated.View
                style={[
                  styles.siriRipple,
                  {
                    transform: [{ scale: ripple1 }],
                    opacity: ripple1Opacity,
                  },
                ]}
                pointerEvents="none"
              />
            </>
          ) : null}

          {/* Central Holographic Siri Orb with Bubbles */}
          <TouchableOpacity
            onPress={isRecording ? stopAndSend : startListening}
            activeOpacity={0.9}
            style={styles.orbTouchContainer}
          >
            {/* Outer Chromatic Energy Halo */}
            <Animated.View
              style={[
                styles.orbAuraHalo,
                {
                  transform: [{ scale: orbScale }],
                  opacity: orbGlow,
                },
              ]}
            />

            {/* Inner Glass Sphere with Mascot */}
            <Animated.View
              style={[
                styles.orbGlassSphere,
                {
                  transform: [{ scale: orbScale }],
                },
              ]}
            >
              <Image
                source={aiResponse ? MASCOT_DYNAMIC : MASCOT_FRONTAL}
                style={styles.orbMascotImage}
                contentFit="contain"
                transition={200}
              />
            </Animated.View>
          </TouchableOpacity>

          {/* Bottom Siri Actions (Once Response Arrives) */}
          {aiResponse ? (
            <View style={styles.siriActionsRow}>
              <TouchableOpacity
                onPress={startListening}
                style={styles.siriSecondaryPill}
                activeOpacity={0.8}
              >
                <Feather name="mic" size={14} color="#94A3B8" />
                <Text style={styles.siriSecondaryPillText}>Ask Again</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleNavigateToChat}
                style={styles.siriPrimaryPill}
                activeOpacity={0.85}
              >
                <Text style={styles.siriPrimaryPillText}>Open in Chat</Text>
                <Feather name="arrow-right" size={14} color="#00F0FF" />
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.siriPromptFooter}>
              <Text style={styles.siriOrbStatusText}>
                {isRecording ? 'Tap orb when done' : 'Tap to speak to Bubbles'}
              </Text>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(5, 11, 26, 0.88)', // Deep, immersive Siri glass darkness
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: Platform.OS === 'ios' ? 56 : 36,
    paddingBottom: Platform.OS === 'ios' ? 42 : 24,
  },
  siriPerimeterGlow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderWidth: 2.5,
    borderColor: '#38BDF8',
    shadowColor: '#00F0FF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 28,
  },
  bottomLightBloom: {
    position: 'absolute',
    bottom: -60,
    width: SCREEN_WIDTH * 1.2,
    height: 240,
    borderRadius: SCREEN_WIDTH * 0.6,
    backgroundColor: 'rgba(2, 132, 199, 0.18)',
    shadowColor: '#38BDF8',
    shadowOffset: { width: 0, height: -20 },
    shadowOpacity: 0.4,
    shadowRadius: 60,
  },
  topBar: {
    width: '100%',
    alignItems: 'center',
    paddingVertical: 8,
  },
  closeCapsule: {
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  closePillBar: {
    width: 38,
    height: 4.5,
    borderRadius: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.35)',
  },
  contentCanvas: {
    flex: 1,
    width: '100%',
    paddingHorizontal: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listeningHeroArea: {
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  siriPromptTitle: {
    fontSize: 27,
    fontWeight: '300',
    color: '#FFFFFF',
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  siriTimerText: {
    fontSize: 32,
    fontWeight: '700',
    color: '#38BDF8',
    marginTop: 10,
    fontVariant: ['tabular-nums'],
    letterSpacing: 1,
    textShadowColor: 'rgba(56, 189, 248, 0.5)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  siriSubtitle: {
    fontSize: 14,
    color: '#94A3B8',
    marginTop: 12,
    textAlign: 'center',
    lineHeight: 20,
    maxWidth: 290,
  },
  thinkingArea: {
    alignItems: 'center',
    gap: 14,
  },
  thinkingText: {
    fontSize: 18,
    fontWeight: '400',
    color: '#E0F2FE',
    letterSpacing: -0.2,
  },
  responseWrapper: {
    width: '100%',
    maxHeight: SCREEN_HEIGHT * 0.5,
    gap: 12,
  },
  userQueryContainer: {
    paddingHorizontal: 4,
    flexShrink: 0,
    marginBottom: 2,
  },
  userQueryLabel: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    color: '#38BDF8',
    letterSpacing: 1,
    marginBottom: 4,
  },
  userQueryText: {
    fontSize: 22,
    fontWeight: '300',
    color: '#FFFFFF',
    letterSpacing: -0.4,
    lineHeight: 29,
  },
  glassCard: {
    width: '100%',
    maxHeight: SCREEN_HEIGHT * 0.38,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 24,
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
  },
  glassCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    flexShrink: 0,
  },
  bubblesResponseScroll: {
    maxHeight: SCREEN_HEIGHT * 0.3,
  },
  bubblesResponseScrollContent: {
    paddingBottom: 8,
    flexGrow: 1,
  },
  mascotBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  mascotBadgeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#00F0FF',
    shadowColor: '#00F0FF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 4,
  },
  mascotBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#E0F2FE',
    letterSpacing: 0.4,
  },
  voiceTogglePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 5,
  },
  voiceToggleText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#CBD5E1',
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(244, 63, 94, 0.15)',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 20,
    gap: 10,
    borderWidth: 1,
    borderColor: 'rgba(244, 63, 94, 0.3)',
  },
  errorDescription: {
    fontSize: 13,
    color: '#FFE4E6',
    flex: 1,
  },
  siriWaveformArea: {
    width: '100%',
    alignItems: 'center',
    height: 50,
    marginBottom: 10,
  },
  bottomControlDeck: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 8,
  },
  orbTouchContainer: {
    width: 120,
    height: 120,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orbAuraHalo: {
    position: 'absolute',
    width: 116,
    height: 116,
    borderRadius: 58,
    backgroundColor: 'rgba(1, 181, 229, 0.35)',
    shadowColor: '#00F0FF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 24,
  },
  siriRipple: {
    position: 'absolute',
    width: 110,
    height: 110,
    borderRadius: 55,
    borderWidth: 2,
    borderColor: '#38BDF8',
    backgroundColor: 'rgba(56, 189, 248, 0.08)',
  },
  orbGlassSphere: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2.5,
    borderColor: '#BAE6FD',
    shadowColor: '#0284C7',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.45,
    shadowRadius: 14,
    elevation: 12,
    overflow: 'hidden',
  },
  orbMascotImage: {
    width: 76,
    height: 76,
  },
  siriOrbStatusText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#94A3B8',
    marginTop: 14,
    letterSpacing: 0.2,
  },
  siriPromptFooter: {
    alignItems: 'center',
  },
  siriActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 18,
    paddingHorizontal: 20,
  },
  siriSecondaryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 22,
    gap: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
  },
  siriSecondaryPillText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#E2E8F0',
  },
  siriPrimaryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(2, 132, 199, 0.4)',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 22,
    gap: 6,
    borderWidth: 1,
    borderColor: '#38BDF8',
    shadowColor: '#00F0FF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
  },
  siriPrimaryPillText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
