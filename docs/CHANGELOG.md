# Änderungsprotokoll

## 14. Dezember 2026 · Massnahmen aus dem Haushaltstest

Seit dem 14. Dezember 2026 zeigt der Testalias auf diese Fassung (App-Commit `ba95e10`, keine Migration).

- Scan: ruhiger Scanbildschirm mit Auswegen bei Bedarf unter «Scan klappt nicht?»: «Barcode fotografieren» über die Kamera-App des Handys, «Nummer eintippen», «Andere Kamera ausprobieren». Die Kamera eines gelungenen Scans wird gemerkt. «Licht» als Schalter auf dem Kamerabild. Barcode-Erkennung des Browsers zusätzlich zu ZXing. Kopierbare technische Angaben für das Projektteam.
- Vorrat: aktive Suche und Filter als entfernbare Marken mit «Alle zurücksetzen» und Trefferzahl. Kennzeichnung «Neu» und «Geändert» für 24 Stunden, Statusfilter «Neu oder geändert». «Alle zurücksetzen» ersetzt «Suche und Filter zurücksetzen».
- Verbrauch: Menge und Restbestand auf der Schaltfläche, im Hinweis und in der Bestätigung. «Rückgängig» während 20 Sekunden.
- Texte: «Produktname» in der Einkaufsliste. Fehlermeldungen zu Produktname, Anzeigename, Haushaltsname, Benutzername, Passwort und Barcode nennen Feld und zulässige Zeichen.

## Ergänzung zur zweiten Testrunde

Auch vorgegebene Lagerorte und Kategorien lassen sich pro Haushalt entfernen und erneut hinzufügen. Belegte Werte sind weiterhin geschützt. Die sichtbaren Marken sind einheitlich kompakt und enthalten das Entfernen-Symbol. Beim Verbrauchen, Reservieren und Bearbeiten haben die Aktionen einen gemeinsamen vertikalen Abstand, auch vor Trennlinien.

## 2. Dezember 2026 · Zweite mobile Testrunde

Direkte Registrierung und Anmeldung, übersichtliche Produktdetails, Abstand zwischen Speichern und Abbrechen. Im Haushalt entfallen Installationshinweis und Selbstverlinkung. Ungenutzte eigene Lagerorte und Kategorien lassen sich entfernen. Einkaufseinträge haben einen optionalen Supermarkt, eine Supermarktsortierung und eine über alle Mitglieder synchronisierte Reihenfolge. Die Produktsuche nutzt den vorhandenen Gastzugang zur zäme-Testseite. ZXing prüft bevorzugt den Zielstreifen in hoher Auflösung.

## 2. Dezember 2026 · Mobile Fassung für Testhaushalte

Beide Migrationen für Produktdetails und Haushaltslisten sind auf dem Testbackend eingespielt. Die Anleitung verweist auf die [aktuelle Testversion](USER_TEST_RELEASE.md#aktuelle-testversion). Den vollständigen Link verteilt Anika privat.

## 2. Dezember 2026 · Projektbereinigung

Abnahmekriterien und Gerätetestblätter liegen unter `docs/abnahme/`. Kopierpakete, generierte Screenshots und abgelöste Übergaben sind aus dem aktuellen Projektstand entfernt. Die Original-Logovarianten sind unter `public/` versioniert.

## 2. Dezember 2026 · Haushalt personalisieren

- Die erste Badge-Zeile unter «Lagerorte» und «Kategorien» erhält 16 px Abstand zum aufgeklappten Titel. Zwischen den Badges liegen 8 px.
- Haushaltsnamen bearbeiten und eigene Lagerorte und Kategorien unter «Haushalt einrichten» ergänzen.
- Eigene Bezeichnungen bei Erfassung, Bearbeitung, Vorratsgruppierung und Filterung verwenden.
- Pro Vorratseintrag ein benanntes Lebensmittelsymbol wählen oder zur automatischen Illustration zurückkehren.

## 2. Dezember 2026 · Drei Screens zur Designprüfung

- Start mit violetter Ablaufübersicht, dringenden Produkten, verlinktem Datumsfilter und Erfassungsaktionen.
- Vorrat nach Lagerort, Suche und Statusfilter, aufklappbare Chargen sowie reservierte Mengen mit Personenbezug.
- Einkauf mit kompakter Erledigung, Zeitangabe, Urheberschaft ab Migration und kontextuellen Aktionen.
- Produktbeschreibung aus Freitext oder externem Vorschlag, Validierung des Datums, Passwortbestätigung, temporäre Rückmeldungen und angepasster Kameraausschnitt.

[Nachweise und offene Punkte](REDESIGN.md)

## Geschütztes PWA-Manifest · 2. Dezember 2026

Der Browser sendet beim Laden des gleichnamigen Manifests auf dem zäme-Ursprung das bestehende Preview-Cookie mit. Eine Chromium-Prüfung mit Cookie-Pflicht deckt die Regression ab. Für den Testlink zur korrigierten Version verweist die README auf das geprüfte Deployment.

## Testanleitung und Hosted-Nachweis · 1. Dezember 2026

Die README führt drei Testpersonen von der Kontoerstellung in denselben Haushalt. Anikas Vercel-Schritte sind separat aufklappbar. Die lokale Entwicklungsanleitung ist unter [Lokale Entwicklung](LOKALE_ENTWICKLUNG.md) erhalten. Die [Sitzungsübergabe](https://github.com/AnikaA13/zaeme-m245/blob/acc212a425a3b7191260dd9ed1e0945939c465be/docs/review/task011c/SITZUNGSUEBERGABE.md) dokumentiert die geprüfte App-Version, die Bereinigung und die offenen Freigaben.

## Benutzerkonten · 1. Dezember 2026

Registrierung, Login und Passwortwiederherstellung erfolgen ohne Postfach. Die Migration 20261201000100 ergänzt private Nachweise für Rettungscodes und Versuchslimits. Die serverseitige Kontofunktion verwendet die Supabase-Admin-API für die beiden festgelegten Vorgänge.

## Task 011C · Stand der Teilnehmerfreigabe

Technische Abnahme aktualisiert: Anbieterzustand, anonymer Einstieg, 17 Fokustests und neun geschützte HTTPS-Ressourcen geprüft. Zwei physische Geräteprotokolle, gemeinsames Synchronisationsblatt und Mailprotokoll vorbereitet. Es gab keine Änderung an Anwendung, Datenbank oder Deployment. [Abnahmematrix und Prüfprotokolle](abnahme/ABNAHME.md)

Der getestete und ausgelieferte Commit ist 123d02b. Die korrigierte Produktfunktion und vier getrennte Sitzungen haben die technische Prüfung auf der geschützten HTTPS-Preview bestanden. E-Mail-Zustellung, physische Geräte und Teilnehmerfreigabe sind offen. [Abschluss mit Messwerten und Gerätenachweis](https://github.com/AnikaA13/zaeme-m245/blob/acc212a425a3b7191260dd9ed1e0945939c465be/docs/review/task011b/RELEASE_ABNAHME.md)

Der serverseitige EAN-Import verwendet den kompilierten JavaScript-Modulpfad. Die vier Browser mit realem Hosted-Backend und die erste geschützte Preview sind dokumentiert. [Abnahmestand](USER_TEST_RELEASE.md)

Der PWA-Test beobachtet die Controller-Identität über den gesamten Revisionswechsel und vergleicht die vom Server ausgelieferten Bytes.

## Task 011B · Releasekandidat

Einkauf, Warnfrist, Realtime und Scan sind gemeinsam mit der Vorratsoberfläche erreichbar. Manifest, vier PNG-Exporte des Originalzeichens, Offline-Start und die identifizierte Produktabfrage ergänzen den Produktionsbuild. Die Vercel-Konfiguration deaktiviert Git-Deployments für alle Branches und legt die vereinbarten Buildbefehle fest. Die drei separaten Übergaben und ihre bisherigen Testergebnisse bleiben erhalten. [Freigabe und Nachweise](USER_TEST_RELEASE.md)

## Task 009B · Einkauf und Synchronisation

Der vierte Navigationseintrag öffnet die gemeinsame Einkaufsliste. Einträge lassen sich mit optionaler Menge und Einheit erfassen, bearbeiten, abhaken, wieder öffnen und nach Bestätigung entfernen. Im Produktdetail öffnet «Auf Einkaufsliste setzen» das mit dem Produktnamen vorbelegte Formular. Eigentümerinnen und Eigentümer können die gemeinsame Warnfrist zwischen 0 und 30 Tagen ändern. Haushaltssignale aktualisieren Vorrat, Einkauf und Haushaltseinstellungen.

## Task 009A · Gemeinsamer Einkauf und Haushaltssignale

Vier geschützte Einkaufs-RPCs und ein haushaltsbezogener Revisionszähler ergänzen die vier bisherigen Migrationen. Änderungen an Haushalt, Profil, Vorrat, Reservierung, Einkauf und Warnfrist invalidieren den gemeinsamen Stand im selben Commit. Der lokale Datenbankworkflow startet Realtime und prüft auch authentifizierte WebSockets. Parallele Stacks erhalten eigene Browser- und Auth-Rückkehrports. [Vertrag für 009B](TASK_009B_VERTRAG.md)

## Task 010B · Scannen im Haushalt

Start und die zentrale Erfassung bieten Scannen und manuelles Hinzufügen an. Ein gültiger EAN-13 führt nach der Produktsuche ins gemeinsame Formular. Bei unbekanntem Produkt, Suchabbruch und Anbieterfehler bleibt die EAN erhalten. Nach bestätigtem Speichern kann die Person weiterscannen, manuell erfassen oder den Vorrat öffnen. [Prüfbericht und Geräteabnahme](https://github.com/AnikaA13/zaeme-m245/blob/acc212a425a3b7191260dd9ed1e0945939c465be/REVIEW_HANDOFF.md)

## Task 010A · EAN-13 und Produktabfrage

Scanner liest Kamerabilder lokal und beendet die Vorschau nach einem Treffer, Abbruch oder Kontextverlust. Die Einzelabfrage bei Open Food Facts liefert den geprüften Barcode und gegebenenfalls einen editierbaren Namen. Fehler und unvollständige Daten erlauben die manuelle Weiterarbeit. Neu sind der Entwicklungsprüfstand, die optische Chromium-Fixture, Modulprüfungen und das [Testblatt für die physischen Geräte](TASK_010A_GERAETETEST.md).

## Task 008 · Gemeinsamen Vorrat bedienen

Start, Vorrat, manuelle Erfassung, Detail, Bearbeitung, Verbrauch und eigene Reservierungen verwenden die vorhandene Datenbank. Lade- und Konfliktzustände, Datumsprüfung, Navigation und Abgleich offener Anfragen sind integriert. Gemeinsame Validierungsfälle und Browserabläufe mit PostgreSQL-Gegenprüfung ergänzen die bisherigen Regressionen. Alle vier Migrationen und die generierten Datenbanktypen bleiben auf dem Stand von 007.2.

## Task 011A · Hosting-Vorbereitung

Ein lesender SQL-Vorprüfer erfasst die tatsächlichen Migrationsrechte. Ein Chromium-Prüfer kontrolliert Gast-Routen, Manifest, sicheren Kontext und wirksame Kamerarichtlinie. Der [Hosted-Testvertrag](HOSTED_TEST_VERTRAG.md) hält tatsächliche Befunde, erforderliche Anbieterfreigaben und den Ablauf für 011B fest.

## Task 007.2 · Registrierung im Browserlauf

Der Browserprüfer wartet bei Registrierung, Anmeldung und Passwortwiederherstellung auf die Überschrift des jeweiligen Formulars, bevor er das gleich beschriftete E-Mail-Feld ausfüllt.

## Task 007.1 · Integration von Haushalt und Vorrat

Die beiden Implementierungen sind lokal zusammengeführt. Neu sind die Sperre für geänderte offene Mutationen, die Prüfung von Vorratsquittungen und Sitzungswechseln sowie Meldungen für Datum, verfügbare Menge, Reservierungen und Vollverbrauch. Der Chromium-Test verbindet die vorhandenen Haushaltsaktionen mit echten Vorrats-RPCs und einer unabhängigen SQL-Prüfung. Der Datenbankworkflow führt anschliessend auch den Browserlauf aus. [Prüfbericht](TEST_REPORT.md)

## Task 006 · Anmeldung und Haushalte

Echte E-Mail-Flows, Profilpflege, Startansicht und Haushaltsverwaltung im Frontend ergänzt. Einladungen lassen sich erstellen, teilen, prüfen, einlösen und widerrufen. Die Haushaltsansicht verwendet RLS-Daten und prüft den Zugang erneut. Lokale Auth-Konfiguration und typisierter Client sind auf Vite abgestimmt. Neu sind das verifizierte Projektlogo sowie Protokoll-, Sitzungs-, Komponenten- und Chromium-Tests mit Mailpit. [Testbericht](TEST_REPORT.md)

## Task 005 · lokale Haushaltsdatenbank

Zwei Migrationen führen Profile, Haushalte, Mitgliedschaften, Einladungen, Versuchszähler und Operationsquittungen ein. Elf typisierte RPCs steuern Zugriff und Warnfrist. Neu sind eine gepinnte Entwicklungs-CLI, generierte Datenbanktypen, pgTAP-, API- und Konkurrenztests und ein separater Linux-Workflow. Nach Umstellung und Prüfung der tatsächlichen Host-Portbindung bestand der lokale Abschlusslauf. [Nachweise](TEST_REPORT.md)

## Task 003 · M0-Release

- Geprüfte Anwendungsgrundlage, Sperrdatei und CI-Workflow für den
  Release-Zweig `chore/m0-application-foundation` zusammengestellt.

## Task 002 · M0-Verifikation und Übergabe

- GitHub-Actions-Workflow für die npm-Qualitätsprüfungen mit Node.js 24 ergänzt.
- Renderfehler und Neuladeschaltfläche mit der bestehenden React-Fehlergrenze
  in einem Komponententest geprüft.
- Prüfstand, Grenzen der PWA-Grundlage und die noch offenen Freigaben dokumentiert.

## Task 001 · Initiale Projektgrundlage

- React-Einstieg mit TypeScript im Strict-Modus und Vite ergänzt.
- Entwicklungsstartseite, Routing für unbekannte Adressen und Fehlergrenze
  erstellt.
- Globale Stile, zentrale Markenfarben und sichtbare Tastaturfokuszustände
  definiert.
- Paketdefinitionen und Prüfskripte für Build, Typen, Lint, Tests und
  Formatierung erstellt.
- Zwei Rauchtests für die Startseite und eine unbekannte Adresse ergänzt.
- Paketversionen in `package-lock.json` festgehalten und jest-dom für
  die Typkompatibilität mit Vitest 5 auf Version 8 aktualisiert.
- Web-App-Manifest, Vercel-SPA-Konfiguration sowie öffentliche
  Supabase-Umgebungsvariablen als Vorlage hinzugefügt.
- Installationsanleitung, Architektur, Entscheidungen, Rahmenanforderungen,
  UX-Stand und Testplan dokumentiert.

## Task 004 · Spezifikation und Architekturplanung

- Navigation, Reservierungsrechte, Vollverbrauch, Validierung, Fristen, Installation und P0/P1-Abnahme auf die PO-Entscheide abgestimmt. Anforderungs-IDs und historische Testbeobachtungen erhalten.
- Schema, RLS, sichere Einladungen, RPCs, Gleichzeitigkeit und Synchronisierung zur Prüfung dokumentiert. Tasks 005–011, Abnahmetests und Anforderungsnachweise zugeordnet.
- M0-Merge und lokale Herkunft des Mobile-Prototyps dokumentiert. Der Änderungsumfang besteht aus Projektdokumentation und Repository-Anweisungen.

## 25. November 2026 · Task 007

- Chargen und eigene Reservierungen mit Haushalts-RLS, exakten Mengen, Metadatenprüfung, Versionen und fünf transaktionalen RPCs ergänzt. Aktive Lesesicht mit persönlichen und gemeinsamen Mengen hinzugefügt.
- Austritt und Entfernung geben die Reservierungen der betroffenen Person atomar frei. Der bestätigte Vollverbrauch prüft die beobachtete Chargenversion.
- Datenbanktypen generiert. Isolierte lokale Stack-Konfiguration, Upgradeprüfung mit Bestandsdaten, gemeinsame F10-Fixtures, pgTAP-, Rollback- und HTTP-Konkurrenztests ergänzt. [Prüfnachweis](TEST_REPORT.md)
