import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import type {RootStackParamList} from './types';
import {colors} from '@/theme/colors';
import ScanScreen from '@/screens/ScanScreen';
import WifiSetupScreen from '@/screens/WifiSetupScreen';
import PairingCompleteScreen from '@/screens/PairingCompleteScreen';
import ChatScreen from '@/screens/ChatScreen';
import SettingsScreen from '@/screens/SettingsScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();

interface Props {
  /** 저장된 로봇이 있으면 바로 대화 화면으로 시작 */
  initialRouteName: keyof RootStackParamList;
}

export default function RootNavigator({initialRouteName}: Props) {
  return (
    <Stack.Navigator
      initialRouteName={initialRouteName}
      screenOptions={{
        headerStyle: {backgroundColor: colors.bg},
        headerTintColor: colors.text,
        headerTitleStyle: {fontWeight: '700'},
        headerShadowVisible: false,
        contentStyle: {backgroundColor: colors.bg},
      }}>
      <Stack.Screen
        name="Scan"
        component={ScanScreen}
        options={{title: '소다봇 찾기', headerShown: false}}
      />
      <Stack.Screen
        name="WifiSetup"
        component={WifiSetupScreen}
        options={{title: 'WiFi 연결'}}
      />
      <Stack.Screen
        name="PairingComplete"
        component={PairingCompleteScreen}
        options={{title: '연결 완료', headerBackVisible: false}}
      />
      <Stack.Screen
        name="Chat"
        component={ChatScreen}
        options={{title: '소다와 대화', headerBackVisible: false}}
      />
      <Stack.Screen
        name="Settings"
        component={SettingsScreen}
        options={{title: '설정'}}
      />
    </Stack.Navigator>
  );
}
