import { DarkTheme, DefaultTheme, ThemeProvider, Stack } from 'expo-router';
import { useColorScheme } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';

import { Brand } from '@/constants/theme';
import { AccessibilityProvider } from '@/lib/a11y';
import { AuthProvider } from '@/lib/auth';
import { TransitionOverlays } from '@/components/transition-overlay';
import { copy } from '@/constants/copy';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const colorScheme = useColorScheme();
  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <AuthProvider>
      <AccessibilityProvider>
      <Stack
        screenOptions={{
          headerTintColor: Brand.primary,
          headerTransparent: false,
          headerBlurEffect: 'none',
          headerShadowVisible: false,
          headerStyle: { backgroundColor: colorScheme === 'dark' ? DarkTheme.colors.card : Brand.cream },
          headerBackTitle: 'Geri',
          headerBackButtonDisplayMode: 'minimal',
          contentStyle: { backgroundColor: colorScheme === 'dark' ? DarkTheme.colors.background : Brand.cream },
        }}
      >
        <Stack.Screen name="index" options={{ title: 'Askıda' }} />
        <Stack.Screen name="noktalar" options={{ title: 'Yakınımdaki askılar' }} />
        <Stack.Screen name="explore" options={{ title: 'Nasıl çalışır?' }} />
        <Stack.Screen name="tara" options={{ title: 'QR okut' }} />
        <Stack.Screen name="nokta/[id]" options={{ title: copy.pointTitle }} />
        <Stack.Screen name="giris/index" options={{ title: 'Giriş yap' }} />
        <Stack.Screen name="giris/kullanici" options={{ title: copy.donorLogin }} />
        <Stack.Screen name="giris/isletme" options={{ title: 'İşletme girişi' }} />
        <Stack.Screen name="giris/isletme-kayit" options={{ title: 'İşletme kaydı' }} />
        <Stack.Screen name="giris/dogrula" options={{ title: 'Doğrulama', headerBackVisible: false, gestureEnabled: false }} />
        <Stack.Screen name="hesabim" options={{ title: 'Hesabım' }} />
        <Stack.Screen name="bagislarim" options={{ title: copy.myDonations }} />
        <Stack.Screen name="makbuz/[id]" options={{ title: copy.receiptTitle }} />
        <Stack.Screen name="bildirimler" options={{ title: 'Bildirimler' }} />
        <Stack.Screen name="rezervasyonlarim" options={{ title: 'Rezervasyonlarım' }} />
        <Stack.Screen name="sertifika" options={{ title: 'Gönüllülük sertifikası' }} />
        <Stack.Screen name="karsilama" options={{ headerShown: false, gestureEnabled: false }} />
        <Stack.Screen name="bagis-tamam" options={{ title: copy.doneTitle, headerBackVisible: false, gestureEnabled: false }} />
        <Stack.Screen name="ayirma" options={{ title: 'Ayırmam', headerBackVisible: false, gestureEnabled: false }} />
        <Stack.Screen name="qr-kart" options={{ title: 'QR kartım' }} />
        <Stack.Screen name="kota-doldu" options={{ title: 'Günlük hak' }} />
        <Stack.Screen name="gorunum" options={{ title: 'Görünüm' }} />
        <Stack.Screen name="bildirim-ayarlari" options={{ title: 'Bildirim ayarları' }} />
        <Stack.Screen name="rozetlerim" options={{ title: 'Rozetlerim' }} />
        <Stack.Screen name="ayarlar" options={{ title: 'Ayarlar' }} />
        <Stack.Screen name="ayarlar/profil" options={{ title: 'Profil' }} />
        <Stack.Screen name="ayarlar/sifre" options={{ title: 'Şifre değiştir' }} />
        <Stack.Screen name="ayarlar/guvenlik" options={{ title: 'Güvenlik' }} />
        <Stack.Screen name="ayarlar/gizlilik" options={{ title: 'Gizlilik ve izinler' }} />
        <Stack.Screen name="ayarlar/hakkinda" options={{ title: 'Hakkında' }} />
        <Stack.Screen name="isletme/bilgiler" options={{ title: 'İşletme bilgileri' }} />
        <Stack.Screen name="isletme/kasiyerler" options={{ title: 'Kasiyerler' }} />
        <Stack.Screen name="admin/index" options={{ title: 'Yönetim' }} />
        <Stack.Screen name="admin/basvurular" options={{ title: 'Onay bekleyenler' }} />
        <Stack.Screen name="admin/isletmeler" options={{ title: 'İşletmeler' }} />
        <Stack.Screen name="admin/kurumsal" options={{ title: 'Kurumsal başvurular' }} />
      </Stack>
      <TransitionOverlays />
      </AccessibilityProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
