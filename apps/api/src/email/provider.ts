export interface EmailProvider {
  send(to: string, subject: string, text: string): Promise<void>;
}

/** Geliştirme: e-posta göndermez, konsola yazar (adres maskelenir, kod metinde görünür). */
export const mockEmailProvider: EmailProvider = {
  async send(to, subject, text) {
    const at = to.indexOf("@");
    const masked = at > 0 ? `${Array.from(to)[0]}•••${to.slice(at)}` : "•••";
    console.log(`[EMAIL MOCK] ${masked}: ${subject} — ${text}`);
  },
};
