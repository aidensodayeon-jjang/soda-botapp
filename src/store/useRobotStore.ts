import {create} from 'zustand';
import type {
  ChatMessage,
  ConnectionState,
  DiscoveredDevice,
  SavedRobot,
} from '@/types';
import {getRobotClient} from '@/robot';
import {clearRobot, loadRobot, saveRobot} from './storage';

interface RobotStore {
  // --- 페어링 대상 ---
  savedRobot: SavedRobot | null;
  hydrated: boolean; // AsyncStorage 로드 완료 여부

  // --- BLE 스캔 결과 ---
  scannedDevices: DiscoveredDevice[];
  isScanning: boolean;

  // --- 실시간 연결 ---
  connection: ConnectionState;
  messages: ChatMessage[];

  // --- actions ---
  hydrate: () => Promise<void>;
  setScanning: (v: boolean) => void;
  upsertScannedDevice: (d: DiscoveredDevice) => void;
  clearScannedDevices: () => void;

  persistRobot: (robot: SavedRobot) => Promise<void>;
  resetRobot: () => Promise<void>;

  setConnection: (s: ConnectionState) => void;
  addMessage: (m: ChatMessage) => void;
  clearMessages: () => void;

  /** RobotClient 이벤트를 스토어에 연결 (Chat 화면 mount 시 1회) */
  bindClientEvents: () => () => void;
}

export const useRobotStore = create<RobotStore>((set, get) => ({
  savedRobot: null,
  hydrated: false,
  scannedDevices: [],
  isScanning: false,
  connection: 'idle',
  messages: [],

  hydrate: async () => {
    const robot = await loadRobot();
    set({savedRobot: robot, hydrated: true});
  },

  setScanning: v => set({isScanning: v}),

  upsertScannedDevice: d =>
    set(state => {
      const idx = state.scannedDevices.findIndex(x => x.id === d.id);
      if (idx === -1) {
        return {scannedDevices: [...state.scannedDevices, d]};
      }
      const next = state.scannedDevices.slice();
      next[idx] = d; // rssi 갱신
      return {scannedDevices: next};
    }),

  clearScannedDevices: () => set({scannedDevices: []}),

  persistRobot: async robot => {
    await saveRobot(robot);
    set({savedRobot: robot});
  },

  resetRobot: async () => {
    await clearRobot();
    getRobotClient().disconnect();
    set({
      savedRobot: null,
      messages: [],
      connection: 'idle',
      scannedDevices: [],
    });
  },

  setConnection: s => set({connection: s}),

  addMessage: m => set(state => ({messages: [...state.messages, m]})),

  clearMessages: () => set({messages: []}),

  bindClientEvents: () => {
    const client = getRobotClient();
    const offMsg = client.onMessage(m => get().addMessage(m));
    const offState = client.onStateChange(s => get().setConnection(s));
    return () => {
      offMsg();
      offState();
    };
  },
}));
