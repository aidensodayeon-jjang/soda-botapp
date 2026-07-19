/**
 * BLE 프로비저닝 스펙 (ESP32 펌웨어와 합의 필요).
 *
 * ⚠️ 아래 UUID는 임시값이다. 실제 펌웨어 개발 시 동일한 값으로 맞춰야 하며,
 *    양쪽(앱/펌웨어)에서 이 파일 하나만 수정하면 되도록 상수로 분리했다.
 *
 * 표준 128-bit custom UUID 사용. (온라인 UUID 생성기로 발급 → 고정)
 */
export const BLE = {
  /** 소다봇 프로비저닝 서비스 */
  SERVICE_UUID: '6b8a0001-4f2a-4b3c-9d5e-1a2b3c4d5e6f',

  /**
   * WiFi 자격증명 쓰기용 characteristic (Write / WriteWithoutResponse).
   * 앱 -> 로봇 방향. payload: JSON `{ "ssid": "...", "password": "..." }` (UTF-8)
   */
  CHAR_WIFI_CREDENTIALS: '6b8a0002-4f2a-4b3c-9d5e-1a2b3c4d5e6f',

  /**
   * 페어링 상태 / IP 회신용 characteristic (Notify).
   * 로봇 -> 앱 방향. payload: JSON ProvisioningStatus (UTF-8)
   *   { "state": "connecting" }
   *   { "state": "success", "ip": "192.168.0.42" }
   *   { "state": "failed", "reason": "wrong_password" }
   */
  CHAR_PROVISION_STATUS: '6b8a0003-4f2a-4b3c-9d5e-1a2b3c4d5e6f',
} as const;

/** 소다봇 BLE 광고 이름 접두사 — 스캔 결과 필터링에 사용 */
export const SODA_DEVICE_NAME_PREFIX = 'SODABOT';

/** 로봇 로컬 서버 기본 포트 (REST + WebSocket 공용) */
export const ROBOT_DEFAULT_PORT = 8080;
