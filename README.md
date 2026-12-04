# Haushaltsplan

Ein Haushaltsplan im Browser, als Ersatz für die Excel-Tabelle. Läuft auf GitHub Pages, Login und Daten über Firebase.

## Funktionen
- **Monat:** „Übrig“-Anzeige, Einnahmen/Ausgaben, Haken für „bezahlt“, „Noch zu zahlen“ mit Fälligkeit
- **Betrag nur für einen Monat ändern** (z. B. Strom diesmal 102 € statt 95 €)
- **Budgets:** regelmäßige Ausgaben wie Lebensmittel als Budget führen, Einkäufe einzeln eintragen, Warnung ab 90 %
- **Kontostand mit Übertrag:** Startwert eintragen, die App rechnet Monat für Monat weiter
- **Sparziele** mit Fortschritt und „pro Monat nötig“
- **Verträge** mit Kündigungsfrist und Erinnerung im Monat
- **Jahr:** Diagramm und Jahrestabelle wie in Excel, inkl. Kontostand am Monatsende
- **Gemeinsamer Plan:** andere per E-Mail einladen, Änderungen erscheinen live bei allen (gleichzeitige Änderungen werden zusammengeführt)
- **Konto:** Registrieren, Passwort vergessen/ändern, Konto löschen
- **Als App installierbar** (PWA) mit eigenem Symbol, startet auch kurz offline
- 10 Designs, Schriftgröße, Drucken, Excel-Import/-Export, Sicherungsdatei

## Dateien
| Datei | Wofür |
|---|---|
| `index.html` | Aufbau und Aussehen |
| `app.js` | die App-Logik |
| `config.js` | Firebase-Konfiguration (öffentlich, kein Geheimnis) |
| `firestore.rules` | Sicherheitsregeln – **nach jeder Änderung in Firebase einfügen** |
| `manifest.webmanifest`, `sw.js`, `icons/` | installierbare App und Offline-Speicher |

## Einrichtung
1. Firebase-Projekt → **Authentication → Sign-in method → E-Mail/Passwort** aktivieren. Unter **Einstellungen → Autorisierte Domains** `taubenopa.github.io` hinzufügen.
2. **Firestore Database** anlegen (europe-west3) → Tab **Regeln** → Inhalt von `firestore.rules` einfügen → **Veröffentlichen**.
3. Web-App registrieren und die Werte in `config.js` eintragen.
4. GitHub: **Settings → Pages → Deploy from a branch → `main` / `(root)`**.

## Gemeinsamer Plan
Einstellungen → Gemeinsamer Plan → E-Mail eintragen → **Einladen**. Der Link wird kopiert und kann z. B. per WhatsApp verschickt werden. Die eingeladene Person öffnet den Link und meldet sich mit genau dieser E-Mail an oder registriert sich. Zum Beitreten muss ihre E-Mail-Adresse bestätigt sein, die Bestätigungs-Mail kommt automatisch bei der Registrierung.

## Gut zu wissen
- „Passwort vergessen“ und „E-Mail bestätigen“ schicken E-Mails von Firebase. Den Text kann man unter **Authentication → Vorlagen** auf Deutsch stellen.
- Ohne ausgefüllte `config.js` läuft die App im Testmodus: Die Daten bleiben dann nur im Browser.
- Selbst registrieren abschalten: in `config.js` `allowSignup: false` setzen.
