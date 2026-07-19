import type {ChatMessage, ConnectionState, SavedRobot} from '@/types';
import {ROBOT_DEFAULT_PORT} from '@/constants/ble';
import type {DiscoveryResult, RobotClient, Unsubscribe} from './RobotClient';

/**
 * ESP32 없이 앱을 개발/테스트하기 위한 더미 구현체.
 * - connect(): 잠깐 뒤 'connected'로 전환
 * - sendMessage(): 규칙 기반 더미 답장을 지연 후 반환
 * - discover(): 항상 가짜 IP를 찾은 것처럼 반환
 *
 * RobotClientFactory에서 __DEV__ 플래그로 손쉽게 교체 가능.
 */
export class MockRobotClient implements RobotClient {
  private state: ConnectionState = 'idle';
  private messageListeners = new Set<(m: ChatMessage) => void>();
  private stateListeners = new Set<(s: ConnectionState) => void>();
  private timers = new Set<ReturnType<typeof setTimeout>>();

  getState(): ConnectionState {
    return this.state;
  }

  onMessage(callback: (message: ChatMessage) => void): Unsubscribe {
    this.messageListeners.add(callback);
    return () => this.messageListeners.delete(callback);
  }

  onStateChange(callback: (state: ConnectionState) => void): Unsubscribe {
    this.stateListeners.add(callback);
    return () => this.stateListeners.delete(callback);
  }

  connect(_ip: string, _port: number = ROBOT_DEFAULT_PORT): Promise<void> {
    this.setState('connecting');
    return new Promise(resolve => {
      this.schedule(() => {
        this.setState('connected');
        this.emitBot('안녕! 나 소다야 😊 오늘은 어떤 이야기를 해볼까?');
        resolve();
      }, 600);
    });
  }

  sendMessage(text: string): void {
    if (this.state !== 'connected') {
      throw new Error('로봇과 연결되어 있지 않습니다.');
    }
    // 타이핑 흉내 후 규칙 기반 답장
    this.schedule(() => this.emitBot(this.fakeReply(text)), 700);
  }

  private fakeReply(input: string): string {
    const t = input.trim();
    if (/날씨/.test(t)) {
      return '오늘은 맑고 기분 좋은 날이야! ☀️ 산책하기 딱 좋은 날씨야.';
    }
    if (/안녕|하이|hi/i.test(t)) {
      return '안녕! 만나서 반가워 💙';
    }
    if (/이름/.test(t)) {
      return '내 이름은 소다봇이야. 편하게 소다라고 불러줘!';
    }
    if (/기억/.test(t)) {
      return '응, 우리 나눈 이야기 잘 기억하고 있어 📌';
    }
    return `"${t}" 라고 했구나! 더 얘기해줘 😄`;
  }

  disconnect(): void {
    this.clearTimers();
    this.setState('disconnected');
  }

  discover(saved?: SavedRobot | null): Promise<DiscoveryResult | null> {
    return new Promise(resolve => {
      this.schedule(
        () =>
          resolve({
            ip: saved?.ip ?? '192.168.0.42',
            port: saved?.port ?? ROBOT_DEFAULT_PORT,
          }),
        400,
      );
    });
  }

  // --- helpers ---
  private emitBot(text: string): void {
    const message: ChatMessage = {
      id: `mockbot-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      role: 'bot',
      text,
      createdAt: Date.now(),
    };
    this.messageListeners.forEach(cb => cb(message));
  }

  private setState(next: ConnectionState): void {
    if (this.state === next) {
      return;
    }
    this.state = next;
    this.stateListeners.forEach(cb => cb(next));
  }

  private schedule(fn: () => void, ms: number): void {
    const t = setTimeout(() => {
      this.timers.delete(t);
      fn();
    }, ms);
    this.timers.add(t);
  }

  private clearTimers(): void {
    this.timers.forEach(clearTimeout);
    this.timers.clear();
  }
}
