# Haushaltsplan

Ein Haushaltsplan im Browser, als Ersatz für die Excel-Tabelle: Einnahmen und Ausgaben, regelmäßige Kosten (monatlich, vierteljährlich, halbjährlich, jährlich), Monatsübersicht mit „Übrig“-Anzeige, Jahresdiagramm, Jahrestabelle wie in Excel, Excel-Import/-Export und Sicherungsdatei.

- **Hosting:** GitHub Pages (statische Seite)
- **Login & Daten:** [Supabase](https://supabase.com) (kostenlos). Jede Person sieht nur ihre eigenen Daten (Row Level Security).

## Dateien

| Datei | Wofür |
|---|---|
| `index.html` | die komplette App |
| `config.js` | Supabase-Adresse und öffentlicher Schlüssel |
| `supabase-setup.sql` | legt die Tabelle und die Zugriffsregeln an |
| `.github/workflows/wachhalten.yml` | pingt Supabase alle 3 Tage, damit das kostenlose Projekt nicht pausiert |

## Einrichtung (ca. 10 Minuten)

### 1. Supabase-Projekt anlegen
1. Auf supabase.com anmelden → **New project**. Als Region **Frankfurt (eu-central-1)** wählen.
2. Links **SQL Editor** öffnen, den Inhalt von `supabase-setup.sql` einfügen und auf **Run** klicken.

### 2. Konto für Papa anlegen
1. **Authentication → Users → Add user → Create new user**.
2. E-Mail und Passwort eintragen und **Auto Confirm User** anhaken.
3. Damit sich niemand Fremdes registriert: unter **Authentication → Sign In / Providers** die Option **Allow new users to sign up** ausschalten.

### 3. Schlüssel in `config.js` eintragen
Unter **Project Settings → API Keys** (bzw. **Data API**) stehen:
- die **Project URL** → bei `supabaseUrl`
- der **publishable key** (oder bei älteren Projekten der **anon public** key) → bei `supabaseKey`

Diese beiden Werte dürfen öffentlich im Repo stehen. **Niemals** den `secret`- oder `service_role`-Key eintragen.

### 4. GitHub Pages einschalten
Im Repo: **Settings → Pages → Build and deployment → Deploy from a branch → `main` / `(root)`**.
Nach ca. 1 Minute läuft die Seite unter `https://<github-name>.github.io/<repo-name>/`.

### 5. Adresse in Supabase eintragen (für „Passwort vergessen“)
**Authentication → URL Configuration → Site URL** auf die GitHub-Pages-Adresse setzen und dieselbe Adresse auch unter **Redirect URLs** eintragen.

## Gut zu wissen
- Die App speichert nach jeder Änderung automatisch online. Oben steht „Gespeichert“ bzw. ein gelber Hinweis, wenn keine Verbindung besteht. Dann wird gespeichert, sobald das Internet wieder da ist.
- Ohne ausgefüllte `config.js` läuft die App im Testmodus: Die Daten bleiben dann nur im Browser.
- Daten aus der alten Offline-Datei übernehmen: dort unter „Daten & Excel“ **Sicherung speichern**, dann hier nach dem Anmelden **Sicherung laden**.
- Kostenlose Supabase-Projekte können nach längerer Zeit ohne Nutzung pausieren. Der GitHub-Workflow `wachhalten.yml` verhindert das. Falls es trotzdem passiert: im Supabase-Dashboard auf **Restore** klicken.
