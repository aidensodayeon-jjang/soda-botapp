/**
 * SODABOT 디자인 컬러 팔레트 (첨부 UI 기준)
 */
export const colors = {
  // 컬러 팔레트
  blue: '#6CA8FF',
  purple: '#A78BFA',
  green: '#6EE7B7',
  red: '#FCA5A5',
  yellow: '#FCD34D',
  gray: '#F3F4F6',

  // 파생 / 시맨틱
  primary: '#8B7CF6', // 시작하기 버튼 톤 (블루-퍼플 중간)
  primaryDark: '#6C5CE7',
  bg: '#FFFFFF',
  bgSoft: '#F7F8FC',
  card: '#FFFFFF',

  text: '#2D2D3A',
  textSub: '#8A8AA0',
  textMuted: '#B4B4C6',

  border: '#ECECF4',
  bubbleBot: '#F1F1F7',
  bubbleUser: '#8B7CF6',

  success: '#34D399',
  danger: '#F87171',
  warning: '#FBBF24',

  white: '#FFFFFF',
  black: '#000000',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radius = {
  sm: 10,
  md: 16,
  lg: 20,
  xl: 28,
  pill: 999,
} as const;
