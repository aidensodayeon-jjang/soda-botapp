import {MockRobotClient} from '@/robot/MockRobotClient';
import type {ChatMessage, ConnectionState} from '@/types';

describe('MockRobotClient', () => {
  it('connect 후 connected 상태가 되고 인사 메시지를 보낸다', async () => {
    const client = new MockRobotClient();
    const states: ConnectionState[] = [];
    const messages: ChatMessage[] = [];
    client.onStateChange(s => states.push(s));
    client.onMessage(m => messages.push(m));

    await client.connect('192.168.0.42');

    expect(client.getState()).toBe('connected');
    expect(states).toContain('connecting');
    expect(states).toContain('connected');
    expect(messages.length).toBeGreaterThan(0);
    expect(messages[0].role).toBe('bot');
  });

  it('sendMessage 시 규칙 기반 답장을 반환한다', async () => {
    const client = new MockRobotClient();
    await client.connect('192.168.0.42');
    const replies: ChatMessage[] = [];
    client.onMessage(m => replies.push(m));

    client.sendMessage('오늘 날씨 어때?');
    await new Promise(r => setTimeout(r, 900));

    const last = replies[replies.length - 1];
    expect(last.role).toBe('bot');
    expect(last.text).toContain('날씨');
  });

  it('discover 는 저장된 IP를 우선 반환한다', async () => {
    const client = new MockRobotClient();
    const result = await client.discover({
      deviceId: 'x',
      name: 'SODABOT-001',
      ip: '192.168.1.77',
      port: 8080,
      lastSeenAt: Date.now(),
    });
    expect(result).toEqual({ip: '192.168.1.77', port: 8080});
  });
});
