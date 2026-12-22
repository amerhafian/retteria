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
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import type { CaptureUpload } from '../capture-client';
import { colors } from '../theme';

type Phase = 'idle' | 'recording' | 'paused';

const SPRING = { damping: 16, stiffness: 180, mass: 0.8 };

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

function MicGlyph({ cream }: { cream?: boolean }) {
  const ink = cream ? colors.cream : colors.fruit;
  return (
    <View style={styles.micGlyph}>
      <View style={[styles.micHead, { backgroundColor: ink }]} />
      <View style={[styles.micYoke, { borderColor: ink }]} />
      <View style={[styles.micStem, { backgroundColor: ink }]} />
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
    pulse.value = withRepeat(withTiming(1, { duration: 480, easing: Easing.inOut(Easing.quad) }), -1, true);
  }, [active, paused, pulse, reduced]);

  return (
    <View style={styles.waveRow}>
      {[0.35, 0.62, 0.9, 1, 0.74, 0.5, 0.86, 0.58, 0.4, 0.7, 0.48].map((weight, index) => (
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
    return { height: 10 + pulse.value * weight * live * 42 };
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
  const halo = useSharedValue(0.92);
  const liveDot = useSharedValue(1);
  const press = useSharedValue(1);
  const meter = useSharedValue(0.3);
  const stageWidth = useSharedValue(312);

  phaseRef.current = phase;
  const live = phase !== 'idle';
  const paused = phase === 'paused';
  const metering = recorderState.metering ?? -40;
  const locked = !!disabled || !!busy;

  useEffect(() => {
    expand.value = reduced
      ? live
        ? 1
        : 0
      : withSpring(live ? 1 : 0, SPRING);
  }, [expand, live, reduced]);

  useEffect(() => {
    const next = paused ? 0.28 : Math.max(0.18, Math.min(1, (metering + 50) / 50));
    meter.value = withTiming(next, { duration: reduced ? 0 : 90 });
  }, [meter, metering, paused, reduced]);

  useEffect(() => {
    if (!live || paused || reduced) {
      ring.value = withTiming(0, { duration: 180 });
      halo.value = withTiming(paused ? 1 : 0.92, { duration: 180 });
      liveDot.value = withTiming(paused ? 0.7 : 1, { duration: 180 });
      return;
    }
    ring.value = withRepeat(withTiming(1, { duration: 1200, easing: Easing.out(Easing.quad) }), -1, false);
    halo.value = withRepeat(withTiming(1.08, { duration: 900, easing: Easing.inOut(Easing.quad) }), -1, true);
    liveDot.value = withRepeat(withTiming(0.25, { duration: 640, easing: Easing.inOut(Easing.quad) }), -1, true);
  }, [halo, live, liveDot, paused, reduced, ring]);

  useEffect(() => {
    if (live || reduced) {
      halo.value = live ? halo.value : withTiming(0.92, { duration: 180 });
      return;
    }
    halo.value = withRepeat(withTiming(1.04, { duration: 1400, easing: Easing.inOut(Easing.quad) }), -1, true);
  }, [halo, live, reduced]);

  useEffect(() => {
    return () => {
      if (phaseRef.current === 'idle') return;
      void recorder.stop().catch(() => undefined);
    };
  }, [recorder]);

  const shell = useAnimatedStyle(() => ({
    width: interpolate(expand.value, [0, 1], [148, Math.max(220, stageWidth.value)]),
    height: interpolate(expand.value, [0, 1], [148, 92]),
    borderRadius: interpolate(expand.value, [0, 1], [74, 46]),
  }));

  const ringStyle = useAnimatedStyle(() => ({
    opacity: interpolate(ring.value, [0, 1], [0.42, 0]),
    transform: [{ scale: interpolate(ring.value, [0, 1], [1, 1.18]) * (0.92 + meter.value * 0.16) }],
  }));

  const haloStyle = useAnimatedStyle(() => ({
    opacity: live ? 0.22 + meter.value * 0.28 : 0.18,
    transform: [{ scale: halo.value }],
  }));

  const idleHaloStyle = useAnimatedStyle(() => ({
    opacity: 0.16,
    transform: [{ scale: halo.value }],
  }));

  const dotStyle = useAnimatedStyle(() => ({ opacity: liveDot.value }));
  const pressStyle = useAnimatedStyle(() => ({ transform: [{ scale: press.value }] }));

  function pressIn() {
    if (!locked && !reduced) press.value = withTiming(0.94, { duration: 90 });
  }

  function pressOut() {
    if (!reduced) press.value = withSpring(1, SPRING);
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
    <View
      onLayout={(event) => {
        stageWidth.value = Math.max(220, event.nativeEvent.layout.width - 24);
      }}
      style={styles.stage}
      testID="diktat-steuerung">
      <Text style={styles.kicker}>{live ? (paused ? 'Pausiert' : 'Aufnahme') : 'Diktat'}</Text>
      <Text style={styles.lead}>
        {busy
          ? 'Wird gelesen …'
          : live
            ? paused
              ? 'Weiter spricht denselben Einkauf. Stop sendet.'
              : 'Pause hält an. Stop sendet den Einkauf.'
            : 'Ein Tipp startet. Danach Pause und Stop.'}
      </Text>
      <View style={styles.hero}>
        {live && !paused ? <Animated.View style={[styles.ring, shell, ringStyle]} /> : null}
        {live ? <Animated.View style={[styles.halo, haloStyle]} /> : <Animated.View style={[styles.idleHalo, idleHaloStyle]} />}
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
              <View style={styles.liveMeter}>
                <MicGlyph />
                <Text style={styles.clock}>{formatClock(recorderState.durationMillis)}</Text>
              </View>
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
              <MicGlyph cream />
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
        <Text style={styles.hint}>{busy ? 'Die Aufnahme wird ausgewertet.' : 'Tippen, um den Einkauf zu diktieren.'}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    alignItems: 'center',
    backgroundColor: colors.card,
    borderColor: colors.line,
    borderRadius: 28,
    borderWidth: 1,
    overflow: 'hidden',
    paddingBottom: 22,
    paddingHorizontal: 16,
    paddingTop: 22,
  },
  kicker: {
    color: colors.fruit,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  lead: {
    color: colors.brownSoft,
    fontSize: 15,
    lineHeight: 21,
    marginTop: 8,
    marginBottom: 8,
    textAlign: 'center',
  },
  hero: {
    alignItems: 'center',
    height: 196,
    justifyContent: 'center',
    width: '100%',
  },
  ring: {
    backgroundColor: 'rgba(199, 54, 47, 0.22)',
    borderColor: colors.fruit,
    borderWidth: 2,
    position: 'absolute',
  },
  halo: {
    backgroundColor: 'rgba(199, 54, 47, 0.28)',
    borderRadius: 999,
    height: 168,
    position: 'absolute',
    width: 168,
  },
  idleHalo: {
    backgroundColor: 'rgba(232, 140, 122, 0.35)',
    borderRadius: 999,
    height: 176,
    position: 'absolute',
    width: 176,
  },
  shell: {
    alignItems: 'center',
    borderWidth: 1,
    justifyContent: 'center',
    overflow: 'hidden',
  },
  shellIdle: {
    backgroundColor: colors.fruit,
    borderColor: colors.fruit,
  },
  shellLive: {
    backgroundColor: '#FFFFFF',
    borderColor: colors.line,
  },
  micButton: {
    alignItems: 'center',
    height: 148,
    justifyContent: 'center',
    width: 148,
  },
  micGlyph: {
    alignItems: 'center',
    height: 36,
    width: 26,
  },
  micHead: {
    borderRadius: 8,
    height: 20,
    width: 13,
  },
  micYoke: {
    borderBottomLeftRadius: 10,
    borderBottomRightRadius: 10,
    borderBottomWidth: 2,
    borderLeftWidth: 2,
    borderRightWidth: 2,
    height: 9,
    marginTop: 2,
    width: 20,
  },
  micStem: {
    height: 7,
    width: 2,
  },
  actions: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    width: '100%',
  },
  liveMeter: {
    alignItems: 'center',
    flex: 1,
    gap: 2,
  },
  clock: {
    color: colors.brown,
    fontSize: 13,
    fontVariant: ['tabular-nums'],
    fontWeight: '700',
  },
  pauseButton: {
    alignItems: 'center',
    backgroundColor: colors.cream,
    borderColor: colors.line,
    borderRadius: 999,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 48,
    minWidth: 84,
    paddingHorizontal: 12,
  },
  stopButton: {
    alignItems: 'center',
    backgroundColor: colors.fruit,
    borderRadius: 999,
    justifyContent: 'center',
    minHeight: 48,
    minWidth: 84,
    paddingHorizontal: 12,
  },
  pauseLabel: {
    color: colors.brown,
    fontSize: 15,
    fontWeight: '700',
  },
  stopLabel: {
    color: colors.cream,
    fontSize: 15,
    fontWeight: '700',
  },
  waveRow: {
    alignItems: 'flex-end',
    flexDirection: 'row',
    gap: 5,
    height: 56,
    justifyContent: 'center',
  },
  waveBar: {
    borderRadius: 999,
    width: 6,
  },
  status: {
    alignItems: 'center',
    marginTop: 4,
    width: '100%',
  },
  statusRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  dot: {
    borderRadius: 999,
    height: 10,
    width: 10,
  },
  statusText: {
    color: colors.brown,
    fontSize: 15,
    fontWeight: '600',
  },
  hint: {
    color: colors.brownSoft,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 4,
    textAlign: 'center',
  },
});
