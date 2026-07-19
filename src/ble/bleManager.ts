import {
  BleManager,
  Device,
  State as BleState,
  Subscription,
} from 'react-native-ble-plx';
import {BLE, SODA_DEVICE_NAME_PREFIX} from '@/constants/ble';
import type {
  DiscoveredDevice,
  ProvisioningStatus,
  WifiCredentials,
} from '@/types';
import {decodeBase64, encodeBase64} from '@/utils/base64';
import {requestBlePermissions} from './permissions';

/**
 * react-native-ble-plx 를 감싼 소다봇 전용 BLE 헬퍼.
 * 화면에서는 이 클래스의 고수준 메서드만 호출한다.
 */
class SodaBleManager {
  private manager = new BleManager();
  private connectedDevice: Device | null = null;
  private statusSubscription: Subscription | null = null;

  /** 권한 + 블루투스 ON 상태 확인. 문제 있으면 사람이 읽을 메시지 throw */
  async ensureReady(): Promise<void> {
    const granted = await requestBlePermissions();
    if (!granted) {
      throw new Error('블루투스 권한이 필요해요. 설정에서 권한을 허용해 주세요.');
    }
    const state = await this.manager.state();
    if (state !== BleState.PoweredOn) {
      throw new Error('블루투스가 꺼져 있어요. 블루투스를 켜고 다시 시도해 주세요.');
    }
  }

  /** 블루투스 상태 변화 구독 (예: 사용자가 중간에 블루투스를 끔) */
  onStateChange(cb: (poweredOn: boolean) => void): Subscription {
    return this.manager.onStateChange(state => {
      cb(state === BleState.PoweredOn);
    }, true);
  }

  /**
   * 소다봇 스캔 시작. 이름 접두사로 필터링해 콜백으로 후보를 전달한다.
   * 중복 제거는 호출부(스토어)에서 id 기준으로 처리.
   */
  async startScan(
    onDevice: (device: DiscoveredDevice) => void,
    onError?: (message: string) => void,
  ): Promise<void> {
    await this.ensureReady();
    this.manager.startDeviceScan(
      null, // 서비스 UUID 필터는 iOS 백그라운드 이슈가 있어 이름으로 필터
      {allowDuplicates: false},
      (error, device) => {
        if (error) {
          onError?.(error.message);
          return;
        }
        if (!device) {
          return;
        }
        const name = device.name ?? device.localName ?? '';
        if (name.toUpperCase().startsWith(SODA_DEVICE_NAME_PREFIX)) {
          onDevice({id: device.id, name, rssi: device.rssi});
        }
      },
    );
  }

  stopScan(): void {
    this.manager.stopDeviceScan();
  }

  /** 디바이스 연결 + 서비스/특성 탐색 */
  async connect(deviceId: string): Promise<void> {
    this.stopScan();
    const device = await this.manager.connectToDevice(deviceId, {timeout: 10000});
    await device.discoverAllServicesAndCharacteristics();
    this.connectedDevice = device;
  }

  /**
   * WiFi 자격증명을 로봇에 전송(write)한다.
   * 상태/IP 회신은 subscribeProvisionStatus 로 별도 구독.
   */
  async sendWifiCredentials(creds: WifiCredentials): Promise<void> {
    const device = this.requireDevice();
    const payload = JSON.stringify({
      ssid: creds.ssid,
      password: creds.password,
    });
    await device.writeCharacteristicWithResponseForService(
      BLE.SERVICE_UUID,
      BLE.CHAR_WIFI_CREDENTIALS,
      encodeBase64(payload),
    );
  }

  /**
   * 프로비저닝 상태(notify)를 구독한다.
   * 로봇이 connecting -> success{ip} / failed 순으로 보낸다.
   * 반환 함수로 구독 해제.
   */
  subscribeProvisionStatus(
    onStatus: (status: ProvisioningStatus) => void,
    onError?: (message: string) => void,
  ): () => void {
    const device = this.requireDevice();
    this.statusSubscription?.remove();
    this.statusSubscription = device.monitorCharacteristicForService(
      BLE.SERVICE_UUID,
      BLE.CHAR_PROVISION_STATUS,
      (error, characteristic) => {
        if (error) {
          onError?.(error.message);
          return;
        }
        const value = characteristic?.value;
        if (!value) {
          return;
        }
        try {
          const json = decodeBase64(value);
          const status = JSON.parse(json) as ProvisioningStatus;
          onStatus(status);
        } catch {
          onError?.('로봇 응답을 해석하지 못했어요.');
        }
      },
    );
    return () => {
      this.statusSubscription?.remove();
      this.statusSubscription = null;
    };
  }

  /** BLE 연결 해제 (WiFi 프로비저닝이 끝나면 호출) */
  async disconnect(): Promise<void> {
    this.statusSubscription?.remove();
    this.statusSubscription = null;
    if (this.connectedDevice) {
      const id = this.connectedDevice.id;
      this.connectedDevice = null;
      await this.manager.cancelDeviceConnection(id).catch(() => undefined);
    }
  }

  /** 앱 종료/화면 언마운트 시 정리 */
  destroy(): void {
    this.stopScan();
    this.statusSubscription?.remove();
    this.manager.destroy();
  }

  private requireDevice(): Device {
    if (!this.connectedDevice) {
      throw new Error('연결된 소다봇이 없어요. 다시 페어링해 주세요.');
    }
    return this.connectedDevice;
  }
}

/** 앱 전역 단일 인스턴스 */
export const sodaBle = new SodaBleManager();
