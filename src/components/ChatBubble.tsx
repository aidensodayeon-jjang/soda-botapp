import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {colors, radius, spacing} from '@/theme/colors';
import type {ChatMessage} from '@/types';

function timeLabel(ts: number): string {
  const d = new Date(ts);
  const h = d.getHours();
  const m = d.getMinutes().toString().padStart(2, '0');
  const isAM = h < 12;
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${isAM ? '오전' : '오후'} ${h12}:${m}`;
}

export default function ChatBubble({message}: {message: ChatMessage}) {
  if (message.role === 'system') {
    return (
      <View style={styles.systemWrap}>
        <Text style={styles.systemText}>{message.text}</Text>
      </View>
    );
  }

  const isUser = message.role === 'user';
  return (
    <View style={[styles.row, isUser ? styles.rowUser : styles.rowBot]}>
      {!isUser && <View style={styles.avatar} />}
      <View style={styles.bubbleGroup}>
        <View
          style={[
            styles.bubble,
            isUser ? styles.bubbleUser : styles.bubbleBot,
          ]}>
          <Text style={[styles.text, isUser && styles.textUser]}>
            {message.text}
          </Text>
        </View>
        <Text style={[styles.time, isUser ? styles.timeRight : styles.timeLeft]}>
          {timeLabel(message.createdAt)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    marginVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    maxWidth: '100%',
  },
  rowUser: {justifyContent: 'flex-end'},
  rowBot: {justifyContent: 'flex-start'},
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.purple,
    marginRight: spacing.sm,
  },
  bubbleGroup: {maxWidth: '78%'},
  bubble: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.lg,
  },
  bubbleBot: {
    backgroundColor: colors.bubbleBot,
    borderTopLeftRadius: radius.sm,
  },
  bubbleUser: {
    backgroundColor: colors.bubbleUser,
    borderTopRightRadius: radius.sm,
  },
  text: {fontSize: 15, color: colors.text, lineHeight: 21},
  textUser: {color: colors.white},
  time: {fontSize: 11, color: colors.textMuted, marginTop: 4},
  timeLeft: {textAlign: 'left', marginLeft: spacing.xs},
  timeRight: {textAlign: 'right', marginRight: spacing.xs},
  systemWrap: {alignItems: 'center', marginVertical: spacing.md},
  systemText: {
    fontSize: 12,
    color: colors.textMuted,
    backgroundColor: colors.bgSoft,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    overflow: 'hidden',
  },
});
