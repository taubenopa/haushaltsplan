# Haushaltsplan

Ein Haushaltsplan im Browser, als Ersatz für die Excel-Tabelle: Einnahmen und Ausgaben, regelmäßige Kosten (monatlich, vierteljährlich, halbjährlich, jährlich), Monatsübersicht mit „Übrig“-Anzeige, Jahresdiagramm, Jahrestabelle wie in Excel, Excel-Import/-Export, Sicherungsdatei und 10 Designs zum Umschalten (Einstellungen → Design).

- **Hosting:** GitHub Pages
- **Login & Daten:** Firebase (Authentication + Cloud Firestore, kostenloser Spark-Tarif). Jeder kann sich selbst ein Konto erstellen und sieht nur seine eigenen Daten.

## Dateien

| Datei | Wofür |
|---|---|
| `index.html` | die komplette App |
| `config.js` | Firebase-Konfiguration (öffentlich, kein Geheimnis) |
| `firestore.rules` | Sicherheitsregeln: jeder liest und schreibt nur sein eigenes Dokument |

## Einrichtung (ca. 10 Minuten)

### 1. Firebase-Projekt anlegen
1. console.firebase.google.com öffnen → **Projekt hinzufügen**. Google Analytics wird nicht gebraucht.
2. Links **Build → Authentication → Jetzt starten → Sign-in method → E-Mail/Passwort** aktivieren und speichern.
3. Unter **Authentication → Einstellungen → Autorisierte Domains** die Domain `taubenopa.github.io` hinzufügen.
4. Links **Build → Firestore Database → Datenbank erstellen**. Als Standort **europe-west3 (Frankfurt)** wählen und mit **Produktionsmodus** starten.
5. In Firestore den Tab **Regeln** öffnen, den Inhalt von `firestore.rules` einfügen und auf **Veröffentlichen** klicken.

### 2. Web-App registrieren und `config.js` ausfüllen
1. **Projektübersicht → Zahnrad → Projekteinstellungen → Allgemein → Meine Apps → Web (`</>`)**, einen Namen eingeben (Hosting nicht anhaken).
2. Die angezeigten Werte (`apiKey`, `authDomain`, `projectId`, …) in `config.js` übernehmen.

Die Werte sind öffentlich: Firebase-Web-Konfigurationen stehen immer im Seitenquelltext. Geschützt werden die Daten durch `firestore.rules`.

### 3. GitHub Pages
Im Repo: **Settings → Pages → Deploy from a branch → `main` / `(root)`**.
Danach läuft die Seite unter `https://taubenopa.github.io/haushaltsplan/`.

## Gut zu wissen
- Nach jeder Änderung wird automatisch online gespeichert. Oben steht „Gespeichert“ oder ein gelber Hinweis, wenn keine Verbindung besteht. Gespeichert wird dann, sobald das Internet wieder da ist.
- „Passwort vergessen“ schickt eine E-Mail von Firebase. Den Text der E-Mail kann man unter **Authentication → Vorlagen** auf Deutsch stellen.
- Ohne ausgefüllte `config.js` läuft die App im Testmodus: Die Daten bleiben nur im Browser.
- Selbst registrieren abschalten: in `config.js` `allowSignup: false` setzen. Wirklich gesperrt ist es erst mit **Authentication → Einstellungen → Benutzeraktionen → Registrierung deaktivieren**.
- Daten aus der alten Offline-Datei übernehmen: dort unter „Einstellungen“ bzw. „Daten & Excel“ **Sicherung speichern**, hier nach dem Anmelden **Sicherung laden**.
