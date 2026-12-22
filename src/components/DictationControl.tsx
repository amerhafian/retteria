import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import type { CaptureUpload } from '../capture-client';
import { colors } from '../theme';
import { bodyBoldFont, bodyFont, bodyMediumFont } from './type';

type Phase = 'idle' | 'recording' | 'paused';

async function recordingUpload(uri: string): Promise<CaptureUpload> {
  if (Platform.OS === 'web') {
    const response = await fetch(uri);
    const blob = await response.blob();
    const type = blob.type || 'audio/webm';
    const filename = type.includes('mp4') ? 'aufnahme.m4a' : 'aufnahme.webm';
    return { kind: 'blob', file: new File([blob], filename, { type }), filename };
  }
  return { kind: 'uri', uri, filename: 'diktat.m4a', type: 'audio/mp4' };
}

function formatClock(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

function MicGlyph() {
  return (
    <View style={styles.micGlyph}>
      <View style={styles.micHead} />
      <View style={styles.micYoke} />
      <View style={styles.micStem} />
    </View>
  );
}

function WaveBars({ active, paused, level }: { active: boolean; paused: boolean; level: number }) {
  const reduced = useReducedMotion();
  const pulse = useSharedValue(0.35);

  useEffect(() => {
    if (!active || paused || reduced) {
      pulse.value = withTiming(paused ? 0.28 : 0.35, { duration: 180 });
      return;
    }
    pulse.value = withRepeat(withTiming(1, { duration: 520, easing: Easing.inOut(Easing.quad) }), -1, true);
  }, [active, paused, pulse, reduced]);

  return (
    <View style={styles.waveRow}>
      {[0.45, 0.8, 1, 0.7, 0.5, 0.9, 0.4].map((weight, index) => (
        <WaveBar key={index} level={level} paused={paused} pulse={pulse} weight={weight} />
      ))}
    </View>
  );
}

function WaveBar({
  pulse,
  weight,
  level,
  paused,
}: {
  pulse: { value: number };
  weight: number;
  level: number;
  paused: boolean;
}) {
  const style = useAnimatedStyle(() => {
    const live = paused ? 0.28 : Math.max(0.22, Math.min(1, (level + 50) / 50));
    return { height: 8 + pulse.value * weight * live * 28 };
  });
  return <Animated.View style={[styles.waveBar, { backgroundColor: paused ? colors.week : colors.fruit }, style]} />;
}

export function DictationControl({
  disabled,
  busy,
  onComplete,
  onError,
}: {
  disabled?: boolean;
  busy?: boolean;
  onComplete: (file: CaptureUpload) => void;
  onError: (message: string) => void;
}) {
  const recorder = useAudioRecorder({ ...RecordingPresets.HIGH_QUALITY, isMeteringEnabled: true });
  const recorderState = useAudioRecorderState(recorder, 80);
  const [phase, setPhase] = useState<Phase>('idle');
  const phaseRef = useRef<Phase>('idle');
  const reduced = useReducedMotion();
  const expand = useSharedValue(0);
  const ring = useSharedValue(0);
  const liveDot = useSharedValue(1);
  const press = useSharedValue(1);

  phaseRef.current = phase;
  const live = phase !== 'idle';
  const paused = phase === 'paused';
  const metering = recorderState.metering ?? -40;
  const locked = !!disabled || !!busy;

  useEffect(() => {
    expand.value = withTiming(live ? 1 : 0, { duration: reduced ? 0 : 280, easing: Easing.out(Easing.cubic) });
  }, [expand, live, reduced]);

  useEffect(() => {
    if (!live || paused || reduced) {
      ring.value = withTiming(0, { duration: 180 });
      liveDot.value = withTiming(paused ? 0.7 : 1, { duration: 180 });
      return;
    }
    ring.value = withRepeat(withTiming(1, { duration: 1100, easing: Easing.out(Easing.quad) }), -1, false);
    liveDot.value = withRepeat(withTiming(0.25, { duration: 640, easing: Easing.inOut(Easing.quad) }), -1, true);
  }, [live, liveDot, paused, reduced, ring]);

  useEffect(() => {
    return () => {
      if (phaseRef.current === 'idle') return;
      void recorder.stop().catch(() => undefined);
    };
  }, [recorder]);

  const shell = useAnimatedStyle(() => ({
    width: interpolate(expand.value, [0, 1], [92, 292]),
    height: interpolate(expand.value, [0, 1], [92, 76]),
    borderRadius: interpolate(expand.value, [0, 1], [46, 38]),
  }));

  const ringStyle = useAnimatedStyle(() => ({
    opacity: interpolate(ring.value, [0, 1], [0.38, 0]),
    transform: [{ scale: interpolate(ring.value, [0, 1], [1, 1.12]) }],
  }));

  const dotStyle = useAnimatedStyle(() => ({ opacity: liveDot.value }));
  const pressStyle = useAnimatedStyle(() => ({ transform: [{ scale: press.value }] }));

  function pressIn() {
    if (!locked && !reduced) press.value = withTiming(0.97, { duration: 90 });
  }

  function pressOut() {
    if (!reduced) press.value = withTiming(1, { duration: 140 });
  }

  async function start() {
    if (locked) return;
    try {
      const permission = await requestRecordingPermissionsAsync();
      if (!permission.granted) {
        onError('Mikrofonzugriff fehlt.');
        return;
      }
      await setAudioModeAsync({
        allowsRecording: true,
        interruptionMode: 'doNotMix',
        playsInSilentMode: true,
        shouldPlayInBackground: false,
        shouldRouteThroughEarpiece: false,
      });
      await recorder.prepareToRecordAsync();
      recorder.record();
      setPhase('recording');
    } catch {
      onError('Die Aufnahme ist fehlgeschlagen.');
    }
  }

  function pause() {
    if (phase !== 'recording') return;
    recorder.pause();
    setPhase('paused');
  }

  function resume() {
    if (phase !== 'paused') return;
    recorder.record();
    setPhase('recording');
  }

  async function stop() {
    if (phase === 'idle') return;
    try {
      await recorder.stop();
      setPhase('idle');
      if (!recorder.uri) {
        onError('Bitte eine Aufnahme machen.');
        return;
      }
      onComplete(await recordingUpload(recorder.uri));
    } catch {
      setPhase('idle');
      onError('Die Aufnahme ist fehlgeschlagen.');
    }
  }

  return (
    <View style={styles.wrap} testID="diktat-steuerung">
      <View style={styles.stage}>
        {live && !paused ? <Animated.View style={[styles.ring, shell, ringStyle]} /> : null}
        <Animated.View style={[styles.shell, live ? styles.shellLive : styles.shellIdle, shell, pressStyle]}>
          {live ? (
            <View style={styles.actions}>
              <Pressable
                accessibilityLabel={paused ? 'Weiter' : 'Pause'}
                accessibilityRole="button"
                disabled={locked}
                onPress={paused ? resume : pause}
                onPressIn={pressIn}
                onPressOut={pressOut}
                style={styles.pauseButton}
                testID={paused ? 'diktat-weiter' : 'diktat-pause'}>
                <Text style={styles.pauseLabel}>{paused ? 'Weiter' : 'Pause'}</Text>
              </Pressable>
              <Pressable
                accessibilityLabel="Stop"
                accessibilityRole="button"
                disabled={locked}
                onPress={() => void stop()}
                onPressIn={pressIn}
                onPressOut={pressOut}
                style={styles.stopButton}
                testID="diktat-stop">
                <Text style={styles.stopLabel}>Stop</Text>
              </Pressable>
            </View>
          ) : (
            <Pressable
              accessibilityLabel="Aufnahme starten"
              accessibilityRole="button"
              disabled={locked}
              onPress={() => void start()}
              onPressIn={pressIn}
              onPressOut={pressOut}
              style={styles.micButton}
              testID="diktat-mikrofon">
              <MicGlyph />
            </Pressable>
          )}
        </Animated.View>
      </View>
      {live ? (
        <View style={styles.status} testID="diktat-aufnahme-status">
          <WaveBars active={live} level={metering} paused={paused} />
          <View style={styles.statusRow}>
            <Animated.View
              style={[styles.dot, { backgroundColor: paused ? colors.week : colors.fruit }, paused ? { opacity: 0.7 } : dotStyle]}
            />
            <Text style={styles.statusText}>
              {paused ? 'Pausiert' : 'Aufnahme läuft'} · {formatClock(recorderState.durationMillis)}
            </Text>
          </View>
        </View>
      ) : (
        <Text style={styles.hint}>{busy ? 'Wird gelesen …' : 'Tippen, um den Einkauf zu diktieren.'}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  stage: {
    alignItems: 'center',
    height: 124,
    justifyContent: 'center',
    marginBottom: 12,
    width: '100%',
  },
  ring: {
    backgroundColor: 'rgba(255, 79, 58, 0.18)',
    borderColor: colors.fruit,
    borderWidth: 2,
    position: 'absolute',
  },
  shell: {
    alignItems: 'center',
    borderWidth: 1,
    justifyContent: 'center',
    overflow: 'hidden',
  },
  shellIdle: {
    backgroundColor: colors.leaf,
    borderColor: colors.leaf,
  },
  shellLive: {
    backgroundColor: colors.card,
    borderColor: colors.line,
  },
  micButton: {
    alignItems: 'center',
    height: 92,
    justifyContent: 'center',
    width: 92,
  },
  micGlyph: {
    alignItems: 'center',
    height: 32,
    width: 24,
  },
  micHead: {
    backgroundColor: colors.cream,
    borderRadius: 8,
    height: 18,
    width: 12,
  },
  micYoke: {
    borderBottomLeftRadius: 10,
    borderBottomRightRadius: 10,
    borderBottomWidth: 2,
    borderColor: colors.cream,
    borderLeftWidth: 2,
    borderRightWidth: 2,
    height: 8,
    marginTop: 2,
    width: 18,
  },
  micStem: {
    backgroundColor: colors.cream,
    height: 6,
    width: 2,
  },
  actions: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    paddingHorizontal: 12,
    width: '100%',
  },
  pauseButton: {
    alignItems: 'center',
    backgroundColor: colors.card,
    borderColor: colors.line,
    borderRadius: 999,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 44,
    minWidth: 92,
    paddingHorizontal: 14,
  },
  stopButton: {
    alignItems: 'center',
    backgroundColor: colors.fruit,
    borderRadius: 999,
    justifyContent: 'center',
    minHeight: 44,
    minWidth: 92,
    paddingHorizontal: 14,
  },
  pauseLabel: {
    color: colors.brown,
    fontFamily: bodyBoldFont,
    fontSize: 14,
  },
  stopLabel: {
    color: colors.brown,
    fontFamily: bodyBoldFont,
    fontSize: 14,
  },
  waveRow: {
    alignItems: 'flex-end',
    flexDirection: 'row',
    gap: 6,
    height: 40,
    justifyContent: 'center',
  },
  waveBar: {
    borderRadius: 999,
    width: 6,
  },
  status: {
    alignItems: 'center',
    marginBottom: 8,
    width: '100%',
  },
  statusRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  dot: {
    borderRadius: 999,
    height: 10,
    width: 10,
  },
  statusText: {
    color: colors.brown,
    fontFamily: bodyMediumFont,
    fontSize: 15,
  },
  hint: {
    color: colors.brownSoft,
    fontFamily: bodyFont,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 4,
    textAlign: 'center',
  },
});
