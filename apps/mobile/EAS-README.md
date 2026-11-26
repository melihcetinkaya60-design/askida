# EAS / App Store notları

Henüz hiçbir build veya submit çalıştırılmadı; hesap açılmadı.

## Gerekenler (yayın öncesi, kullanıcı yapar)
- Apple Developer Program üyeliği; App Store Connect'te `app.askida` bundle ID'si ile uygulama kaydı.
- `eas login` ve `eas init` (projectId `app.json` içine `extra.eas.projectId` olarak yazılır).
- `eas.json` → `submit.production.ios` içine, değerler belli olunca eklenir:
  - `ascAppId`: App Store Connect uygulama kimliği (sayısal)
  - `appleTeamId`: Apple Developer takım kimliği (10 karakter)
  Uydurma değer girilmedi; boş bırakıldı.
- Evrensel bağlantılar (`ios.associatedDomains: ["applinks:askida.app"]`): alan adı alınınca eklenecek.
- Sign in with Apple: gerçek girişte refresh token saklanıp hesap silmede Apple `auth/revoke` çağrılmalı (API'de TODO).

## Komutlar (yayın zamanı)
    npx eas-cli@latest build --profile development --platform ios   # dev client
    npx eas-cli@latest build --profile production --platform ios
    npx eas-cli@latest submit --profile production --platform ios
