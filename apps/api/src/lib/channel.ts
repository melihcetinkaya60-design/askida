import { maskPhone } from "./sms-code.js";

export type Channel = "SMS" | "EMAIL";

/** "mehmet@ornek.com" → "m•••@ornek.com". */
export function maskEmail(email: string): string {
  const at = email.lastIndexOf("@");
  if (at <= 0) return "•••";
  return `${Array.from(email.slice(0, at))[0]}•••${email.slice(at)}`;
}

export function maskDestination(channel: Channel, destination: string): string {
  return channel === "EMAIL" ? maskEmail(destination) : maskPhone(destination);
}

type ProviderEnv = { SMS_PROVIDER: string; EMAIL_PROVIDER?: string; NODE_ENV: string };

/** devCode yalnızca ilgili kanalın sahte sağlayıcısında ve production dışında döner. */
export function devCodeAllowedFor(channel: Channel, e: ProviderEnv): boolean {
  const provider = channel === "EMAIL" ? e.EMAIL_PROVIDER : e.SMS_PROVIDER;
  return provider === "mock" && e.NODE_ENV !== "production";
}

/** Production'da sahte sağlayıcıları reddeder; hata mesajı ya da null. */
export function productionProviderError(e: ProviderEnv & { SOCIAL_AUTH_MODE: string }): string | null {
  if (e.NODE_ENV === "production" && (e.SMS_PROVIDER === "mock" || e.EMAIL_PROVIDER === "mock" || e.SOCIAL_AUTH_MODE === "mock")) {
    return "NODE_ENV=production iken SMS_PROVIDER, EMAIL_PROVIDER ve SOCIAL_AUTH_MODE 'mock' olamaz. Gerçek sağlayıcıları yapılandırın.";
  }
  return null;
}
