import { DarkTheme, DefaultTheme, ThemeProvider, Stack } from 'expo-router';
import { useColorScheme } from 'react-native';

import { Brand } from '@/constants/theme';

export default function RootLayout() {
  const colorScheme = useColorScheme();
  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack screenOptions={{ headerTintColor: Brand.primary }}>
        <Stack.Screen name="index" options={{ title: 'Askıda' }} />
        <Stack.Screen name="explore" options={{ title: 'Nasıl çalışır?' }} />
        <Stack.Screen name="tara" options={{ title: 'QR okut' }} />
        <Stack.Screen name="nokta/[id]" options={{ title: 'Bağış noktası' }} />
      </Stack>
    </ThemeProvider>
  );
}
