import type {RobotClient} from './RobotClient';
import {WebSocketRobotClient} from './WebSocketRobotClient';
import {MockRobotClient} from './MockRobotClient';

export type {RobotClient, DiscoveryResult, Unsubscribe} from './RobotClient';
export {WebSocketRobotClient} from './WebSocketRobotClient';
export {MockRobotClient} from './MockRobotClient';

/**
 * ▶ 실제 ESP32 없이 개발할 때 true 로 두면 MockRobotClient 사용.
 *   실제 로봇으로 테스트할 땐 false.
 *   (나중엔 원격 config / 빌드 flavor 로 주입해도 됨)
 */
export const USE_MOCK_ROBOT = true;

let instance: RobotClient | null = null;

/**
 * 앱 전역에서 공유하는 단일 RobotClient 인스턴스.
 * 화면/스토어는 이 팩토리만 호출하고, 구현체 교체는 여기서만 일어난다.
 * → 향후 CloudRobotClient 추가 시 이 함수 한 줄만 바꾸면 된다.
 */
export function getRobotClient(): RobotClient {
  if (!instance) {
    instance = USE_MOCK_ROBOT
      ? new MockRobotClient()
      : new WebSocketRobotClient();
  }
  return instance;
}

/** 테스트 등에서 구현체를 강제 주입 */
export function setRobotClient(client: RobotClient): void {
  instance = client;
}
