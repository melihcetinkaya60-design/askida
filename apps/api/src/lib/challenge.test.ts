import { test } from "node:test";
import assert from "node:assert/strict";
import {
  issueChallenge,
  resendChallenge,
  verifyChallenge,
  type ChallengeDeps,
  type ChallengeRow,
  type ChallengeStore,
} from "./challenge.js";
import { isPendingVerification, loginStep, runLogin, type LoginDeps, type LoginUser } from "./login-flow.js";
import { devCodeAllowed, maskPhone } from "./sms-code.js";

const T0 = new Date("2026-12-03T10:00:00Z");
const PHONE = "+905321234567";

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
  const sent: { phone: string; text: string }[] = [];
  const store = memStore();
  const deps: ChallengeDeps = {
    store,
    secret: "test-secret-0123456789",
    send: async (phone, text) => { sent.push({ phone, text }); },
    allowSend: () => true,
    now: () => clock,
  };
  const advance = (ms: number) => { clock = new Date(clock.getTime() + ms); };
  const lastCode = () => /(\d{6})$/.exec(sent[sent.length - 1]!.text)![1]!;
  return { deps, sent, store, advance, lastCode };
}

async function issue(deps: ChallengeDeps, purpose: "REGISTER" | "LOGIN" | "DISABLE_2FA" = "REGISTER") {
  const r = await issueChallenge(deps, { userId: "u1", purpose, phone: PHONE });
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
  const r = await issueChallenge({ ...deps, allowSend: () => false }, { userId: "u1", purpose: "LOGIN", phone: PHONE });
  assert.deepEqual([r.ok, !r.ok && r.status], [false, 429]);
  assert.equal(sent.length, 0);
});

// ---- Giriş akışı ----

const user = (over: Partial<LoginUser> = {}): LoginUser => ({
  id: "u1", passwordHash: "hash", phone: PHONE, phoneVerifiedAt: T0, twoFactorEnabled: true, ...over,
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
