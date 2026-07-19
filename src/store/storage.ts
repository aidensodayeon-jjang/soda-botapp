import AsyncStorage from '@react-native-async-storage/async-storage';
import type {SavedRobot} from '@/types';

const KEY_ROBOT = '@soda/robot';

/** 페어링된 로봇 정보 저장 */
export async function saveRobot(robot: SavedRobot): Promise<void> {
  await AsyncStorage.setItem(KEY_ROBOT, JSON.stringify(robot));
}

/** 저장된 로봇 정보 로드 (없으면 null) */
export async function loadRobot(): Promise<SavedRobot | null> {
  const raw = await AsyncStorage.getItem(KEY_ROBOT);
  if (!raw) {
    return null;
  }
  try {
    return JSON.parse(raw) as SavedRobot;
  } catch {
    return null;
  }
}

/** 저장된 로봇 정보 초기화 (설정 > 초기화) */
export async function clearRobot(): Promise<void> {
  await AsyncStorage.removeItem(KEY_ROBOT);
}
