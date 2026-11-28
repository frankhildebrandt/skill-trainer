# Mitwirken

## Entwicklung

Voraussetzungen sind Node.js ab 22.23.4 (`.nvmrc` nennt die Version der CI), npm und Git.

```bash
npm ci
npm run dev
```

`npm run dev` startet die App mit Hot Reload. Die Dokumentationsseite liegt unter `docs/` und startet mit `npm ci --prefix docs && npm run docs:dev`.

## Prüfungen

Vor jedem Pull Request:

```bash
npm run lint && npm run typecheck && npm test && npm run build
```

Bei Änderungen an `docs/` zusätzlich `npm run docs:check`. Neue Funktionen kommen mit Tests; Texte der Oberfläche bekommen einen Schlüssel in `src/shared/i18n/` mit Übersetzungen für alle sechs Sprachen.

## Pull Requests

1. Branch von `main` anlegen, kleine Commits mit englischen Commit-Nachrichten.
2. Pull Request gegen `main` öffnen. Die CI prüft Lint, Typecheck, Tests und Build auf Ubuntu und macOS.
3. Gemergt wird, wenn die CI grün ist und das Review abgeschlossen ist.

## Builds

```bash
npm run pack        # unsignierte, entpackte App unter release/ (schneller Smoke-Test)
npm run dist        # Installer für das aktuelle System
npm run dist:mac    # dmg und zip
npm run dist:linux  # AppImage
npm run dist:win    # NSIS-Installer
```

Gebaut wird nur für die Architektur des Rechners. Das Cursor-SDK bringt Binärdateien pro Plattform mit, und npm installiert nur die des Hosts. Ein Hook in `build/platform-package.mjs` bricht Cross-Arch-Builds deshalb ab. Die Konfiguration steht in `electron-builder.yml`.

Signiert wird nur mit Zugangsdaten: `CSC_LINK` und `CSC_KEY_PASSWORD` oder ein Developer-ID-Zertifikat im Schlüsselbund. Für die Notarisierung kommen `APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD` und `APPLE_TEAM_ID` oder die `APPLE_API_KEY`-Variablen dazu. Ohne sie entsteht ein unsignierter Build. Eine Mac-App zum Weitergeben ohne Zertifikat signierst du ad hoc: `npm run dist:mac -- -c.mac.identity=- -c.mac.hardenedRuntime=false`.

## Release

1. Version in `package.json` erhöhen: `npm version X.Y.Z --no-git-tag-version`.
2. In `CHANGELOG.md` den Abschnitt `[Unreleased]` in `[X.Y.Z] - JJJJ-MM-TT` umbenennen, einen neuen leeren `[Unreleased]`-Abschnitt anlegen und die Vergleichslinks unten ergänzen.
3. Beides committen und per Pull Request nach `main` bringen.
4. Auf `main` taggen und den Tag pushen:

   ```bash
   git tag vX.Y.Z
   git push origin vX.Y.Z
   ```

5. Der Workflow **Release** baut alle Installer und legt einen Entwurf für das GitHub Release an. Er bricht ab, wenn Tag und `package.json`-Version nicht zusammenpassen.
6. Den Entwurf prüfen: Installer herunterladen und starten, die Release-Notizen aus `CHANGELOG.md` übernehmen, dann veröffentlichen.

Die Signatur-Secrets des Workflows stehen im Kopf von `.github/workflows/release.yml`. Ohne sie sind die Installer unsigniert und macOS-Builds ad hoc signiert. Automatische Updates gibt es nicht; Nutzer laden neue Versionen von der Release-Seite.
