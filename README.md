# SODA Companion (소다 컴패니언)

ESP32 기반 AI 컴패니언 로봇 **소다봇**과 로컬 WiFi 환경에서 통신하는 React Native 앱 (MVP).

> 클라우드 서버 없이, 앱이 로봇과 **직접** 통신하는 구조. 통신 계층은
> `RobotClient` 인터페이스로 추상화되어 있어 나중에 클라우드 구현으로 교체 가능.

## 전체 플로우

1. **BLE 스캔 → 페어링** — 근처 소다봇 검색 후 선택
2. **WiFi 설정** — 집 WiFi SSID/비밀번호를 BLE로 로봇에 전달
3. **IP 회신** — 로봇이 WiFi 접속 성공 후 로컬 IP를 BLE(notify)로 회신
4. **로컬 통신** — 받은 IP를 저장하고 이후 REST + WebSocket으로 통신
5. **Fallback** — 저장된 IP 접속 실패 시 같은 서브넷을 스캔해 재탐색

## 기술 스택

| 영역 | 사용 |
|------|------|
| 프레임워크 | React Native 0.74 (bare workflow) + TypeScript |
| BLE | `react-native-ble-plx` |
| 로컬 저장 | `@react-native-async-storage/async-storage` |
| 네비게이션 | React Navigation (native stack) |
| 상태관리 | `zustand` |

## 프로젝트 구조

```
src/
├── constants/ble.ts          # BLE UUID / 포트 상수 (펌웨어와 합의)
├── types/index.ts            # 공유 타입
├── theme/colors.ts           # 디자인 팔레트 (첨부 UI)
├── utils/base64.ts           # BLE payload 인코딩용
├── ble/
│   ├── permissions.ts        # 안드로이드 런타임 권한
│   └── bleManager.ts         # ble-plx 래퍼 (스캔/연결/write/notify)
├── robot/                    # ⭐ 통신 추상화 계층
│   ├── RobotClient.ts        # 인터페이스 (여기만 화면이 의존)
│   ├── WebSocketRobotClient.ts  # 로컬 WiFi 직결 구현 + 자동 재연결
│   ├── MockRobotClient.ts    # ESP32 없이 테스트용 더미
│   ├── discovery.ts          # 저장 IP 우선 → 서브넷 스캔
│   └── index.ts              # 팩토리 (구현체 교체 지점)
├── store/
│   ├── storage.ts            # AsyncStorage read/write
│   └── useRobotStore.ts      # zustand 스토어
├── navigation/               # RootNavigator + 타입
├── components/               # PrimaryButton / ConnectionPill / ChatBubble
└── screens/
    ├── ScanScreen.tsx        # 1. 온보딩/스캔
    ├── WifiSetupScreen.tsx   # 2. WiFi 설정
    ├── PairingCompleteScreen.tsx  # 3. 페어링 완료
    ├── ChatScreen.tsx        # 4. 홈/대화
    └── SettingsScreen.tsx    # 5. 설정
```

## Mock 모드로 바로 실행

실제 ESP32 없이 개발하려면 `src/robot/index.ts`의 플래그를 켜둔 상태로 실행:

```ts
export const USE_MOCK_ROBOT = true; // false 로 바꾸면 실제 로봇(WebSocket)과 통신
```

Mock 모드에서는 BLE 페어링을 건너뛰고 대화 화면에서 더미 응답을 받을 수 있다.
(BLE 화면 자체를 테스트하려면 실기기 + 실제 로봇 또는 BLE 시뮬레이터 필요)

## 개발 환경 세팅

```bash
# 1) bare workflow 프로젝트 스캐폴드가 필요하면 (native 폴더 생성)
npx @react-native-community/cli init SodaCompanion --version 0.74.5
#   → 생성된 ios/ android/ 폴더를 이 저장소로 복사하거나,
#     이 소스(src, App.tsx 등)를 스캐폴드 위에 덮어쓴다.

# 2) 의존성 설치
npm install

# 3) iOS pods
npm run pods   # = cd ios && pod install

# 4) 실행
npm run ios      # 또는
npm run android
```

> 이 저장소에는 JS/TS 소스와 설정만 포함되어 있다. `ios/`, `android/` 네이티브
> 프로젝트는 위 `init`으로 한 번 생성한 뒤 아래 네이티브 설정을 적용해야 한다.

## 네이티브 설정 (필수)

### iOS — `ios/SodaCompanion/Info.plist`

```xml
<key>NSBluetoothAlwaysUsageDescription</key>
<string>소다봇과 연결하기 위해 블루투스를 사용합니다.</string>
<key>NSBluetoothPeripheralUsageDescription</key>
<string>소다봇과 연결하기 위해 블루투스를 사용합니다.</string>
<key>NSLocalNetworkUsageDescription</key>
<string>같은 WiFi의 소다봇을 찾기 위해 로컬 네트워크를 사용합니다.</string>
```

> iOS 14+ 로컬 네트워크(서브넷 스캔/로컬 IP fetch)에는 `NSLocalNetworkUsageDescription`가
> 필요하다. `ws://`/`http://` 평문 통신은 로컬 IP 대상이라 ATT 예외로 동작하지만,
> 필요 시 `NSAppTransportSecurity`에 `NSAllowsLocalNetworking`를 추가한다.

### Android — `android/app/src/main/AndroidManifest.xml`

```xml
<!-- Android 12+ -->
<uses-permission android:name="android.permission.BLUETOOTH_SCAN"
    android:usesPermissionFlags="neverForLocation" />
<uses-permission android:name="android.permission.BLUETOOTH_CONNECT" />
<!-- Android 11 이하 스캔 -->
<uses-permission android:name="android.permission.BLUETOOTH" android:maxSdkVersion="30" />
<uses-permission android:name="android.permission.BLUETOOTH_ADMIN" android:maxSdkVersion="30" />
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION"
    android:maxSdkVersion="30" />
```

`android/build.gradle`의 `minSdkVersion`은 21 이상(ble-plx 요구).

## BLE Characteristic 스펙 (펌웨어와 합의)

`src/constants/ble.ts`에 상수로 분리. **임시 UUID이므로 실제 펌웨어와 맞춰야 함.**

| 항목 | UUID | 방향 | Payload |
|------|------|------|---------|
| Service | `6b8a0001-…` | — | — |
| WiFi 자격증명 (Write) | `6b8a0002-…` | 앱→로봇 | `{"ssid","password"}` |
| 프로비저닝 상태 (Notify) | `6b8a0003-…` | 로봇→앱 | `{"state":"connecting\|success\|failed","ip"?}` |

## REST / WebSocket 스펙 (펌웨어와 합의)

- `GET  /soda/ping` → `200 {"id":"SODABOT-001"}` (탐색용 헬스체크)
- `WS   /soda/ws` → 프레임 `{"type":"message","text":"..."}` 양방향

## RobotClient 인터페이스

```ts
interface RobotClient {
  connect(ip: string, port?: number): Promise<void>;
  disconnect(): void;
  sendMessage(text: string): void;
  onMessage(cb: (m: ChatMessage) => void): Unsubscribe;
  onStateChange(cb: (s: ConnectionState) => void): Unsubscribe;
  getState(): ConnectionState;
  discover(saved?: SavedRobot | null): Promise<DiscoveryResult | null>;
}
```

화면/스토어는 이 인터페이스에만 의존한다. 클라우드로 전환 시
`CloudRobotClient`를 구현해 `src/robot/index.ts`의 팩토리만 교체하면 된다.
