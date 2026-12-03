import { test } from "node:test";
import assert from "node:assert/strict";
import {
  issueChallenge,
  resendChallenge,
  verifyChallenge,
  type ChallengeDeps,
  type ChallengePurpose,
  type ChallengeRow,
  type ChallengeStore,
} from "./challenge.js";
import { isPendingVerification, loginStep, runLogin, type LoginDeps, type LoginUser } from "./login-flow.js";
import { devCodeAllowed, maskPhone } from "./sms-code.js";
import { devCodeAllowedFor, maskEmail, productionProviderError, type Channel } from "./channel.js";
import { needsEmailStep, patchFor } from "./verify-effects.js";
import { stepOf } from "./challenge.js";

const T0 = new Date("2026-12-03T10:00:00Z");
const PHONE = "+905321234567";
const EMAIL = "mehmet@ornek.com";

function memStore(): ChallengeStore & { rows: Map<string, ChallengeRow> } {
  const rows = new Map<string, ChallengeRow>();
  return {
    rows,
    async create(r) { rows.set(r.id, { ...r }); },
    async findById(id) { const r = rows.get(id); return r ? { ...r } : null; },
    async consumeOpen(userId, purpose, now) {
      for (const r of rows.values()) if (r.userId === userId && r.purpose === purpose && !r.consumedAt) r.consumedAt = now;
    },
    async consumeIfOpen(id, now) {
      const r = rows.get(id);
      if (!r || r.consumedAt) return 0;
      r.consumedAt = now;
      return 1;
    },
    async incrementAttempts(id) { const r = rows.get(id)!; r.attempts += 1; return r.attempts; },
    async rotateCode(id, d) {
      const r = rows.get(id);
      if (!r || r.consumedAt) return 0;
      Object.assign(r, d, { attempts: 0 });
      return 1;
    },
  };
}

function setup() {
  let clock = T0;
  const sent: { channel: Channel; to: string; text: string }[] = [];
  const store = memStore();
  const deps: ChallengeDeps = {
    store,
    secret: "test-secret-0123456789",
    send: async (channel, to, text) => { sent.push({ channel, to, text }); },
    allowSend: () => true,
    now: () => clock,
  };
  const advance = (ms: number) => { clock = new Date(clock.getTime() + ms); };
  const lastCode = () => /(\d{6})$/.exec(sent[sent.length - 1]!.text)![1]!;
  return { deps, sent, store, advance, lastCode };
}

async function issue(deps: ChallengeDeps, purpose: ChallengePurpose = "REGISTER", channel: Channel = "SMS", destination = PHONE) {
  const r = await issueChallenge(deps, { userId: "u1", purpose, channel, destination });
  assert.ok(r.ok);
  return r;
}

test("maskPhone: +90 5•• ••• •• 67", () => {
  assert.equal(maskPhone("+905321234567"), "+90 5•• ••• •• 67");
  assert.equal(maskPhone("+905321234567").includes("321"), false);
  assert.equal(maskPhone("12345"), "•••45");
});

test("devCode yalnızca mock sağlayıcı ve production dışında", () => {
  assert.equal(devCodeAllowed({ SMS_PROVIDER: "mock", NODE_ENV: "development" }), true);
  assert.equal(devCodeAllowed({ SMS_PROVIDER: "mock", NODE_ENV: "production" }), false);
  assert.equal(devCodeAllowed({ SMS_PROVIDER: "twilio", NODE_ENV: "development" }), false);
});

test("doğru kod challenge'ı tüketir; ikinci kullanım 410", async () => {
  const { deps, lastCode } = setup();
  const c = await issue(deps);
  const ok = await verifyChallenge(deps, { challengeId: c.challengeId, code: lastCode() });
  assert.ok(ok.ok);
  const again = await verifyChallenge(deps, { challengeId: c.challengeId, code: lastCode() });
  assert.deepEqual([again.ok, !again.ok && again.status], [false, 410]);
});

test("eşzamanlı iki doğrulamadan yalnızca biri geçer", async () => {
  const { deps, lastCode } = setup();
  const c = await issue(deps);
  const code = lastCode();
  const [a, b] = await Promise.all([
    verifyChallenge(deps, { challengeId: c.challengeId, code }),
    verifyChallenge(deps, { challengeId: c.challengeId, code }),
  ]);
  assert.equal([a, b].filter((x) => x.ok).length, 1);
});

test("süre dolunca 410", async () => {
  const { deps, advance, lastCode } = setup();
  const c = await issue(deps);
  advance(5 * 60_000 + 1000);
  const r = await verifyChallenge(deps, { challengeId: c.challengeId, code: lastCode() });
  assert.deepEqual([r.ok, !r.ok && r.status], [false, 410]);
});

test("hatalı kod 400; 5. hatadan sonra 429 ve challenge tüketilir (doğru kod bile geçmez)", async () => {
  const { deps, store, lastCode } = setup();
  const c = await issue(deps);
  const good = lastCode();
  const bad = good === "000000" ? "111111" : "000000";
  for (let i = 1; i <= 4; i++) {
    const r = await verifyChallenge(deps, { challengeId: c.challengeId, code: bad });
    assert.deepEqual([r.ok, !r.ok && r.status], [false, 400], `deneme ${i}`);
  }
  const fifth = await verifyChallenge(deps, { challengeId: c.challengeId, code: bad });
  assert.deepEqual([fifth.ok, !fifth.ok && fifth.status], [false, 429]);
  assert.ok(store.rows.get(c.challengeId)!.consumedAt);
  const after = await verifyChallenge(deps, { challengeId: c.challengeId, code: good });
  assert.equal(after.ok, false);
});

test("bilinmeyen challengeId 400", async () => {
  const { deps } = setup();
  const r = await verifyChallenge(deps, { challengeId: "00000000-0000-4000-8000-000000000000", code: "123456" });
  assert.deepEqual([r.ok, !r.ok && r.status], [false, 400]);
});

test("yeniden gönderme: 60 sn içinde 429, sonra yeni kod aynı challenge ile; eski kod geçmez", async () => {
  const { deps, advance, lastCode, sent } = setup();
  const c = await issue(deps);
  const oldCode = lastCode();
  const early = await resendChallenge(deps, c.challengeId);
  assert.deepEqual([early.ok, !early.ok && early.status], [false, 429]);
  assert.equal(sent.length, 1);

  advance(61_000);
  const r = await resendChallenge(deps, c.challengeId);
  assert.ok(r.ok);
  assert.equal(r.challengeId, c.challengeId);
  assert.equal(sent.length, 2);
  if (oldCode !== lastCode()) {
    const stale = await verifyChallenge(deps, { challengeId: c.challengeId, code: oldCode });
    assert.equal(stale.ok, false);
  }
  const ok = await verifyChallenge(deps, { challengeId: c.challengeId, code: lastCode() });
  assert.ok(ok.ok);
});

test("tüketilmiş challenge yeniden gönderilemez (410)", async () => {
  const { deps, advance, lastCode } = setup();
  const c = await issue(deps);
  await verifyChallenge(deps, { challengeId: c.challengeId, code: lastCode() });
  advance(61_000);
  const r = await resendChallenge(deps, c.challengeId);
  assert.deepEqual([r.ok, !r.ok && r.status], [false, 410]);
});

test("yeni challenge aynı kullanıcı+amaçtaki eskisini geçersiz kılar", async () => {
  const { deps, lastCode } = setup();
  const first = await issue(deps, "LOGIN");
  const firstCode = lastCode();
  await issue(deps, "LOGIN");
  const r = await verifyChallenge(deps, { challengeId: first.challengeId, code: firstCode });
  assert.deepEqual([r.ok, !r.ok && r.status], [false, 410]);
});

test("saatlik SMS sınırı aşılınca 429 ve SMS gitmez", async () => {
  const { deps, sent } = setup();
  const r = await issueChallenge({ ...deps, allowSend: () => false }, { userId: "u1", purpose: "LOGIN", channel: "SMS", destination: PHONE });
  assert.deepEqual([r.ok, !r.ok && r.status], [false, 429]);
  assert.equal(sent.length, 0);
});

// ---- Giriş akışı ----

const user = (over: Partial<LoginUser> = {}): LoginUser => ({
  id: "u1", passwordHash: "hash", phone: PHONE, phoneVerifiedAt: T0, twoFactorEnabled: true,
  email: EMAIL, emailVerifiedAt: T0, twoFactorChannel: "SMS", emailPending: false, ...over,
});

function loginDeps(s: ReturnType<typeof setup>, passwordOk: boolean, devRefresh = false): LoginDeps {
  return {
    challenge: s.deps,
    verifyPassword: async () => passwordOk,
    devRefresh,
    findOpenChallenge: async (userId, purpose) => {
      const open = [...s.store.rows.values()].filter((r) => r.userId === userId && r.purpose === purpose && !r.consumedAt);
      return open.at(-1) ?? null;
    },
  };
}

test("yanlış şifre: 401 eşdeğeri ve SMS gönderilmez", async () => {
  const s = setup();
  for (const u of [user(), user({ phoneVerifiedAt: null }), null]) {
    const out = await runLogin(loginDeps(s, false), u, "yanlis");
    assert.equal(out.kind, "invalid");
  }
  assert.equal(s.sent.length, 0);
  assert.equal(s.store.rows.size, 0);
});

test("2FA açık + doğrulanmış telefon: doğru şifre LOGIN challenge'ı ve tek SMS", async () => {
  const s = setup();
  const out = await runLogin(loginDeps(s, true), user(), "dogru");
  assert.equal(out.kind, "mfa");
  assert.equal(out.kind === "mfa" && out.purpose, "LOGIN");
  assert.equal(s.sent.length, 1);
});

test("doğrulanmamış yeni hesap: giriş REGISTER challenge'ı ister", async () => {
  const s = setup();
  const out = await runLogin(loginDeps(s, true), user({ phoneVerifiedAt: null }), "dogru");
  assert.equal(out.kind === "mfa" && out.purpose, "REGISTER");
});

test("2FA kapalı: doğrudan token, SMS yok", async () => {
  const s = setup();
  const out = await runLogin(loginDeps(s, true), user({ twoFactorEnabled: false }), "dogru");
  assert.equal(out.kind, "token");
  assert.equal(s.sent.length, 0);
});

test("eski şifreli hesap (telefon doğrulanmamış, 2FA kapalı) giriş yapabilir", () => {
  const legacy = user({ phoneVerifiedAt: null, twoFactorEnabled: false });
  assert.equal(isPendingVerification(legacy), false);
  assert.equal(loginStep(legacy), null);
  assert.equal(loginStep(user({ phone: null, twoFactorEnabled: true })), null);
});

test("60 sn içinde tekrar giriş: yeni SMS gitmez, aynı challenge; dev modunda yeni kod", async () => {
  const s = setup();
  const first = await runLogin(loginDeps(s, true), user(), "dogru");
  assert.equal(first.kind, "mfa");
  const again = await runLogin(loginDeps(s, true), user(), "dogru");
  assert.equal(s.sent.length, 1);
  assert.ok(first.kind === "mfa" && again.kind === "mfa" && again.reused && again.issued.challengeId === first.issued.challengeId);

  const dev = await runLogin(loginDeps(s, true, true), user(), "dogru");
  assert.equal(s.sent.length, 2);
  assert.ok(dev.kind === "mfa" && dev.issued.code.length === 6 && dev.issued.challengeId === first.issued.challengeId);
});

test("kayıt → doğrulama sonrası token verilebilir; 2FA kapatma challenge'ı da aynı yoldan doğrulanır", async () => {
  const s = setup();
  // Kayıt: REGISTER challenge
  const reg = await issue(s.deps, "REGISTER");
  const v = await verifyChallenge(s.deps, { challengeId: reg.challengeId, code: s.lastCode() });
  assert.ok(v.ok && v.challenge.purpose === "REGISTER" && v.challenge.userId === "u1");
  // 2FA kapatma: DISABLE_2FA challenge, amaç doğrulamadan dönen satırda korunur
  const dis = await issue(s.deps, "DISABLE_2FA");
  const v2 = await verifyChallenge(s.deps, { challengeId: dis.challengeId, code: s.lastCode() });
  assert.ok(v2.ok && v2.challenge.purpose === "DISABLE_2FA");
});

// ---- E-posta kanalı ----

test("maskEmail: ilk karakter + ••• + alan adı", () => {
  assert.equal(maskEmail("mehmet@ornek.com"), "m•••@ornek.com");
  assert.equal(maskEmail("a@b.co"), "a•••@b.co");
  assert.equal(maskEmail("mehmet@ornek.com").includes("ehmet"), false);
  assert.equal(maskEmail("bozuk"), "•••");
});

test("devCode kanala göre: mock + production dışı", () => {
  const dev = { SMS_PROVIDER: "mock", EMAIL_PROVIDER: "mock", NODE_ENV: "development" };
  assert.equal(devCodeAllowedFor("EMAIL", dev), true);
  assert.equal(devCodeAllowedFor("EMAIL", { ...dev, NODE_ENV: "production" }), false);
  assert.equal(devCodeAllowedFor("EMAIL", { ...dev, EMAIL_PROVIDER: "resend" }), false);
  assert.equal(devCodeAllowedFor("SMS", { ...dev, EMAIL_PROVIDER: "resend" }), true);
});

test("production mock e-posta sağlayıcısını reddeder", () => {
  const ok = { SMS_PROVIDER: "twilio", EMAIL_PROVIDER: "resend", SOCIAL_AUTH_MODE: "real", NODE_ENV: "production" };
  assert.equal(productionProviderError(ok), null);
  assert.ok(productionProviderError({ ...ok, EMAIL_PROVIDER: "mock" }));
  assert.ok(productionProviderError({ ...ok, SMS_PROVIDER: "mock" }));
  assert.equal(productionProviderError({ ...ok, EMAIL_PROVIDER: "mock", NODE_ENV: "development" }), null);
});

test("e-posta challenge'ı e-posta adresine gider; kod yalnızca o adresle doğrulanır", async () => {
  const s = setup();
  const c = await issue(s.deps, "REGISTER_EMAIL", "EMAIL", EMAIL);
  assert.deepEqual([s.sent[0]!.channel, s.sent[0]!.to], ["EMAIL", EMAIL]);
  assert.equal(c.channel, "EMAIL");
  assert.equal(stepOf(c.purpose), "EMAIL");
  const v = await verifyChallenge(s.deps, { challengeId: c.challengeId, code: s.lastCode() });
  assert.ok(v.ok && v.challenge.destination === EMAIL);
});

const resolver = (verified: { SMS?: string; EMAIL?: string }) => async (_u: string, ch: Channel) => verified[ch] ?? null;

test("kanal değişimi: LOGIN challenge doğrulanmış kanala geçer, bekleme yok, sonra yeni kanal koduyla doğrulanır", async () => {
  const s = setup();
  const c = await issue(s.deps, "LOGIN", "SMS", PHONE);
  const r = await resendChallenge(s.deps, c.challengeId, { channel: "EMAIL", resolveDestination: resolver({ SMS: PHONE, EMAIL }) });
  assert.ok(r.ok && r.channel === "EMAIL" && r.destination === EMAIL && r.challengeId === c.challengeId);
  assert.deepEqual([s.sent.at(-1)!.channel, s.sent.at(-1)!.to], ["EMAIL", EMAIL]);
  assert.equal(s.store.rows.get(c.challengeId)!.channel, "EMAIL");
  const v = await verifyChallenge(s.deps, { challengeId: c.challengeId, code: s.lastCode() });
  assert.ok(v.ok);
});

test("kanal değişimi: doğrulanmamış kanala 400 ve kod gitmez", async () => {
  const s = setup();
  const c = await issue(s.deps, "LOGIN", "SMS", PHONE);
  const r = await resendChallenge(s.deps, c.challengeId, { channel: "EMAIL", resolveDestination: resolver({ SMS: PHONE }) });
  assert.deepEqual([r.ok, !r.ok && r.status], [false, 400]);
  assert.equal(s.sent.length, 1);
});

test("kanal değişimi: kayıt / e-posta doğrulama challenge'ında yasak (400)", async () => {
  const s = setup();
  const reg = await issue(s.deps, "REGISTER", "SMS", PHONE);
  const r1 = await resendChallenge(s.deps, reg.challengeId, { channel: "EMAIL", resolveDestination: resolver({ SMS: PHONE, EMAIL }) });
  assert.deepEqual([r1.ok, !r1.ok && r1.status], [false, 400]);
  const em = await issue(s.deps, "REGISTER_EMAIL", "EMAIL", EMAIL);
  const r2 = await resendChallenge(s.deps, em.challengeId, { channel: "SMS", resolveDestination: resolver({ SMS: PHONE, EMAIL }) });
  assert.deepEqual([r2.ok, !r2.ok && r2.status], [false, 400]);
});

test("kanal başına sınırlar: aynı kanalda 60 sn, kanal değişiminde saatlik sınır", async () => {
  const s = setup();
  const c = await issue(s.deps, "LOGIN", "SMS", PHONE);
  const same = await resendChallenge(s.deps, c.challengeId, { channel: "SMS" });
  assert.deepEqual([same.ok, !same.ok && same.status], [false, 429]);
  const blocked: ChallengeDeps = { ...s.deps, allowSend: (ch) => ch !== "EMAIL" };
  const sw = await resendChallenge(blocked, c.challengeId, { channel: "EMAIL", resolveDestination: resolver({ EMAIL }) });
  assert.deepEqual([sw.ok, !sw.ok && sw.status], [false, 429]);
  assert.equal(s.store.rows.get(c.challengeId)!.channel, "SMS");
});

test("2FA girişi twoFactorChannel'a gider; e-posta doğrulanmamışsa SMS'e düşer", async () => {
  const s1 = setup();
  const em = await runLogin(loginDeps(s1, true), user({ twoFactorChannel: "EMAIL" }), "dogru");
  assert.ok(em.kind === "mfa" && em.issued.channel === "EMAIL" && em.issued.destination === EMAIL);
  const s2 = setup();
  const fb = await runLogin(loginDeps(s2, true), user({ twoFactorChannel: "EMAIL", emailVerifiedAt: null }), "dogru");
  assert.ok(fb.kind === "mfa" && fb.issued.channel === "SMS");
});

test("yarım kalan kayıt eksik adımdan devam eder; telefonu doğrulanmış eski hesap etkilenmez", async () => {
  const half = user({ emailVerifiedAt: null, emailPending: true });
  const s = setup();
  const out = await runLogin(loginDeps(s, true), half, "dogru");
  assert.ok(out.kind === "mfa" && out.purpose === "REGISTER_EMAIL" && out.issued.channel === "EMAIL");
  // telefon adımı yarımsa önce telefon
  assert.equal(loginStep(user({ phoneVerifiedAt: null, emailVerifiedAt: null, emailPending: false }))?.purpose, "REGISTER");
  // eski hesap: e-posta doğrulanmamış, REGISTER_EMAIL işareti yok, 2FA kapalı → doğrudan token
  const legacy = user({ emailVerifiedAt: null, twoFactorEnabled: false });
  assert.equal(loginStep(legacy), null);
  // eski hesap 2FA açıksa normal LOGIN (SMS)
  assert.equal(loginStep(user({ emailVerifiedAt: null }))?.purpose, "LOGIN");
});

test("kanal değiştirilince açık challenge yeniden kullanılmaz; yeni kanala yeni kod", async () => {
  const s = setup();
  await runLogin(loginDeps(s, true), user(), "dogru");
  const out = await runLogin(loginDeps(s, true), user({ twoFactorChannel: "EMAIL" }), "dogru");
  assert.ok(out.kind === "mfa" && !out.reused && out.issued.channel === "EMAIL");
  assert.equal(s.sent.length, 2);
});

test("kayıt iki adımlı: telefon doğrulanınca token yok (e-posta adımı), e-posta doğrulanınca tamam", async () => {
  const s = setup();
  const acct = { email: EMAIL as string | null, emailVerifiedAt: null as Date | null, phoneVerifiedAt: null as Date | null };
  const apply = (c: { purpose: ChallengePurpose; destination: string }) => Object.assign(acct, patchFor(c, T0));
  const phoneStep = await issue(s.deps, "REGISTER", "SMS", PHONE);
  const v1 = await verifyChallenge(s.deps, { challengeId: phoneStep.challengeId, code: s.lastCode() });
  assert.ok(v1.ok);
  apply(v1.challenge);
  assert.ok(acct.phoneVerifiedAt);
  assert.equal(needsEmailStep(acct), true); // token verilmez, ikinci challenge açılır
  const emailStep = await issue(s.deps, "REGISTER_EMAIL", "EMAIL", EMAIL);
  const v2 = await verifyChallenge(s.deps, { challengeId: emailStep.challengeId, code: s.lastCode() });
  assert.ok(v2.ok);
  apply(v2.challenge);
  assert.equal(needsEmailStep(acct), false); // artık token
});

test("e-posta değiştirme: kod yeni adrese gider, adres yalnızca doğrulanınca değişir", async () => {
  const s = setup();
  const acct = { email: "eski@ornek.com" as string | null, emailVerifiedAt: T0 as Date | null };
  const NEW = "yeni@ornek.com";
  const c = await issue(s.deps, "ADD_EMAIL", "EMAIL", NEW);
  assert.equal(s.sent.at(-1)!.to, NEW);
  assert.equal(acct.email, "eski@ornek.com"); // doğrulanmadan değişmez
  // yanlış kod: değişmez
  const bad = await verifyChallenge(s.deps, { challengeId: c.challengeId, code: s.lastCode() === "000000" ? "111111" : "000000" });
  assert.equal(bad.ok, false);
  assert.equal(acct.email, "eski@ornek.com");
  const ok = await verifyChallenge(s.deps, { challengeId: c.challengeId, code: s.lastCode() });
  assert.ok(ok.ok);
  Object.assign(acct, patchFor(ok.challenge, T0));
  assert.equal(acct.email, NEW);
  assert.ok(acct.emailVerifiedAt);
});
