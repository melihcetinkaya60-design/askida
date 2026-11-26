import { DarkTheme, DefaultTheme, ThemeProvider, Stack } from 'expo-router';
import { useColorScheme } from 'react-native';

import { Brand } from '@/constants/theme';
import { AuthProvider } from '@/lib/auth';

export default function RootLayout() {
  const colorScheme = useColorScheme();
  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <AuthProvider>
      <Stack screenOptions={{ headerTintColor: Brand.primary }}>
        <Stack.Screen name="index" options={{ title: 'Askıda' }} />
        <Stack.Screen name="explore" options={{ title: 'Nasıl çalışır?' }} />
        <Stack.Screen name="tara" options={{ title: 'QR okut' }} />
        <Stack.Screen name="nokta/[id]" options={{ title: 'Bağış noktası' }} />
        <Stack.Screen name="giris/index" options={{ title: 'Giriş yap' }} />
        <Stack.Screen name="giris/kullanici" options={{ title: 'Bağışçı girişi' }} />
        <Stack.Screen name="giris/isletme" options={{ title: 'İşletme girişi' }} />
        <Stack.Screen name="giris/isletme-kayit" options={{ title: 'İşletme kaydı' }} />
        <Stack.Screen name="hesabim" options={{ title: 'Hesabım' }} />
        <Stack.Screen name="bagislarim" options={{ title: 'Bağışlarım' }} />
        <Stack.Screen name="makbuz/[id]" options={{ title: 'Makbuz' }} />
        <Stack.Screen name="bildirimler" options={{ title: 'Bildirimler' }} />
        <Stack.Screen name="rezervasyonlarim" options={{ title: 'Rezervasyonlarım' }} />
        <Stack.Screen name="sertifika" options={{ title: 'Gönüllülük sertifikası' }} />
      </Stack>
      </AuthProvider>
    </ThemeProvider>
  );
}
