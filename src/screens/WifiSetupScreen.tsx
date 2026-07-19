import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import type {RootStackParamList} from '@/navigation/types';
import type {ProvisioningStatus} from '@/types';
import {ROBOT_DEFAULT_PORT} from '@/constants/ble';
import {colors, radius, spacing} from '@/theme/colors';
import {sodaBle} from '@/ble/bleManager';
import PrimaryButton from '@/components/PrimaryButton';

type Props = NativeStackScreenProps<RootStackParamList, 'WifiSetup'>;

type Phase =
  | {kind: 'form'}
  | {kind: 'connecting-ble'}
  | {kind: 'sending'}
  | {kind: 'provisioning'} // 로봇이 WiFi 접속 시도 중
  | {kind: 'error'; message: string};

export default function WifiSetupScreen({navigation, route}: Props) {
  const {device} = route.params;
  const [ssid, setSsid] = useState('');
  const [password, setPassword] = useState('');
  const [phase, setPhase] = useState<Phase>({kind: 'connecting-ble'});
  const unsubscribeRef = useRef<(() => void) | null>(null);

  // 화면 진입 시 BLE 연결
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await sodaBle.connect(device.id);
        if (!cancelled) {
          setPhase({kind: 'form'});
        }
      } catch (e) {
        if (!cancelled) {
          setPhase({
            kind: 'error',
            message:
              e instanceof Error ? e.message : '소다봇에 연결하지 못했어요.',
          });
        }
      }
    })();
    return () => {
      cancelled = true;
      unsubscribeRef.current?.();
      // 프로비저닝이 끝나기 전 화면을 벗어나면 BLE 연결 해제
      sodaBle.disconnect().catch(() => undefined);
    };
  }, [device.id]);

  const handleStatus = useCallback(
    (status: ProvisioningStatus) => {
      switch (status.state) {
        case 'connecting':
          setPhase({kind: 'provisioning'});
          break;
        case 'success':
          unsubscribeRef.current?.();
          navigation.replace('PairingComplete', {
            ip: status.ip,
            port: ROBOT_DEFAULT_PORT,
            deviceId: device.id,
            name: device.name,
          });
          break;
        case 'failed':
          setPhase({
            kind: 'error',
            message:
              status.reason === 'wrong_password'
                ? '비밀번호가 맞지 않아요. 다시 확인해 주세요.'
                : 'WiFi에 연결하지 못했어요. SSID와 비밀번호를 확인해 주세요.',
          });
          break;
      }
    },
    [navigation, device.id, device.name],
  );

  const onSubmit = useCallback(async () => {
    if (!ssid.trim()) {
      setPhase({kind: 'error', message: 'WiFi 이름(SSID)을 입력해 주세요.'});
      return;
    }
    try {
      setPhase({kind: 'sending'});
      // 상태 notify 먼저 구독한 뒤 자격증명 전송
      unsubscribeRef.current = sodaBle.subscribeProvisionStatus(
        handleStatus,
        msg => setPhase({kind: 'error', message: msg}),
      );
      await sodaBle.sendWifiCredentials({ssid: ssid.trim(), password});
      setPhase({kind: 'provisioning'});
    } catch (e) {
      setPhase({
        kind: 'error',
        message: e instanceof Error ? e.message : '전송에 실패했어요.',
      });
    }
  }, [ssid, password, handleStatus]);

  const busy =
    phase.kind === 'connecting-ble' ||
    phase.kind === 'sending' ||
    phase.kind === 'provisioning';

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <KeyboardAvoidingView
        style={{flex: 1}}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled">
          <Text style={styles.title}>집 WiFi에 연결해요</Text>
          <Text style={styles.desc}>
            소다봇이 사용할 집 WiFi 이름과 비밀번호를 알려주세요.{'\n'}
            5GHz가 아닌 2.4GHz WiFi를 사용해 주세요.
          </Text>

          <View style={styles.card}>
            <Text style={styles.label}>WiFi 이름 (SSID)</Text>
            <TextInput
              value={ssid}
              onChangeText={setSsid}
              placeholder="예: home_wifi"
              placeholderTextColor={colors.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
              editable={!busy}
              style={styles.input}
            />

            <Text style={[styles.label, {marginTop: spacing.lg}]}>비밀번호</Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="WiFi 비밀번호"
              placeholderTextColor={colors.textMuted}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              editable={!busy}
              style={styles.input}
            />
          </View>

          <StatusBanner phase={phase} deviceName={device.name} />
        </ScrollView>

        <View style={styles.footer}>
          <PrimaryButton
            label={busy ? '연결하는 중…' : '소다봇 연결하기'}
            onPress={onSubmit}
            loading={busy}
            disabled={phase.kind === 'connecting-ble'}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function StatusBanner({phase, deviceName}: {phase: Phase; deviceName: string}) {
  if (phase.kind === 'form') {
    return null;
  }
  if (phase.kind === 'error') {
    return (
      <View style={[styles.banner, styles.bannerError]}>
        <Text style={styles.bannerErrorText}>⚠️ {phase.message}</Text>
      </View>
    );
  }
  const map: Record<string, string> = {
    'connecting-ble': `${deviceName}에 연결하는 중…`,
    sending: 'WiFi 정보를 소다봇에 전달하는 중…',
    provisioning: '소다봇이 WiFi에 접속하고 있어요…',
  };
  return (
    <View style={[styles.banner, styles.bannerInfo]}>
      <ActivityIndicator color={colors.primary} />
      <Text style={styles.bannerInfoText}>{map[phase.kind]}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1, backgroundColor: colors.bg},
  content: {padding: spacing.xl},
  title: {fontSize: 22, fontWeight: '800', color: colors.text},
  desc: {
    fontSize: 14,
    color: colors.textSub,
    marginTop: spacing.sm,
    lineHeight: 20,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginTop: spacing.xl,
  },
  label: {fontSize: 13, fontWeight: '700', color: colors.textSub, marginBottom: spacing.sm},
  input: {
    height: 48,
    borderRadius: radius.sm,
    backgroundColor: colors.bgSoft,
    paddingHorizontal: spacing.md,
    fontSize: 16,
    color: colors.text,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.md,
    padding: spacing.lg,
    marginTop: spacing.lg,
  },
  bannerInfo: {backgroundColor: colors.bgSoft},
  bannerInfoText: {marginLeft: spacing.md, color: colors.textSub, fontSize: 14, flex: 1},
  bannerError: {backgroundColor: '#FEECEC'},
  bannerErrorText: {color: colors.danger, fontSize: 14, flex: 1, fontWeight: '600'},
  footer: {padding: spacing.xl, paddingTop: spacing.md},
});
