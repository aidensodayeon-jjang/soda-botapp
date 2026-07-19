/**
 * 앱 전역에서 공유하는 타입 정의
 */

/** BLE 스캔으로 발견한 소다봇 후보 디바이스 */
export interface DiscoveredDevice {
  id: string; // BLE peripheral id (iOS uuid / android MAC)
  name: string;
  rssi: number | null;
}

/** WiFi 자격증명 (앱 -> 로봇으로 BLE 전송) */
export interface WifiCredentials {
  ssid: string;
  password: string;
}

/**
 * 로봇이 BLE notify로 회신하는 프로비저닝 상태.
 * ESP32 펌웨어와 합의된 JSON 스키마라고 가정한다.
 */
export type ProvisioningStatus =
  | {state: 'connecting'}
  | {state: 'success'; ip: string}
  | {state: 'failed'; reason?: string};

/** AsyncStorage에 저장하는 페어링된 로봇 정보 */
export interface SavedRobot {
  deviceId: string; // BLE id (재설정 시 사용)
  name: string;
  ip: string;
  port: number;
  lastSeenAt: number; // epoch ms
}

/** 채팅 메시지 */
export interface ChatMessage {
  id: string;
  role: 'user' | 'bot' | 'system';
  text: string;
  createdAt: number;
}

/** RobotClient 연결 상태 */
export type ConnectionState =
  | 'idle'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'disconnected'
  | 'error';
