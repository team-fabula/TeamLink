import '../global.css';

import { Stack } from 'expo-router';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { colors } from '@/theme';

export default function RootLayout() {
    return (
        <SafeAreaProvider>
            <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: colors.background }}>
                <Stack
                    screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}
                >
                    {/* The sign in / create account switch already slides, so the page itself should not. */}
                    <Stack.Screen name="login" options={{ animation: 'none' }} />
                    <Stack.Screen name="register" options={{ animation: 'none' }} />
                </Stack>
            </SafeAreaView>
        </SafeAreaProvider>
    );
}
