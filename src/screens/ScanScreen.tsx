import React, {useCallback, useEffect} from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import type {RootStackParamList} from '@/navigation/types';
import type {DiscoveredDevice} from '@/types';
import {colors, radius, spacing} from '@/theme/colors';
import {sodaBle} from '@/ble/bleManager';
import {USE_MOCK_ROBOT} from '@/robot';
import {useRobotStore} from '@/store/useRobotStore';
import PrimaryButton from '@/components/PrimaryButton';

type Props = NativeStackScreenProps<RootStackParamList, 'Scan'>;

export default function ScanScreen({navigation}: Props) {
  const isScanning = useRobotStore(s => s.isScanning);
  const devices = useRobotStore(s => s.scannedDevices);
  const setScanning = useRobotStore(s => s.setScanning);
  const upsert = useRobotStore(s => s.upsertScannedDevice);
  const clearDevices = useRobotStore(s => s.clearScannedDevices);

  const startScan = useCallback(async () => {
    clearDevices();
    setScanning(true);
    try {
      await sodaBle.startScan(
        d => upsert(d),
        msg => {
          setScanning(false);
          showError(msg);
        },
      );
      // 10초 후 자동 중지
      setTimeout(() => {
        sodaBle.stopScan();
        setScanning(false);
      }, 10000);
    } catch (e) {
      setScanning(false);
      showError(e instanceof Error ? e.message : '스캔을 시작할 수 없어요.');
    }
  }, [clearDevices, setScanning, upsert]);

  useEffect(() => {
    return () => sodaBle.stopScan();
  }, []);

  const onSelect = useCallback(
    (device: DiscoveredDevice) => {
      sodaBle.stopScan();
      setScanning(false);
      navigation.navigate('WifiSetup', {device});
    },
    [navigation, setScanning],
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.hero}>
        <View style={styles.robotBadge}>
          <Text style={styles.robotEmoji}>🤖</Text>
        </View>
        <Text style={styles.title}>SODABOT</Text>
        <Text style={styles.subtitle}>너의 가장 가까운 친구, 소다봇</Text>
        <Text style={styles.helper}>
          소다봇의 전원을 켜고{'\n'}아래 버튼을 눌러 찾아보세요.
        </Text>
      </View>

      <View style={styles.listArea}>
        {devices.length === 0 ? (
          <View style={styles.empty}>
            {isScanning ? (
              <>
                <ActivityIndicator color={colors.primary} />
                <Text style={styles.emptyText}>소다봇을 찾고 있어요…</Text>
              </>
            ) : (
              <Text style={styles.emptyText}>
                아직 찾은 소다봇이 없어요.
              </Text>
            )}
          </View>
        ) : (
          <FlatList
            data={devices}
            keyExtractor={item => item.id}
            contentContainerStyle={{paddingBottom: spacing.lg}}
            renderItem={({item}) => (
              <DeviceRow device={item} onPress={() => onSelect(item)} />
            )}
          />
        )}
      </View>

      <View style={styles.footer}>
        <PrimaryButton
          label={isScanning ? '찾는 중…' : '소다봇 찾기'}
          onPress={startScan}
          loading={isScanning}
        />
        {/* Mock 모드 전용: 하드웨어 없이 대화 화면 미리보기 */}
        {USE_MOCK_ROBOT && (
          <Pressable
            onPress={() => navigation.navigate('Chat')}
            style={styles.demoBtn}>
            <Text style={styles.demoText}>🧪 데모 모드로 대화 열기</Text>
          </Pressable>
        )}
      </View>
    </SafeAreaView>
  );
}

function DeviceRow({
  device,
  onPress,
}: {
  device: DiscoveredDevice;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({pressed}) => [styles.deviceRow, pressed && styles.rowPressed]}>
      <View style={styles.deviceIcon}>
        <Text style={{fontSize: 18}}>💙</Text>
      </View>
      <View style={{flex: 1}}>
        <Text style={styles.deviceName}>{device.name}</Text>
        <Text style={styles.deviceMeta}>
          신호 세기 {device.rssi ?? '-'} dBm
        </Text>
      </View>
      <Text style={styles.chevron}>›</Text>
    </Pressable>
  );
}

function showError(msg: string) {
  // 간단히 콘솔 + (실기기에선 Alert로 대체 가능)
  // eslint-disable-next-line no-console
  console.warn('[BLE]', msg);
}

const styles = StyleSheet.create({
  safe: {flex: 1, backgroundColor: colors.bg},
  hero: {alignItems: 'center', paddingTop: spacing.xxl, paddingHorizontal: spacing.xl},
  robotBadge: {
    width: 96,
    height: 96,
    borderRadius: 28,
    backgroundColor: colors.bgSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  robotEmoji: {fontSize: 48},
  title: {fontSize: 28, fontWeight: '800', color: colors.text, letterSpacing: 1},
  subtitle: {fontSize: 15, color: colors.textSub, marginTop: spacing.sm},
  helper: {
    fontSize: 14,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.lg,
    lineHeight: 20,
  },
  listArea: {flex: 1, marginTop: spacing.xl, paddingHorizontal: spacing.xl},
  empty: {flex: 1, alignItems: 'center', justifyContent: 'center'},
  emptyText: {color: colors.textMuted, marginTop: spacing.md, fontSize: 14},
  deviceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  rowPressed: {backgroundColor: colors.bgSoft},
  deviceIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.bgSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  deviceName: {fontSize: 16, fontWeight: '700', color: colors.text},
  deviceMeta: {fontSize: 12, color: colors.textMuted, marginTop: 2},
  chevron: {fontSize: 24, color: colors.textMuted},
  footer: {padding: spacing.xl},
  demoBtn: {alignItems: 'center', paddingVertical: spacing.md, marginTop: spacing.sm},
  demoText: {color: colors.textSub, fontSize: 14, fontWeight: '600'},
});
