export interface SmsProvider {
  send(phone: string, text: string): Promise<void>;
}

/** Geliştirme: SMS göndermez, konsola yazar (numara son 4 haneye maskelenir). */
export const mockSmsProvider: SmsProvider = {
  async send(phone, text) {
    console.log(`[SMS MOCK] ***${phone.slice(-4)}: ${text}`);
  },
};
