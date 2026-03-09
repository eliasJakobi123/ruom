# R2 + Bunny Storage Setup

Supabase Storage wird durch **Cloudflare R2** (Dateien, Bilder, Logos) und **Bunny Stream** (Videos) ersetzt.

## 1. Cloudflare R2

### Bucket erstellen
1. [Cloudflare Dashboard](https://dash.cloudflare.com) → R2 → Create bucket
2. Bucket-Name: `ruom-files` (oder anderer Name – dann in Secrets anpassen)
3. **Public access** aktivieren (Settings → Public access → Allow Access) → R2.dev URL kopieren

### API Token
1. R2 → Manage R2 API Tokens → Create API token
2. Permissions: Object Read & Write
3. Access Key ID und Secret Access Key speichern

### .env.local
```
VITE_R2_PUBLIC_URL=https://pub-eb04f3df3b974099b9dd7718d48dfc9f.r2.dev
```
(Die exakte R2.dev URL aus Bucket → Settings → Public Development URL. Kein Platzhalter!)

### CORS für R2 (wichtig für PDF-Preview, fetch von localhost)
Ohne CORS blockiert der Browser Zugriffe von deiner App. Im Cloudflare Dashboard:

1. R2 → Bucket **ruom-files** → **Settings**
2. **CORS Policy** → **Add CORS policy**
3. JSON einfügen (aus `scripts/r2-cors-policy.json`):

```json
[
  {
    "AllowedOrigins": ["http://localhost:5173", "http://localhost:3000", "https://ruom.app", "https://www.ruom.app"],
    "AllowedMethods": ["GET", "PUT", "HEAD"],
    "AllowedHeaders": ["Content-Type", "*"],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 3600
  }
]
```

4. **Save** – CORS kann bis zu 30 Sekunden brauchen.

### Supabase Edge Function Secrets
Supabase Dashboard → Edge Functions → Secrets → Add:

| Name | Wert |
|------|------|
| R2_ACCOUNT_ID | Deine Cloudflare Account ID |
| R2_ACCESS_KEY_ID | Access Key von R2 API Token |
| R2_SECRET_ACCESS_KEY | Secret Access Key |
| R2_BUCKET | ruom-files (oder dein Bucket-Name) |

---

## 2. Bunny Stream

### Bereits vorhanden
- Library ID: 613313
- Pull Zone: vz-76b86fd9-c0c.b-cdn.net
- API Key: (Stream API Key aus Bunny Dashboard)

### .env.local
```
VITE_BUNNY_PULL_ZONE_URL=https://vz-76b86fd9-c0c.b-cdn.net
```

### Supabase Edge Function Secrets
| Name | Wert |
|------|------|
| BUNNY_API_KEY | Stream API Key (nicht Storage Zone Key) |
| BUNNY_LIBRARY_ID | 613313 |

**Stream API Key:** Bunny Dashboard → Stream → Deine Library → API → Stream API Key

---

## 3. Edge Functions deployen

```bash
supabase functions deploy get-r2-upload-url
supabase functions deploy upload-bunny-video
```

---

## 4. Video-Wiedergabe

Bunny liefert HLS (`playlist.m3u8`). Für Chrome/Firefox kann `hls.js` nötig sein. Safari unterstützt HLS nativ.

---

## Sicherheit

**Wichtig:** Die Credentials in diesem Chat wurden geteilt. Nach dem Setup:
1. R2: Neuen API Token erstellen, alten löschen
2. Bunny: Neuen Stream API Key erstellen, alten rotieren
