import type {ChatMessage, ConnectionState, SavedRobot} from '@/types';

export type Unsubscribe = () => void;

/** discover() 결과 — 로봇을 찾은 위치 */
export interface DiscoveryResult {
  ip: string;
  port: number;
}

/**
 * 로봇 통신 추상화 계층.
 *
 * 이 인터페이스만 화면/스토어에서 사용하고, 구현체는 갈아끼운다:
 *   - WebSocketRobotClient : 현재(로컬 WiFi 직결) 구현
 *   - MockRobotClient      : ESP32 없이 개발/테스트용 더미
 *   - (향후) CloudRobotClient : 클라우드 엔드포인트 구현
 *
 * 화면은 connect / sendMessage / onMessage / onStateChange 만 알면 되고
 * 전송 프로토콜(WS vs MQTT vs HTTP long-poll 등)은 구현체 내부 관심사다.
 */
export interface RobotClient {
  /** 지정한 IP(+포트)로 실시간 연결을 맺는다. */
  connect(ip: string, port?: number): Promise<void>;

  /** 연결을 끊는다. (자동 재연결도 중단) */
  disconnect(): void;

  /** 텍스트 메시지를 로봇으로 전송한다. */
  sendMessage(text: string): void;

  /** 로봇으로부터 수신한 메시지를 구독한다. */
  onMessage(callback: (message: ChatMessage) => void): Unsubscribe;

  /** 연결 상태 변화를 구독한다. */
  onStateChange(callback: (state: ConnectionState) => void): Unsubscribe;

  /** 현재 연결 상태 */
  getState(): ConnectionState;

  /**
   * 로봇 위치 탐색.
   * 1) 저장된 IP 우선 시도 → 응답하면 그대로 사용
   * 2) 실패 시 같은 서브넷 스캔 (fallback)
   * 찾지 못하면 null.
   */
  discover(saved?: SavedRobot | null): Promise<DiscoveryResult | null>;
}
