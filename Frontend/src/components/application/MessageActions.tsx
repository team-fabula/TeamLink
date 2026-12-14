import { Ellipsis, Pencil, Pin, Smile, Trash2 } from 'lucide-react-native';
import { useCallback, useLayoutEffect, useMemo, useRef } from 'react';
import {
    Animated,
    Modal,
    PanResponder,
    Platform,
    Pressable,
    useWindowDimensions,
    View,
} from 'react-native';
import { useCSSVariable } from 'uniwind';

import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';

export type MessagePopoverType = 'reaction' | 'actions';

// function ReactionPicker({
//     selectedEmoji,
//     onSelectReaction,
//     compact = false,
// }: {
//     selectedEmoji: string | null;
//     onSelectReaction: (emoji: string) => void;
//     compact?: boolean;
// }) {
//     return (
//         <View className={compact ? 'flex-row justify-evenly rounded-xl border border-border bg-muted/20 p-2' : 'flex-row items-center gap-0.5'}>
//             {reactionEmojis.map((emoji) => {
//                 const selected = selectedEmoji === emoji;

//                 return (
//                     <Button
//                         key={emoji}
//                         accessibilityLabel={`React with ${emoji}`}
//                         accessibilityState={{ selected }}
//                         onPress={() => onSelectReaction(emoji)}
//                         variant="ghost"
//                         size="icon"
//                         className={`${compact ? 'size-10' : 'size-8'} rounded-full ${selected ? 'bg-accent' : ''}`}
//                     >
//                         <Text className={compact ? 'text-lg' : 'text-base'}>{emoji}</Text>
//                     </Button>
//                 );
//             })}
//         </View>
//     );
// }

// export function MessageActionControls({
//     message,
//     openPopover,
//     selectedEmoji,
//     onSelectReaction,
//     onTogglePopover,
// }: {
//     message: ChatMessage;
//     openPopover: MessagePopoverType | null;
//     selectedEmoji: string | null;
//     onSelectReaction: (emoji: string) => void;
//     onTogglePopover: (type: MessagePopoverType) => void;
// }) {
//     const mutedForeground = useCSSVariable('--color-muted-foreground');
//     const destructive = useCSSVariable('--color-destructive');
//     const isReactionOpen = openPopover === 'reaction';
//     const isActionsOpen = openPopover === 'actions';
//     const isPinned = pinnedMessageIds.includes(message.id);

//     return (
//         <View className="flex-row items-center gap-0.5">
//             <View className="relative">
//                 <Button
//                     accessibilityLabel="Add reaction"
//                     accessibilityState={{ expanded: isReactionOpen }}
//                     onPress={() => onTogglePopover('reaction')}
//                     variant="ghost"
//                     size="icon"
//                     className="size-7 rounded-full"
//                 >
//                     <Smile size={15} color={mutedForeground} className="text-muted-foreground" />
//                 </Button>
//                 {isReactionOpen ? (
//                     <View
//                         nativeID="message-popover"
//                         className={`absolute bottom-full z-50 -mb-1 flex-row items-center gap-0.5 rounded-full border border-border bg-card p-1 shadow-lg ${message.own ? '-left-5' : '-right-5'
//                             }`}
//                     >
//                         <ReactionPicker
//                             selectedEmoji={selectedEmoji}
//                             onSelectReaction={onSelectReaction}
//                         />
//                     </View>
//                 ) : null}
//             </View>

//             <View className="relative">
//                 <Button
//                     accessibilityLabel={`More actions for ${message.author}'s message`}
//                     accessibilityState={{ expanded: isActionsOpen }}
//                     onPress={() => onTogglePopover('actions')}
//                     variant="ghost"
//                     size="icon"
//                     className="size-7 rounded-full"
//                 >
//                     <Ellipsis size={16} color={mutedForeground} className="text-muted-foreground" />
//                 </Button>
//                 {isActionsOpen ? (
//                     <View
//                         nativeID="message-popover"
//                         className={`absolute bottom-full z-50 -mb-1 w-40 max-w-[calc(100vw-32px)] rounded-xl border border-border bg-card p-1 shadow-lg ${message.own ? '-left-5' : '-right-5'
//                             }`}
//                     >
//                         {message.own ? (
//                             <Button
//                                 variant="ghost"
//                                 className="h-9 w-full flex-row justify-start gap-2 rounded-lg px-3"
//                             >
//                                 <Pencil size={15} color={mutedForeground} className="text-muted-foreground" />
//                                 <Text>Edit</Text>
//                             </Button>
//                         ) : null}
//                         <Button
//                             variant="ghost"
//                             className="h-9 w-full flex-row justify-start gap-2 rounded-lg px-3"
//                         >
//                             <Pin size={15} color={mutedForeground} className="text-muted-foreground" />
//                             <Text>{isPinned ? 'Unpin' : 'Pin'}</Text>
//                         </Button>
//                         {message.own ? (
//                             <Button
//                                 variant="ghost"
//                                 className="h-9 w-full flex-row justify-start gap-2 rounded-lg px-3"
//                             >
//                                 <Trash2 size={15} color={destructive} className="text-destructive" />
//                                 <Text className="text-destructive">Delete</Text>
//                             </Button>
//                         ) : null}
//                     </View>
//                 ) : null}
//             </View>
//         </View>
//     );
// }

// export function MessageActionSheet({
//     message,
//     selectedEmoji,
//     onSelectReaction,
//     onClose,
// }: {
//     message: ChatMessage | null;
//     selectedEmoji: string | null;
//     onSelectReaction: (emoji: string) => void;
//     onClose: () => void;
// }) {
//     const { height } = useWindowDimensions();
//     const useNativeDriver = Platform.OS !== 'web';
//     const translateY = useRef(new Animated.Value(0)).current;
//     const backdropOpacity = useRef(new Animated.Value(0)).current;
//     const closingRef = useRef(false);
//     const onCloseRef = useRef(onClose);
//     onCloseRef.current = onClose;

//     const dismiss = useCallback(() => {
//         if (closingRef.current) return;

//         closingRef.current = true;
//         Animated.parallel([
//             Animated.timing(translateY, {
//                 toValue: height,
//                 duration: 220,
//                 useNativeDriver,
//             }),
//             Animated.timing(backdropOpacity, {
//                 toValue: 0,
//                 duration: 180,
//                 useNativeDriver,
//             }),
//         ]).start(({ finished }) => {
//             if (finished) onCloseRef.current();
//         });
//     }, [backdropOpacity, height, translateY, useNativeDriver]);

//     const dismissRef = useRef(dismiss);
//     dismissRef.current = dismiss;

//     const panResponder = useMemo(
//         () =>
//             PanResponder.create({
//                 onStartShouldSetPanResponder: () => !closingRef.current,
//                 onMoveShouldSetPanResponder: (_, gestureState) =>
//                     !closingRef.current &&
//                     gestureState.dy > 6 &&
//                     Math.abs(gestureState.dy) > Math.abs(gestureState.dx),
//                 onPanResponderMove: (_, gestureState) => {
//                     if (gestureState.dy > 0) translateY.setValue(gestureState.dy);
//                 },
//                 onPanResponderRelease: (_, gestureState) => {
//                     if (gestureState.dy > 90 || (gestureState.dy > 24 && gestureState.vy > 0.7)) {
//                         dismissRef.current();
//                         return;
//                     }

//                     Animated.spring(translateY, {
//                         toValue: 0,
//                         useNativeDriver,
//                         tension: 180,
//                         friction: 24,
//                     }).start();
//                 },
//                 onPanResponderTerminate: () => {
//                     if (closingRef.current) return;

//                     Animated.spring(translateY, {
//                         toValue: 0,
//                         useNativeDriver,
//                         tension: 180,
//                         friction: 24,
//                     }).start();
//                 },
//             }),
//         [translateY, useNativeDriver],
//     );

//     useLayoutEffect(() => {
//         if (!message) return;

//         closingRef.current = false;
//         translateY.setValue(height);
//         backdropOpacity.setValue(0);

//         const openingAnimation = Animated.parallel([
//             Animated.spring(translateY, {
//                 toValue: 0,
//                 useNativeDriver,
//                 tension: 70,
//                 friction: 14,
//             }),
//             Animated.timing(backdropOpacity, {
//                 toValue: 1,
//                 duration: 180,
//                 useNativeDriver,
//             }),
//         ]);
//         openingAnimation.start();

//         return () => openingAnimation.stop();
//     }, [backdropOpacity, height, message?.id, translateY, useNativeDriver]);

//     const mutedForeground = useCSSVariable('--color-muted-foreground');
//     const destructive = useCSSVariable('--color-destructive');

//     if (!message) return null;

//     const isPinned = pinnedMessageIds.includes(message.id);

//     return (
//         <Modal
//             visible
//             transparent
//             animationType="none"
//             onRequestClose={dismiss}
//         >
//             <View className="flex-1 justify-end">
//                 <Animated.View
//                     pointerEvents="none"
//                     style={{ opacity: backdropOpacity }}
//                     className="absolute inset-0 bg-black/50"
//                 />
//                 <Pressable
//                     accessibilityRole="button"
//                     accessibilityLabel="Dismiss message actions"
//                     onPress={dismiss}
//                     className="absolute inset-0"
//                 />
//                 <Animated.View
//                     style={{ transform: [{ translateY }] }}
//                     className="w-full rounded-t-3xl border-t border-border bg-card px-5 pb-8 pt-1"
//                 >
//                     <View
//                         {...panResponder.panHandlers}
//                         accessible
//                         accessibilityLabel="Swipe down to dismiss"
//                         className="mb-3 h-7 items-center justify-center"
//                     >
//                         <View className="h-1 w-10 rounded-full bg-muted-foreground/30" />
//                     </View>
//                     <Text className="mb-3 text-xs font-medium text-muted-foreground">
//                         {message.author} · {message.time}
//                     </Text>
//                     <View className="mb-3">
//                         <ReactionPicker
//                             selectedEmoji={selectedEmoji}
//                             onSelectReaction={onSelectReaction}
//                             compact
//                         />
//                     </View>
//                     {message.own ? (
//                         <Button
//                             variant="ghost"
//                             className="h-11 w-full flex-row justify-start gap-3 rounded-lg px-3"
//                         >
//                             <Pencil size={17} color={mutedForeground} className="text-muted-foreground" />
//                             <Text>Edit</Text>
//                         </Button>
//                     ) : null}
//                     <Button
//                         variant="ghost"
//                         className="h-11 w-full flex-row justify-start gap-3 rounded-lg px-3"
//                     >
//                         <Pin size={17} color={mutedForeground} className="text-muted-foreground" />
//                         <Text>{isPinned ? 'Unpin' : 'Pin'}</Text>
//                     </Button>
//                     {message.own ? (
//                         <Button
//                             variant="ghost"
//                             className="h-11 w-full flex-row justify-start gap-3 rounded-lg px-3"
//                         >
//                             <Trash2 size={17} color={destructive} className="text-destructive" />
//                             <Text className="text-destructive">Delete</Text>
//                         </Button>
//                     ) : null}
//                 </Animated.View>
//             </View>
//         </Modal>
//     );
// }
