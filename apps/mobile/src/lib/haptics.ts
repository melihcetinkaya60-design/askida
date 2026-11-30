import * as Haptics from 'expo-haptics';

/** Hafif dokunma titreşimi; desteklenmeyen ortamda sessizce yok sayılır. */
export function tapLight(): void {
  try {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  } catch {
    // web / simülatör
  }
}
