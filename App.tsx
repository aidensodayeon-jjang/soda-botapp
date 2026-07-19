import React, {useEffect, useState} from 'react';
import {ActivityIndicator, StatusBar, StyleSheet, View} from 'react-native';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {NavigationContainer} from '@react-navigation/native';
import RootNavigator from '@/navigation/RootNavigator';
import type {RootStackParamList} from '@/navigation/types';
import {useRobotStore} from '@/store/useRobotStore';
import {colors} from '@/theme/colors';

export default function App() {
  const hydrate = useRobotStore(s => s.hydrate);
  const hydrated = useRobotStore(s => s.hydrated);
  const savedRobot = useRobotStore(s => s.savedRobot);
  const [ready, setReady] = useState(false);

  // 앱 시작 시 저장된 로봇 정보 로드
  useEffect(() => {
    hydrate().finally(() => setReady(true));
  }, [hydrate]);

  if (!ready || !hydrated) {
    return (
      <View style={styles.splash}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  // 이미 페어링된 로봇이 있으면 바로 대화 화면으로
  const initialRoute: keyof RootStackParamList = savedRobot ? 'Chat' : 'Scan';

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" backgroundColor={colors.bg} />
      <NavigationContainer>
        <RootNavigator initialRouteName={initialRoute} />
      </NavigationContainer>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bg,
  },
});
