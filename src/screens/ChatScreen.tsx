import React, {useCallback, useEffect, useLayoutEffect, useRef, useState} from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import type {RootStackParamList} from '@/navigation/types';
import type {ChatMessage} from '@/types';
import {colors, radius, spacing} from '@/theme/colors';
import {getRobotClient} from '@/robot';
import {useRobotStore} from '@/store/useRobotStore';
import ChatBubble from '@/components/ChatBubble';
import ConnectionPill from '@/components/ConnectionPill';

type Props = NativeStackScreenProps<RootStackParamList, 'Chat'>;

export default function ChatScreen({navigation}: Props) {
  const messages = useRobotStore(s => s.messages);
  const connection = useRobotStore(s => s.connection);
  const savedRobot = useRobotStore(s => s.savedRobot);
  const bindClientEvents = useRobotStore(s => s.bindClientEvents);
  const addMessage = useRobotStore(s => s.addMessage);

  const [draft, setDraft] = useState('');
  const listRef = useRef<FlatList<ChatMessage>>(null);

  // 헤더 우측 설정 버튼 + 연결 상태 표시
  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <Pressable
          hitSlop={12}
          onPress={() => navigation.navigate('Settings')}>
          <Text style={styles.gear}>⚙️</Text>
        </Pressable>
      ),
    });
  }, [navigation]);

  // 이벤트 바인딩 + 연결 시도
  useEffect(() => {
    const unbind = bindClientEvents();
    connectToRobot();
    return () => {
      unbind();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const connectToRobot = useCallback(async () => {
    const client = getRobotClient();
    try {
      // 저장된 IP 우선 → 실패 시 서브넷 스캔
      const found = await client.discover(savedRobot);
      if (!found) {
        addMessage({
          id: `sys-${Date.now()}`,
          role: 'system',
          text: '소다봇을 찾지 못했어요. 같은 WiFi인지 확인하거나 설정에서 다시 검색해 주세요.',
          createdAt: Date.now(),
        });
        return;
      }
      await client.connect(found.ip, found.port);
    } catch {
      addMessage({
        id: `sys-${Date.now()}`,
        role: 'system',
        text: '연결에 실패했어요. 설정에서 소다봇을 다시 검색해 주세요.',
        createdAt: Date.now(),
      });
    }
  }, [savedRobot, addMessage]);

  const onSend = useCallback(() => {
    const text = draft.trim();
    if (!text) {
      return;
    }
    const client = getRobotClient();
    // 낙관적 UI: 내 메시지 즉시 표시
    addMessage({
      id: `me-${Date.now()}`,
      role: 'user',
      text,
      createdAt: Date.now(),
    });
    setDraft('');
    try {
      client.sendMessage(text);
    } catch {
      addMessage({
        id: `sys-${Date.now()}`,
        role: 'system',
        text: '아직 연결되지 않았어요. 잠시 후 다시 시도해 주세요.',
        createdAt: Date.now(),
      });
    }
  }, [draft, addMessage]);

  useEffect(() => {
    if (messages.length > 0) {
      listRef.current?.scrollToEnd({animated: true});
    }
  }, [messages.length]);

  const canSend = draft.trim().length > 0 && connection === 'connected';

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <View style={styles.statusBar}>
        <ConnectionPill state={connection} />
      </View>

      <KeyboardAvoidingView
        style={{flex: 1}}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}>
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={item => item.id}
          renderItem={({item}) => <ChatBubble message={item} />}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyEmoji}>💬</Text>
              <Text style={styles.emptyText}>
                소다에게 먼저 말을 걸어보세요!
              </Text>
            </View>
          }
        />

        <View style={styles.inputBar}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="메시지를 입력하세요…"
            placeholderTextColor={colors.textMuted}
            style={styles.input}
            multiline
            onSubmitEditing={onSend}
          />
          <Pressable
            onPress={onSend}
            disabled={!canSend}
            style={[styles.sendBtn, !canSend && styles.sendBtnDisabled]}>
            <Text style={styles.sendIcon}>↑</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1, backgroundColor: colors.bg},
  statusBar: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  gear: {fontSize: 20},
  listContent: {paddingVertical: spacing.lg, flexGrow: 1},
  empty: {flex: 1, alignItems: 'center', justifyContent: 'center'},
  emptyEmoji: {fontSize: 40, marginBottom: spacing.md},
  emptyText: {color: colors.textMuted, fontSize: 15},
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.bg,
  },
  input: {
    flex: 1,
    maxHeight: 120,
    minHeight: 44,
    borderRadius: radius.lg,
    backgroundColor: colors.bgSoft,
    paddingHorizontal: spacing.lg,
    paddingTop: Platform.OS === 'ios' ? 12 : 8,
    paddingBottom: Platform.OS === 'ios' ? 12 : 8,
    fontSize: 15,
    color: colors.text,
    marginRight: spacing.sm,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: {backgroundColor: colors.textMuted},
  sendIcon: {color: colors.white, fontSize: 20, fontWeight: '800'},
});
