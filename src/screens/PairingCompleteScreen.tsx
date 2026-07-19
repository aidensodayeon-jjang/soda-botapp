import React, {useEffect, useState} from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import type {RootStackParamList} from '@/navigation/types';
import {colors, radius, spacing} from '@/theme/colors';
import {useRobotStore} from '@/store/useRobotStore';
import PrimaryButton from '@/components/PrimaryButton';

type Props = NativeStackScreenProps<RootStackParamList, 'PairingComplete'>;

export default function PairingCompleteScreen({navigation, route}: Props) {
  const {ip, port, deviceId, name} = route.params;
  const persistRobot = useRobotStore(s => s.persistRobot);
  const [saved, setSaved] = useState(false);

  // 받은 IP를 AsyncStorage에 저장
  useEffect(() => {
    persistRobot({
      deviceId,
      name,
      ip,
      port,
      lastSeenAt: Date.now(),
    }).finally(() => setSaved(true));
  }, [persistRobot, deviceId, name, ip, port]);

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <View style={styles.body}>
        <View style={styles.check}>
          <Text style={styles.checkEmoji}>🎉</Text>
        </View>
        <Text style={styles.title}>소다봇 연결 완료!</Text>
        <Text style={styles.desc}>
          이제 {name}와 대화할 수 있어요.{'\n'}같은 WiFi에서 자동으로 연결돼요.
        </Text>

        <View style={styles.infoCard}>
          <InfoRow label="소다봇" value={name} />
          <View style={styles.divider} />
          <InfoRow label="집에서의 주소" value={`${ip}:${port}`} />
          <View style={styles.divider} />
          <InfoRow label="저장 상태" value={saved ? '저장됨 ✅' : '저장 중…'} />
        </View>
      </View>

      <View style={styles.footer}>
        <PrimaryButton
          label="소다와 대화 시작하기"
          onPress={() => navigation.replace('Chat')}
          disabled={!saved}
        />
      </View>
    </SafeAreaView>
  );
}

function InfoRow({label, value}: {label: string; value: string}) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1, backgroundColor: colors.bg},
  body: {flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl},
  check: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: colors.bgSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
  },
  checkEmoji: {fontSize: 44},
  title: {fontSize: 24, fontWeight: '800', color: colors.text},
  desc: {
    fontSize: 15,
    color: colors.textSub,
    textAlign: 'center',
    marginTop: spacing.md,
    lineHeight: 22,
  },
  infoCard: {
    alignSelf: 'stretch',
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginTop: spacing.xxl,
  },
  row: {flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.md},
  rowLabel: {fontSize: 14, color: colors.textSub},
  rowValue: {fontSize: 14, fontWeight: '700', color: colors.text},
  divider: {height: 1, backgroundColor: colors.border},
  footer: {padding: spacing.xl},
});
