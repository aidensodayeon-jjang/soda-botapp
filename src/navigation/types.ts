import type {DiscoveredDevice} from '@/types';

/** 네비게이션 스택 파라미터 정의 */
export type RootStackParamList = {
  Scan: undefined;
  WifiSetup: {device: DiscoveredDevice};
  PairingComplete: {ip: string; port: number; deviceId: string; name: string};
  Chat: undefined;
  Settings: undefined;
};
