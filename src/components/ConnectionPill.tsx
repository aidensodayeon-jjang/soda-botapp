import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {colors, radius, spacing} from '@/theme/colors';
import type {ConnectionState} from '@/types';

/** 연결 상태를 한글 라벨 + 색 점으로 표시 (홈 화면 상단 인디케이터) */
const LABELS: Record<ConnectionState, {text: string; color: string}> = {
  idle: {text: '대기 중', color: colors.textMuted},
  connecting: {text: '연결 중…', color: colors.warning},
  connected: {text: '연결됨', color: colors.success},
  reconnecting: {text: '다시 연결 중…', color: colors.warning},
  disconnected: {text: '연결 끊김', color: colors.danger},
  error: {text: '오류', color: colors.danger},
};

export default function ConnectionPill({state}: {state: ConnectionState}) {
  const {text, color} = LABELS[state];
  return (
    <View style={styles.pill}>
      <View style={[styles.dot, {backgroundColor: color}]} />
      <Text style={styles.text}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: colors.bgSoft,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
  },
  dot: {width: 8, height: 8, borderRadius: 4, marginRight: spacing.sm},
  text: {fontSize: 13, color: colors.textSub, fontWeight: '600'},
});
