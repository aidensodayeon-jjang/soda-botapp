import type {ChatMessage, ConnectionState, SavedRobot} from '@/types';
import {ROBOT_DEFAULT_PORT} from '@/constants/ble';
import type {DiscoveryResult, RobotClient, Unsubscribe} from './RobotClient';
import {discoverOnSubnet} from './discovery';

/**
 * 로봇과 주고받는 WS 프레임 스키마 (ESP32 펌웨어와 합의 가정).
 *   앱 -> 로봇 : { "type": "message", "text": "..." }
 *   로봇 -> 앱 : { "type": "message", "text": "..." }
 *              { "type": "typing" }         // (선택) 타이핑 인디케이터
 */
interface WsFrame {
  type: 'message' | 'typing' | string;
  text?: string;
}

const RECONNECT_BASE_MS = 1000;
const RECONNECT_MAX_MS = 15000;

/** 로컬 WiFi 직결(WebSocket) 구현체 */
export class WebSocketRobotClient implements RobotClient {
  private ws: WebSocket | null = null;
  private state: ConnectionState = 'idle';
  private ip: string | null = null;
  private port: number = ROBOT_DEFAULT_PORT;

  private messageListeners = new Set<(m: ChatMessage) => void>();
  private stateListeners = new Set<(s: ConnectionState) => void>();

  private reconnectAttempts = 0;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private manuallyClosed = false;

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

  connect(ip: string, port: number = ROBOT_DEFAULT_PORT): Promise<void> {
    this.ip = ip;
    this.port = port;
    this.manuallyClosed = false;
    this.reconnectAttempts = 0;
    return this.open();
  }

  private open(): Promise<void> {
    if (!this.ip) {
      return Promise.reject(new Error('연결할 IP가 없습니다.'));
    }
    this.clearReconnectTimer();
    this.setState(this.reconnectAttempts > 0 ? 'reconnecting' : 'connecting');

    return new Promise<void>((resolve, reject) => {
      const url = `ws://${this.ip}:${this.port}/soda/ws`;
      let settled = false;
      const ws = new WebSocket(url);
      this.ws = ws;

      ws.onopen = () => {
        settled = true;
        this.reconnectAttempts = 0;
        this.setState('connected');
        resolve();
      };

      ws.onmessage = event => {
        this.handleRawMessage(event.data);
      };

      ws.onerror = () => {
        // onclose가 뒤이어 호출되며 거기서 재연결 처리
        if (!settled) {
          settled = true;
          reject(new Error('로봇에 연결할 수 없습니다.'));
        }
      };

      ws.onclose = () => {
        this.ws = null;
        if (this.manuallyClosed) {
          this.setState('disconnected');
          return;
        }
        this.setState('reconnecting');
        this.scheduleReconnect();
      };
    });
  }

  private handleRawMessage(raw: unknown): void {
    if (typeof raw !== 'string') {
      return;
    }
    let frame: WsFrame | null = null;
    try {
      frame = JSON.parse(raw) as WsFrame;
    } catch {
      // JSON이 아니면 평문 텍스트로 취급
      frame = {type: 'message', text: raw};
    }
    if (frame.type === 'message' && typeof frame.text === 'string') {
      const message: ChatMessage = {
        id: `bot-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        role: 'bot',
        text: frame.text,
        createdAt: Date.now(),
      };
      this.messageListeners.forEach(cb => cb(message));
    }
  }

  sendMessage(text: string): void {
    const trimmed = text.trim();
    if (!trimmed) {
      return;
    }
    if (this.ws && this.state === 'connected') {
      const frame: WsFrame = {type: 'message', text: trimmed};
      this.ws.send(JSON.stringify(frame));
    } else {
      // 미연결 상태에서의 전송 시도 — 상위에서 상태 확인 후 재시도 유도
      throw new Error('로봇과 연결되어 있지 않습니다.');
    }
  }

  disconnect(): void {
    this.manuallyClosed = true;
    this.clearReconnectTimer();
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.setState('disconnected');
  }

  private scheduleReconnect(): void {
    this.clearReconnectTimer();
    this.reconnectAttempts += 1;
    const delay = Math.min(
      RECONNECT_BASE_MS * 2 ** (this.reconnectAttempts - 1),
      RECONNECT_MAX_MS,
    );
    this.reconnectTimer = setTimeout(() => {
      this.open().catch(() => {
        // open 실패 시 onclose 경로로 다시 예약됨
      });
    }, delay);
  }

  private clearReconnectTimer(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  private setState(next: ConnectionState): void {
    if (this.state === next) {
      return;
    }
    this.state = next;
    this.stateListeners.forEach(cb => cb(next));
  }

  discover(saved?: SavedRobot | null): Promise<DiscoveryResult | null> {
    const hintIp = saved?.ip ?? this.ip ?? null;
    const port = saved?.port ?? this.port;
    return discoverOnSubnet(hintIp, port);
  }
}
