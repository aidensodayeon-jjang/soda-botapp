import React, {useCallback, useState} from 'react';
import {Alert, Pressable, StyleSheet, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import type {RootStackParamList} from '@/navigation/types';
import {colors, radius, spacing} from '@/theme/colors';
import {getRobotClient} from '@/robot';
import {useRobotStore} from '@/store/useRobotStore';

type Props = NativeStackScreenProps<RootStackParamList, 'Settings'>;

export default function SettingsScreen({navigation}: Props) {
  const savedRobot = useRobotStore(s => s.savedRobot);
  const resetRobot = useRobotStore(s => s.resetRobot);
  const persistRobot = useRobotStore(s => s.persistRobot);
  const [rediscovering, setRediscovering] = useState(false);

  // 로봇 재검색: 저장된 IP 우선 → 서브넷 스캔
  const onRediscover = useCallback(async () => {
    if (!savedRobot) {
      return;
    }
    setRediscovering(true);
    try {
      const client = getRobotClient();
      const found = await client.discover(savedRobot);
      if (found) {
        // 새 IP를 저장하고 재연결
        await persistRobot({
          ...savedRobot,
          ip: found.ip,
          port: found.port,
          lastSeenAt: Date.now(),
        });
        await client.connect(found.ip, found.port);
        Alert.alert('소다봇을 찾았어요', `주소: ${found.ip}:${found.port}`);
      } else {
        Alert.alert(
          '소다봇을 찾지 못했어요',
          '같은 WiFi에 연결되어 있는지 확인하거나, WiFi를 다시 설정해 주세요.',
        );
      }
    } finally {
      setRediscovering(false);
    }
  }, [savedRobot, persistRobot]);

  // WiFi 재설정: BLE 페어링부터 다시 (스캔 화면으로)
  const onReconfigureWifi = useCallback(() => {
    navigation.navigate('Scan');
  }, [navigation]);

  // 저장된 정보 초기화
  const onReset = useCallback(() => {
    Alert.alert(
      '소다봇 정보를 지울까요?',
      '저장된 연결 정보가 삭제되고 처음부터 다시 연결해야 해요.',
      [
        {text: '취소', style: 'cancel'},
        {
          text: '초기화',
          style: 'destructive',
          onPress: async () => {
            await resetRobot();
            navigation.reset({index: 0, routes: [{name: 'Scan'}]});
          },
        },
      ],
    );
  }, [resetRobot, navigation]);

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <View style={styles.content}>
        {/* 저장된 로봇 정보 */}
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={{fontSize: 26}}>🤖</Text>
          </View>
          <View style={{flex: 1}}>
            <Text style={styles.robotName}>{savedRobot?.name ?? '연결된 소다봇 없음'}</Text>
            <Text style={styles.robotAddr}>
              {savedRobot ? `${savedRobot.ip}:${savedRobot.port}` : '아직 페어링되지 않았어요'}
            </Text>
          </View>
        </View>

        <View style={styles.section}>
          <SettingRow
            icon="🔍"
            title="소다봇 다시 찾기"
            subtitle="연결이 안 될 때 집 안에서 소다봇을 다시 검색해요"
            onPress={onRediscover}
            loading={rediscovering}
            disabled={!savedRobot}
          />
          <SettingRow
            icon="📶"
            title="WiFi 다시 설정하기"
            subtitle="다른 WiFi로 바꾸거나 재연결이 필요할 때"
            onPress={onReconfigureWifi}
          />
          <SettingRow
            icon="🗑️"
            title="소다봇 정보 초기화"
            subtitle="저장된 연결 정보를 모두 지워요"
            onPress={onReset}
            danger
          />
        </View>

        <Text style={styles.version}>SODA Companion v0.1.0</Text>
      </View>
    </SafeAreaView>
  );
}

function SettingRow({
  icon,
  title,
  subtitle,
  onPress,
  loading,
  disabled,
  danger,
}: {
  icon: string;
  title: string;
  subtitle: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  danger?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({pressed}) => [
        styles.row,
        pressed && styles.rowPressed,
        (disabled || loading) && {opacity: 0.5},
      ]}>
      <Text style={styles.rowIcon}>{icon}</Text>
      <View style={{flex: 1}}>
        <Text style={[styles.rowTitle, danger && {color: colors.danger}]}>
          {loading ? '검색 중…' : title}
        </Text>
        <Text style={styles.rowSubtitle}>{subtitle}</Text>
      </View>
      <Text style={styles.chevron}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1, backgroundColor: colors.bg},
  content: {flex: 1, padding: spacing.xl},
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bgSoft,
    borderRadius: radius.md,
    padding: spacing.lg,
    marginBottom: spacing.xl,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.lg,
  },
  robotName: {fontSize: 17, fontWeight: '800', color: colors.text},
  robotAddr: {fontSize: 13, color: colors.textSub, marginTop: 2},
  section: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rowPressed: {backgroundColor: colors.bgSoft},
  rowIcon: {fontSize: 22, marginRight: spacing.lg},
  rowTitle: {fontSize: 15, fontWeight: '700', color: colors.text},
  rowSubtitle: {fontSize: 12, color: colors.textMuted, marginTop: 2},
  chevron: {fontSize: 22, color: colors.textMuted},
  version: {textAlign: 'center', color: colors.textMuted, marginTop: spacing.xxl, fontSize: 12},
});
