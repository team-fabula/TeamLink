import { Redirect, useRouter } from 'expo-router';
import { useState, useEffect, useRef } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  type ScrollViewInstance,
  View,
} from 'react-native';

import { logout } from '@/api/auth';
import {
  type HistoryCursor,
  createPrivateConversation,
  deleteMessage,
  editMessage,
  getConversations,
  getConversationParticipants,
  getMessageHistory,
  sendMessage,
} from '@/api/conversations';
import { createChatConnection } from '@/api/realtime';
import { getCurrentUser, searchUsers } from '@/api/users';
import type { Conversation, Message, MessagePage, Participant, PublicUser } from '@/api/types';
import { Button } from '@/components/Button';
import { FormError } from '@/components/FormError';
import { TextField } from '@/components/TextField';
import { useSession } from '@/features/auth/useSession';
import { CreateGroupDialog } from '@/features/groups/CreateGroupDialog';
import { GroupSettingsDialog } from '@/features/groups/GroupSettingsDialog';
import { colors, fontSize, radius, spacing } from '@/theme';

type RealtimeEvent = {
  type: string;
  conversationId: string | null;
  payload?: { message?: Message; messageId?: string; content?: string };
};

function appendMessage(messages: Message[], message: Message) {
  if (messages.some((item) => item.id === message.id)) return messages;
  return [...messages, message];
}

function mergeMessageHistory(history: Message[], current: Message[]) {
  const historyIds = new Set(history.map((message) => message.id));
  return [...history, ...current.filter((message) => !historyIds.has(message.id))];
}

// Sender names shown above other people's messages, looked up by user id.
function namesById(participants: Participant[]) {
  return Object.fromEntries(
    participants.map((participant) => [
      participant.userId,
      `${participant.firstName} ${participant.lastName}`,
    ]),
  );
}

// The backend only sends a cursor when there are older messages left to load.
function cursorOf(page: MessagePage): HistoryCursor | null {
  return page.nextBeforeCreatedAt && page.nextBeforeId
    ? { before: page.nextBeforeCreatedAt, beforeId: page.nextBeforeId }
    : null;
}

export default function Home() {
  const router = useRouter();
  const session = useSession();
  const { width } = useWindowDimensions();
  const [showThread, setShowThread] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [createGroupOpen, setCreateGroupOpen] = useState(false);
  const [groupSettingsOpen, setGroupSettingsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [users, setUsers] = useState<PublicUser[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [deleteConfirmMessageId, setDeleteConfirmMessageId] = useState<string | null>(null);
  const [deletingMessageId, setDeletingMessageId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [participantNames, setParticipantNames] = useState<Record<string, string>>({});
  const [messageListReady, setMessageListReady] = useState(false);
  const [olderCursor, setOlderCursor] = useState<HistoryCursor | null>(null);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [olderError, setOlderError] = useState<string | null>(null);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [messageError, setMessageError] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [currentUserReady, setCurrentUserReady] = useState(false);
  const [loadingConversations, setLoadingConversations] = useState(true);
  const [conversationError, setConversationError] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);
  const [creatingUserId, setCreatingUserId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const messageScrollRef = useRef<ScrollViewInstance | null>(null);
  const activeConversationIdRef = useRef<string | null>(null);
  const activeIdRef = useRef<string | null>(null); // lets a slow request see the chat changed
  const scrollOffsetRef = useRef(0);
  const contentHeightRef = useRef(0);
  const keepPositionRef = useRef(false); // true while older messages are added above the view
  const isCompact = width < 760;
  const creating = creatingUserId !== null;
  const activeConversationId = selectedConversation?.id ?? null;

  useEffect(() => {
    activeConversationIdRef.current = activeConversationId;
  }, [activeConversationId]);

  useEffect(() => {
    if (session !== 'signedIn') return;

    const connection = createChatConnection();
    let active = true;

    const handleEvent = (event: RealtimeEvent) => {
      const conversationId = event.conversationId;
      if (!conversationId) return;

      if (event.type === 'MessageEdited') {
        const { messageId, content } = event.payload ?? {};
        if (!messageId || typeof content !== 'string') return;

        if (activeConversationIdRef.current === conversationId) {
          setMessages((current) =>
            current.map((message) =>
              message.id === messageId ? { ...message, content } : message,
            ),
          );
        }
        return;
      }

      if (event.type === 'MessageDeleted') {
        const { messageId } = event.payload ?? {};
        if (!messageId) return;

        if (activeConversationIdRef.current === conversationId) {
          setMessages((current) =>
            current.map((message) =>
              message.id === messageId ? { ...message, content: null, isDeleted: true } : message,
            ),
          );
        }

        getConversations()
          .then((latest) => {
            if (!active) return;
            setConversations(latest);
            setSelectedConversation(
              (current) =>
                latest.find((conversation) => conversation.id === current?.id) ?? current,
            );
          })
          .catch((cause: unknown) => {
            if (active)
              console.error('Could not refresh conversations after message deletion.', cause);
          });
        return;
      }

      const message = event.payload?.message;
      if (event.type !== 'MessageSent' || !message) return;

      if (activeConversationIdRef.current === conversationId) {
        setMessages((current) => appendMessage(current, message));
      }

      setSelectedConversation((current) =>
        current?.id === conversationId
          ? { ...current, lastMessage: { content: message.content } }
          : current,
      );
      setConversations((current) => {
        const conversation = current.find((item) => item.id === conversationId);
        if (!conversation) return current;

        const updated = { ...conversation, lastMessage: { content: message.content } };
        return [updated, ...current.filter((item) => item.id !== conversationId)];
      });
    };

    connection.on('ReceiveEvent', handleEvent);
    connection.onreconnected(() => {
      if (!active) return;
      const conversationId = activeConversationIdRef.current;

      if (conversationId) {
        getMessageHistory(conversationId)
          .then((page) => {
            if (!active || activeConversationIdRef.current !== conversationId) return;
            setMessages((current) => mergeMessageHistory([...page.items].reverse(), current));
            setMessageError(null);
          })
          .catch((cause: unknown) => {
            if (active && activeConversationIdRef.current === conversationId) {
              console.error('Could not reload messages after reconnect.', cause);
            }
          });
      }

      getConversations()
        .then((latest) => {
          if (!active) return;
          setConversations(latest);
          const selected = latest.find((conversation) => conversation.id === conversationId);
          if (selected) setSelectedConversation(selected);
        })
        .catch((cause: unknown) => {
          if (active) console.error('Could not refresh conversations after reconnect.', cause);
        });
    });
    connection.start().catch((cause: unknown) => {
      if (active) console.error('Could not connect to chat updates.', cause);
    });

    return () => {
      active = false;
      connection.off('ReceiveEvent', handleEvent);
      void connection.stop();
    };
  }, [session]);

  useEffect(() => {
    if (session !== 'signedIn') return;

    getConversations()
      .then(setConversations)
      .catch((cause: unknown) => {
        setConversationError(
          cause instanceof Error ? cause.message : 'Could not load conversations.',
        );
      })
      .finally(() => setLoadingConversations(false));

    getCurrentUser()
      .then((user) => setCurrentUserId(user.id))
      .finally(() => setCurrentUserReady(true))
      .catch(() => {});
  }, [session]);

  useEffect(() => {
    activeIdRef.current = activeConversationId;
  }, [activeConversationId]);

  useEffect(() => {
    if (!activeConversationId || !currentUserReady) return;

    let cancelled = false;
    getMessageHistory(activeConversationId)
      .then((page) => {
        if (cancelled) return;
        setMessages((current) => mergeMessageHistory([...page.items].reverse(), current));
        setOlderCursor(cursorOf(page));
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          setMessageError(cause instanceof Error ? cause.message : 'Could not load messages.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingMessages(false);
      });
    getConversationParticipants(activeConversationId)
      .then((participants) => {
        if (!cancelled) {
          setParticipantNames(namesById(participants));
        }
      })
      .catch(() => {
        if (!cancelled) setParticipantNames({});
      });

    return () => {
      cancelled = true;
    };
  }, [activeConversationId, currentUserReady]);

  function openConversation(conversation: Conversation) {
    if (selectedConversation?.id !== conversation.id) {
      setMessages([]);
      setEditingMessageId(null);
      setEditDraft('');
      setEditError(null);
      setDeleteConfirmMessageId(null);
      setDeleteError(null);
      setParticipantNames({});
      setLoadingMessages(true);
      setMessageError(null);
      setMessageListReady(false);
      setOlderCursor(null);
      setLoadingOlder(false);
      setOlderError(null);
      keepPositionRef.current = false;
      scrollOffsetRef.current = 0;
      contentHeightRef.current = 0;
      setDraft('');
      setSendError(null);
    }
    setSelectedConversation(conversation);
  }

  function startEditingMessage(message: Message) {
    setDeleteConfirmMessageId(null);
    setEditingMessageId(message.id);
    setEditDraft(message.content ?? '');
    setEditError(null);
  }

  function cancelEditingMessage() {
    setEditingMessageId(null);
    setEditDraft('');
    setEditError(null);
  }

  async function confirmDeleteMessage(messageId: string) {
    const conversationId = activeConversationId;
    if (!conversationId || deletingMessageId) return;

    setDeletingMessageId(messageId);
    setDeleteError(null);
    try {
      await deleteMessage(conversationId, messageId);
      if (activeIdRef.current !== conversationId) return;

      setMessages((current) =>
        current.map((message) =>
          message.id === messageId ? { ...message, content: null, isDeleted: true } : message,
        ),
      );
      setDeleteConfirmMessageId(null);
    } catch (cause) {
      if (activeIdRef.current === conversationId) {
        setDeleteError(cause instanceof Error ? cause.message : 'Could not delete this message.');
      }
    } finally {
      setDeletingMessageId(null);
    }
  }

  async function saveMessageEdit(messageId: string) {
    const content = editDraft.trim();
    const conversationId = activeConversationId;
    if (!content || !conversationId || savingEdit) return;

    setSavingEdit(true);
    setEditError(null);
    try {
      const updatedMessage = await editMessage(conversationId, messageId, content);
      if (activeIdRef.current !== conversationId) return;

      setMessages((current) =>
        current.map((message) => (message.id === messageId ? updatedMessage : message)),
      );
      cancelEditingMessage();
    } catch (cause) {
      if (activeIdRef.current === conversationId) {
        setEditError(cause instanceof Error ? cause.message : 'Could not edit this message.');
      }
    } finally {
      setSavingEdit(false);
    }
  }

  async function signOut() {
    await logout().catch(() => {});
    router.replace('/login');
  }

  function openCreateDialog() {
    setQuery('');
    setUsers([]);
    setHasSearched(false);
    setError(null);
    setCreateOpen(true);
  }

  async function findUsers() {
    const trimmedQuery = query.trim();
    if (!trimmedQuery) {
      setError('Enter a name to search.');
      return;
    }

    setSearching(true);
    setError(null);
    try {
      setUsers(await searchUsers(trimmedQuery));
      setHasSearched(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not search users.');
    } finally {
      setSearching(false);
    }
  }

  async function startConversation(user: PublicUser) {
    setCreatingUserId(user.id);
    setError(null);
    try {
      const conversation = await createPrivateConversation(user.id);
      openConversation(conversation);
      setConversations((current) => [
        conversation,
        ...current.filter((item) => item.id !== conversation.id),
      ]);
      setConversationError(null);
      setCreateOpen(false);
      setShowThread(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not open the conversation.');
    } finally {
      setCreatingUserId(null);
    }
  }

  function groupCreated(conversation: Conversation) {
    openConversation(conversation);
    setConversations((current) => [
      conversation,
      ...current.filter((item) => item.id !== conversation.id),
    ]);
    setConversationError(null);
    setCreateGroupOpen(false);
    setShowThread(true);
  }

  function leftGroup(conversationId: string) {
    setGroupSettingsOpen(false);
    setConversations((current) => current.filter((item) => item.id !== conversationId));
    setSelectedConversation(null);
    setMessages([]);
    setParticipantNames({});
    setShowThread(false);
  }

  async function loadOlder() {
    if (!activeConversationId || !olderCursor || loadingOlder) return;

    const conversationId = activeConversationId;
    setLoadingOlder(true);
    setOlderError(null);
    try {
      const page = await getMessageHistory(conversationId, olderCursor);
      if (activeIdRef.current !== conversationId) return;

      const known = new Set(messages.map((message) => message.id));
      const older = [...page.items].reverse().filter((message) => !known.has(message.id));
      if (older.length > 0) {
        keepPositionRef.current = true; // keeps the view on the same messages after they appear
        setMessages((current) => [...older, ...current]);
      }
      setOlderCursor(cursorOf(page));
    } catch (cause) {
      if (activeIdRef.current === conversationId) {
        setOlderError(cause instanceof Error ? cause.message : 'Could not load older messages.');
      }
    } finally {
      setLoadingOlder(false);
    }
  }

  async function sendCurrentMessage() {
    const content = draft.trim();
    if (!activeConversationId || !selectedConversation || !content || sending) return;

    setSending(true);
    setSendError(null);
    try {
      const message = await sendMessage(activeConversationId, content);
      setMessages((current) => appendMessage(current, message));
      setMessageError(null);
      const updatedConversation = {
        ...selectedConversation,
        lastMessage: { content: message.content },
        unreadCount: 0,
      };
      setSelectedConversation(updatedConversation);
      setConversations((current) => [
        updatedConversation,
        ...current.filter((item) => item.id !== updatedConversation.id),
      ]);
      setDraft((current) => (current === draft ? '' : current));
    } catch (cause) {
      setSendError(cause instanceof Error ? cause.message : 'Could not send the message.');
    } finally {
      setSending(false);
    }
  }

  if (session === 'checking') return null;
  if (session === 'signedOut') return <Redirect href="/login" />;

  return (
    <View style={styles.page}>
      <View style={styles.workspace}>
        <View
          style={[
            styles.sidebar,
            isCompact && !showThread && styles.fullPane,
            isCompact && showThread && styles.hidden,
          ]}
        >
          <View style={styles.sidebarHeader}>
            <View>
              <Text style={styles.title}>Messages</Text>
              <Text style={styles.muted}>Your conversations</Text>
            </View>
            <View style={styles.headerButtons}>
              <Button title="Settings" onPress={() => router.push('/settings')} />
              <Button title="Sign out" onPress={signOut} />
            </View>
          </View>
          <View style={styles.newConversationButton}>
            <Button title="Start a conversation" onPress={openCreateDialog} disabled={sending} />
            <Button title="New group" onPress={() => setCreateGroupOpen(true)} disabled={sending} />
          </View>
          <ScrollView style={styles.conversationList}>
            {loadingConversations ? (
              <View style={styles.listStatus}>
                <ActivityIndicator color={colors.textMuted} />
                <Text style={styles.muted}>Loading conversations...</Text>
              </View>
            ) : conversationError ? (
              <Text style={styles.listError}>{conversationError}</Text>
            ) : conversations.length === 0 ? (
              <View style={styles.emptyList}>
                <Text style={styles.emptyTitle}>No conversations yet</Text>
                <Text style={styles.muted}>Your chats will show up here.</Text>
              </View>
            ) : (
              conversations.map((conversation) => (
                <Pressable
                  key={conversation.id}
                  accessibilityRole="button"
                  disabled={sending}
                  onPress={() => {
                    openConversation(conversation);
                    setShowThread(true);
                  }}
                  style={[
                    styles.conversation,
                    selectedConversation?.id === conversation.id && styles.selectedConversation,
                  ]}
                >
                  <View style={styles.conversationText}>
                    <Text numberOfLines={1} style={styles.conversationName}>
                      {conversation.name ?? 'Conversation'}
                    </Text>
                    <Text numberOfLines={1} style={styles.preview}>
                      {conversation.lastMessage?.content ?? 'No messages yet'}
                    </Text>
                  </View>
                  {conversation.unreadCount > 0 && (
                    <View style={styles.unreadBadge}>
                      <Text style={styles.unreadText}>{conversation.unreadCount}</Text>
                    </View>
                  )}
                </Pressable>
              ))
            )}
          </ScrollView>
        </View>

        <View
          style={[
            styles.thread,
            isCompact && !showThread && styles.hidden,
            isCompact && showThread && styles.fullPane,
          ]}
        >
          {isCompact && (
            <Pressable
              onPress={() => setShowThread(false)}
              accessibilityRole="button"
              disabled={sending}
              style={styles.back}
            >
              <Text style={styles.backText}>‹ Conversations</Text>
            </Pressable>
          )}
          <View style={styles.threadHeader}>
            <Text style={styles.threadTitle}>{selectedConversation?.name ?? 'Your messages'}</Text>
            {selectedConversation?.type === 'GROUP' && (
              <Pressable
                accessibilityRole="button"
                disabled={sending}
                onPress={() => setGroupSettingsOpen(true)}
                style={styles.headerAction}
              >
                <Text style={styles.backText}>Members</Text>
              </Pressable>
            )}
          </View>
          {!selectedConversation ? (
            <View style={styles.messageState}>
              <Text style={styles.muted}>Select a conversation to view its messages.</Text>
            </View>
          ) : loadingMessages ? (
            <View style={styles.messageState}>
              <ActivityIndicator color={colors.textMuted} />
              <Text style={styles.muted}>Loading messages...</Text>
            </View>
          ) : messageError ? (
            <View style={styles.messageState}>
              <Text style={styles.listError}>{messageError}</Text>
            </View>
          ) : messages.length === 0 ? (
            <View style={styles.messageState}>
              <Text style={styles.emptyTitle}>No messages yet</Text>
              <Text style={styles.muted}>Messages in this conversation will appear here.</Text>
            </View>
          ) : (
            <ScrollView
              ref={messageScrollRef}
              onScroll={(event) => {
                scrollOffsetRef.current = event.nativeEvent.contentOffset.y;
              }}
              scrollEventThrottle={100}
              onContentSizeChange={(_, height) => {
                if (keepPositionRef.current) {
                  // Older messages were added on top: move down by their height, so nothing jumps.
                  keepPositionRef.current = false;
                  messageScrollRef.current?.scrollTo({
                    y: scrollOffsetRef.current + height - contentHeightRef.current,
                    animated: false,
                  });
                } else {
                  messageScrollRef.current?.scrollToEnd({ animated: false });
                }
                contentHeightRef.current = height;
                requestAnimationFrame(() => setMessageListReady(true));
              }}
              style={[styles.messageScroll, !messageListReady && styles.messageScrollHidden]}
              contentContainerStyle={styles.messageList}
            >
              {olderCursor && (
                <View style={styles.loadOlder}>
                  <Button
                    title="Load older messages"
                    onPress={() => void loadOlder()}
                    loading={loadingOlder}
                  />
                  <FormError message={olderError ?? undefined} />
                </View>
              )}
              {messages.map((message) => {
                const namesLoaded = Object.keys(participantNames).length > 0;
                const isOwnMessage = currentUserId !== null && message.senderId === currentUserId;
                const senderName =
                  currentUserId !== null && !isOwnMessage && message.senderId
                    ? (participantNames[message.senderId] ?? (namesLoaded ? 'Former member' : null))
                    : null;
                return (
                  <View
                    key={message.id}
                    style={[
                      styles.messageBubble,
                      isOwnMessage ? styles.ownMessage : styles.otherMessage,
                    ]}
                  >
                    {senderName && <Text style={styles.senderName}>{senderName}</Text>}
                    {editingMessageId === message.id ? (
                      <>
                        <TextInput
                          accessibilityLabel="Edit message"
                          value={editDraft}
                          onChangeText={(value) => {
                            setEditDraft(value);
                            setEditError(null);
                          }}
                          multiline
                          maxLength={4000}
                          style={styles.editInput}
                        />
                        <FormError message={editError ?? undefined} />
                        <View style={styles.editControls}>
                          <Button
                            title="Save"
                            onPress={() => void saveMessageEdit(message.id)}
                            loading={savingEdit}
                            disabled={!editDraft.trim()}
                          />
                          <Button
                            title="Cancel"
                            onPress={cancelEditingMessage}
                            disabled={savingEdit}
                          />
                        </View>
                      </>
                    ) : (
                      <>
                        <Text
                          style={[styles.messageContent, isOwnMessage && styles.ownMessageText]}
                        >
                          {message.isDeleted ? 'This message was deleted.' : message.content}
                        </Text>
                        {isOwnMessage &&
                          !message.isDeleted &&
                          (deleteConfirmMessageId === message.id ? (
                            <View style={styles.deletePrompt}>
                              <Text style={styles.deletePromptText}>Delete this message?</Text>
                              <FormError message={deleteError ?? undefined} />
                              <View style={styles.messageActions}>
                                <Button
                                  title="Delete"
                                  onPress={() => void confirmDeleteMessage(message.id)}
                                  loading={deletingMessageId === message.id}
                                  disabled={deletingMessageId !== null}
                                />
                                <Button
                                  title="Cancel"
                                  onPress={() => {
                                    setDeleteConfirmMessageId(null);
                                    setDeleteError(null);
                                  }}
                                  disabled={deletingMessageId !== null}
                                />
                              </View>
                            </View>
                          ) : (
                            <View style={styles.messageActions}>
                              <Button
                                title="Edit"
                                onPress={() => startEditingMessage(message)}
                                disabled={
                                  savingEdit ||
                                  deletingMessageId !== null ||
                                  editingMessageId !== null
                                }
                              />
                              <Button
                                title="Delete"
                                onPress={() => {
                                  setDeleteConfirmMessageId(message.id);
                                  setDeleteError(null);
                                }}
                                disabled={
                                  savingEdit ||
                                  deletingMessageId !== null ||
                                  editingMessageId !== null
                                }
                              />
                            </View>
                          ))}
                      </>
                    )}
                    <Text style={[styles.messageTime, isOwnMessage && styles.ownMessageText]}>
                      {new Date(message.createdAt).toLocaleString(undefined, {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })}
                    </Text>
                  </View>
                );
              })}
            </ScrollView>
          )}
          {selectedConversation && (
            <View style={styles.composer}>
              <FormError message={sendError ?? undefined} />
              <View style={styles.composerRow}>
                <TextInput
                  accessibilityLabel="Message"
                  placeholder="Write a message..."
                  placeholderTextColor={colors.textMuted}
                  value={draft}
                  onChangeText={(value) => {
                    setDraft(value);
                    setSendError(null);
                  }}
                  onSubmitEditing={() => void sendCurrentMessage()}
                  returnKeyType="send"
                  maxLength={4000}
                  editable={!sending}
                  style={styles.composerInput}
                />
                <View style={styles.sendButton}>
                  <Button
                    title="Send"
                    onPress={sendCurrentMessage}
                    loading={sending}
                    disabled={!draft.trim()}
                  />
                </View>
              </View>
            </View>
          )}
        </View>
      </View>

      <Modal
        visible={createOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setCreateOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.dialog}>
            <Text style={styles.dialogTitle}>Start a conversation</Text>
            <Text style={styles.muted}>Search by name, then choose a person.</Text>
            <TextField
              label="Find someone"
              placeholder="Name"
              value={query}
              onChangeText={(value) => {
                setQuery(value);
                setUsers([]);
                setHasSearched(false);
                setError(null);
              }}
              onSubmitEditing={findUsers}
              returnKeyType="search"
              autoCapitalize="none"
              autoCorrect={false}
            />
            <Button title="Search" onPress={findUsers} loading={searching} />
            <FormError message={error ?? undefined} />
            {users.length > 0 ? (
              <ScrollView style={styles.results}>
                {users.map((user) => (
                  <Pressable
                    key={user.id}
                    disabled={creating}
                    accessibilityRole="button"
                    onPress={() => startConversation(user)}
                    style={styles.userResult}
                  >
                    <Text style={styles.userName}>
                      {user.firstName} {user.lastName}
                    </Text>
                    {creatingUserId === user.id ? (
                      <ActivityIndicator color={colors.textMuted} />
                    ) : null}
                  </Pressable>
                ))}
              </ScrollView>
            ) : hasSearched && !searching && query.trim() && !error ? (
              <Text style={styles.muted}>No people found. Try another name.</Text>
            ) : null}
            <Pressable
              onPress={() => setCreateOpen(false)}
              accessibilityRole="button"
              disabled={creating}
              style={styles.cancel}
            >
              <Text style={styles.backText}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {createGroupOpen && (
        <CreateGroupDialog
          currentUserId={currentUserId}
          onClose={() => setCreateGroupOpen(false)}
          onCreated={groupCreated}
        />
      )}

      {groupSettingsOpen && selectedConversation?.type === 'GROUP' && (
        <GroupSettingsDialog
          conversation={selectedConversation}
          currentUserId={currentUserId}
          onClose={() => setGroupSettingsOpen(false)}
          onLeft={leftGroup}
          // Merge, so people who just left or were removed keep their name on old messages.
          onParticipantsChanged={(participants) =>
            setParticipantNames((current) => ({ ...current, ...namesById(participants) }))
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, padding: spacing.md, backgroundColor: colors.background },
  workspace: {
    flex: 1,
    width: '100%',
    maxWidth: 1440,
    alignSelf: 'center',
    flexDirection: 'row',
    overflow: 'hidden',
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  sidebar: { width: 320, borderRightWidth: 1, borderRightColor: colors.border },
  sidebarHeader: {
    minHeight: 88,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: { color: colors.text, fontSize: fontSize.lg, fontWeight: '800' },
  muted: { color: colors.textMuted, fontSize: fontSize.md },
  headerButtons: { width: 100, gap: spacing.sm },
  newConversationButton: {
    padding: spacing.md,
    gap: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  conversationList: { flex: 1 },
  listStatus: { alignItems: 'center', padding: spacing.lg, gap: spacing.sm },
  listError: { color: colors.error, padding: spacing.lg, fontSize: fontSize.md },
  emptyList: { padding: spacing.lg, gap: spacing.md },
  emptyTitle: { color: colors.text, fontSize: fontSize.md, fontWeight: '700' },
  conversation: {
    minHeight: 76,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  selectedConversation: { backgroundColor: colors.hover },
  conversationText: { flex: 1, gap: spacing.xs },
  conversationName: { color: colors.text, fontSize: fontSize.md, fontWeight: '700' },
  preview: { color: colors.textMuted, fontSize: fontSize.sm },
  unreadBadge: {
    minWidth: 24,
    height: 24,
    paddingHorizontal: spacing.xs,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.lg,
    backgroundColor: colors.accent,
  },
  unreadText: { color: colors.onAccent, fontSize: fontSize.sm, fontWeight: '700' },
  thread: { flex: 1, padding: spacing.lg },
  threadHeader: {
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  threadTitle: {
    color: colors.text,
    fontSize: fontSize.lg,
    fontWeight: '800',
    textAlign: 'center',
  },
  messageState: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  messageScroll: { flex: 1 },
  messageScrollHidden: { opacity: 0 },
  messageList: { paddingVertical: spacing.lg, gap: spacing.md },
  messageBubble: {
    maxWidth: '80%',
    padding: spacing.md,
    gap: spacing.xs,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.input,
  },
  ownMessage: { alignSelf: 'flex-end', backgroundColor: colors.accent, borderColor: colors.accent },
  otherMessage: { alignSelf: 'flex-start' },
  ownMessageText: { color: colors.onAccent },
  messageContent: { color: colors.text, fontSize: fontSize.md },
  messageActions: { flexDirection: 'row', gap: spacing.sm },
  deletePrompt: { gap: spacing.xs },
  deletePromptText: { color: colors.text, fontSize: fontSize.sm },
  editInput: {
    minWidth: 220,
    minHeight: 48,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    backgroundColor: colors.input,
    color: colors.text,
    fontSize: fontSize.md,
  },
  editControls: { flexDirection: 'row', gap: spacing.sm },
  senderName: { color: colors.textMuted, fontSize: fontSize.sm, fontWeight: '700' },
  messageTime: { color: colors.textMuted, fontSize: fontSize.sm, textAlign: 'right' },
  composer: {
    paddingTop: spacing.md,
    gap: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  composerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  composerInput: {
    flex: 1,
    minHeight: 48,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    backgroundColor: colors.input,
    color: colors.text,
    fontSize: fontSize.md,
    outlineStyle: 'solid',
    outlineWidth: 0,
  },
  sendButton: { width: 96 },
  loadOlder: { alignSelf: 'center', width: 220, gap: spacing.sm },
  headerAction: { position: 'absolute', right: 0, padding: spacing.sm },
  back: { position: 'absolute', top: spacing.md, left: spacing.md, padding: spacing.sm },
  backText: { color: colors.text, fontSize: fontSize.md, fontWeight: '600' },
  hidden: { display: 'none' },
  fullPane: { flex: 1, width: '100%', borderRightWidth: 0 },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
  },
  dialog: {
    width: '100%',
    maxWidth: 520,
    maxHeight: '90%',
    padding: spacing.lg,
    gap: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  dialogTitle: { color: colors.text, fontSize: fontSize.lg, fontWeight: '800' },
  results: { maxHeight: 280 },
  userResult: {
    minHeight: 52,
    paddingHorizontal: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  userName: { color: colors.text, fontSize: fontSize.md, fontWeight: '600' },
  cancel: { alignSelf: 'flex-end', padding: spacing.sm },
});
