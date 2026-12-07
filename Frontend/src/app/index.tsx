import { Text, View } from 'react-native';

import { colors } from '@/theme';

// Placeholder screen. Replace with the real entry point (redirect to login / conversations).
export default function Index() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: colors.text }}>TeamLink</Text>
    </View>
  );
}
