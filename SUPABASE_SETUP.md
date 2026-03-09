# Supabase Setup für Ruom

## 1. Migrationen ausführen

1. Öffne das [Supabase Dashboard](https://supabase.com/dashboard) und wähle dein Projekt.
2. Gehe zu **SQL Editor** → **New Query**.
3. Führe die Migrationen in Reihenfolge aus (001, 002, 003, … bis 012).
4. `012_mastery_challenges_and_profile.sql` enthält die Mastery-Triggers und die RPC für X/LinkedIn.

## 2. Umgebungsvariablen

Die Keys stehen in `.env.local` (wird von Git ignoriert):

- `VITE_SUPABASE_URL` – z.B. `https://eexwsaxlbppytufwvkky.supabase.co`
- `VITE_SUPABASE_ANON_KEY` – dein Anon Key

**Wichtig:** Der Anon Key ist für das Frontend gedacht. Row Level Security (RLS) schützt die Daten. Keine Service-Role-Keys im Frontend verwenden.

## 3. Auth-Einstellungen (Supabase Dashboard)

Unter **Authentication** → **Providers**:

- **Email** aktivieren
- Optional: **Confirm email** deaktivieren für lokale Tests

## 4. URL-Konfiguration (Auth Redirect)

Unter **Authentication** → **URL Configuration**:

- **Site URL:** `http://localhost:5173` (oder deine Produktions-URL)
- **Redirect URLs:** `http://localhost:5173/**` hinzufügen

## 5. Ablauf

- **Signup:** E-Mail, Passwort, Name, Username (mit Verfügbarkeitsprüfung)
- **Ruoms:** Erstellen, Speichern, Teilen über `/r/{slug}`
- **Inbox:** Ruoms, die dir gesendet wurden
- **Favoriten:** Ruoms als Favoriten markieren
- **Kontakte:** Benutzer per Username hinzufügen
- **Settings:** Theme, Benachrichtigungen
- **Mastery:** Challenge-Fortschritt mit Auto-Triggers (First Ruom, Send It, First Reply) und X/LinkedIn-Verifizierung

## 6. Ruom Mastery – Edge Function (X/LinkedIn-Verifizierung)

Für die Challenges „Post on X“ und „Post on LinkedIn“ muss die Edge Function deployed werden:

```bash
supabase login
supabase link --project-ref DEIN_PROJECT_REF
supabase functions deploy verify-social-post
```

Die Function nutzt `verify_jwt = false` in `supabase/config.toml` – die Auth wird in der Function per `getUser()` geprüft. Bei 401-Problemen mit dem Gateway-JWT hilft das.

Die Function prüft, ob der Post-URL den Text „ruom.app“ enthält, und schaltet bei Erfolg den Speicher frei.

**URL-Format:** Die URL muss gültig sein (z.B. `https://x.com/user/status/123` oder `x.com/user/status/123` – fehlendes `https://` wird ergänzt).

**Troubleshooting:**
- Nach Änderungen an der Function: `supabase functions deploy verify-social-post` erneut ausführen
- Logs prüfen: Supabase Dashboard → Edge Functions → verify-social-post → Logs (nach `[verify-social-post]` suchen)
- Bei 401: Session prüfen (User eingeloggt? Token abgelaufen?)
