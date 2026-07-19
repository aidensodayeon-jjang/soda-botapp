import {PermissionsAndroid, Platform} from 'react-native';

/**
 * BLE 스캔/연결에 필요한 안드로이드 런타임 권한 요청.
 *
 * - Android 12(API 31)+ : BLUETOOTH_SCAN / BLUETOOTH_CONNECT
 * - Android 11 이하      : 스캔에 위치 권한(ACCESS_FINE_LOCATION) 필요
 * - iOS                  : Info.plist(NSBluetoothAlwaysUsageDescription)로 처리,
 *                          런타임 요청은 시스템이 자동 팝업 → 항상 true 반환
 */
export async function requestBlePermissions(): Promise<boolean> {
  if (Platform.OS !== 'android') {
    return true;
  }

  const apiLevel = typeof Platform.Version === 'number' ? Platform.Version : 0;

  try {
    if (apiLevel >= 31) {
      const result = await PermissionsAndroid.requestMultiple([
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
      ]);
      return (
        result[PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN] ===
          PermissionsAndroid.RESULTS.GRANTED &&
        result[PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT] ===
          PermissionsAndroid.RESULTS.GRANTED
      );
    }

    // Android 11 이하: 위치 권한으로 스캔 허용
    const granted = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      {
        title: '블루투스 검색을 위한 위치 권한',
        message: '주변의 소다봇을 찾으려면 위치 권한이 필요해요.',
        buttonPositive: '허용',
        buttonNegative: '거부',
      },
    );
    return granted === PermissionsAndroid.RESULTS.GRANTED;
  } catch {
    return false;
  }
}
