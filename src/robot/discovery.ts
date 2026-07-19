import {ROBOT_DEFAULT_PORT} from '@/constants/ble';
import type {DiscoveryResult} from './RobotClient';

/**
 * 로봇 헬스체크 엔드포인트.
 * ESP32 펌웨어가 `GET /soda/ping` 에 200 + JSON `{ "id": "SODABOT-001" }` 로
 * 응답한다고 가정한다.
 */
const PING_PATH = '/soda/ping';

/** 개별 IP가 소다봇인지 확인 (짧은 타임아웃) */
export async function probe(
  ip: string,
  port: number = ROBOT_DEFAULT_PORT,
  timeoutMs = 800,
): Promise<boolean> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`http://${ip}:${port}${PING_PATH}`, {
      method: 'GET',
      signal: controller.signal,
    });
    if (!res.ok) {
      return false;
    }
    const body = await res.json().catch(() => null);
    // 소다봇 식별자 존재 여부로 확인 (오탐 방지)
    return typeof body?.id === 'string' && body.id.startsWith('SODABOT');
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * 저장된 IP에서 서브넷 접두사를 추출한다.
 * "192.168.0.42" -> "192.168.0"
 */
function subnetPrefixOf(ip: string): string | null {
  const parts = ip.split('.');
  if (parts.length !== 4) {
    return null;
  }
  return `${parts[0]}.${parts[1]}.${parts[2]}`;
}

/**
 * 같은 서브넷 전체(.1 ~ .254)를 병렬 배치로 스캔한다.
 * 모바일에서 한 번에 254개 fetch를 던지면 소켓이 고갈되므로 batch 단위로 처리.
 */
export async function scanSubnet(
  prefix: string,
  port: number = ROBOT_DEFAULT_PORT,
  batchSize = 24,
): Promise<DiscoveryResult | null> {
  const hosts: number[] = [];
  for (let i = 1; i <= 254; i++) {
    hosts.push(i);
  }

  for (let i = 0; i < hosts.length; i += batchSize) {
    const batch = hosts.slice(i, i + batchSize);
    const results = await Promise.all(
      batch.map(async host => {
        const ip = `${prefix}.${host}`;
        const ok = await probe(ip, port);
        return ok ? ip : null;
      }),
    );
    const found = results.find((ip): ip is string => ip !== null);
    if (found) {
      return {ip: found, port};
    }
  }
  return null;
}

/**
 * 탐색 진입점.
 * 1) hintIp(저장된 IP) 우선 probe
 * 2) 실패하면 그 서브넷을 스캔
 *
 * NOTE: 기기의 현재 서브넷을 직접 알아내려면 react-native-network-info 같은
 *       네이티브 모듈이 필요하다. 여기서는 저장된 IP의 서브넷을 재사용한다.
 *       (WiFi가 바뀌면 사용자가 설정 화면에서 WiFi 재설정으로 해결)
 */
export async function discoverOnSubnet(
  hintIp: string | null,
  port: number = ROBOT_DEFAULT_PORT,
): Promise<DiscoveryResult | null> {
  if (hintIp) {
    if (await probe(hintIp, port)) {
      return {ip: hintIp, port};
    }
    const prefix = subnetPrefixOf(hintIp);
    if (prefix) {
      return scanSubnet(prefix, port);
    }
  }
  return null;
}
