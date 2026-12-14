# Projektstand

## Massnahmen aus dem Haushaltstest · 14. Dezember 2026

Die vier Massnahmen aus den Forms-Rückmeldungen (Bericht 5.3) sind im Code umgesetzt. Eine Migration ist nicht nötig, die Lesesicht lieferte Erstell- und Änderungszeit bereits.

| Testbeobachtung                                    | Umsetzung                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Nachweis                                                                                                                                                                                        |
| -------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Scan auf zwei Samsung-Geräten problematisch        | Der Scanbildschirm zeigt im Normalfall nur Kamerabild, einen Hinweis und «Manuell hinzufügen». Nach fünf Sekunden ohne Treffer, bei gesperrter Kamera oder über «Scan klappt nicht?» erscheinen die Auswege in Alltagssprache: «Barcode fotografieren» (öffnet die Kamera-App des Handys, zäme liest den Code aus dem Foto), «Nummer eintippen» und bei mehreren Rückkameras «Andere Kamera ausprobieren». zäme merkt sich die Kamera, mit der ein Scan gelungen ist. «Licht» liegt als Schalter auf dem Kamerabild. Die Barcode-Erkennung des Browsers läuft zusätzlich zu ZXing. Die Messwerte für den Gerätevergleich stehen eingeklappt unter «Technische Angaben für das Projektteam» und lassen sich kopieren. | Komponententests. Chromium: Livebild mit Kameratestvideo, Fotoweg mit sechs erzeugten 12-Megapixel-Bildern, Darstellung bei 390 px gesichtet. **Samsung-Geräte und echte Fotos nicht geprüft.** |
| Vorratsfilter und neue Änderungen schwer erkennbar | Aktive Suche und Filter stehen als entfernbare Marken direkt unter dem Suchfeld, mit «Alle zurücksetzen» und Trefferzahl. Einträge der letzten 24 Stunden tragen «Neu» oder «Geändert», neuer Statusfilter «Neu oder geändert».                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Komponententest der Kennzeichnung. Darstellung im Browser nicht geprüft.                                                                                                                        |
| Verbrauch missverständlich, Doppelverbrauch        | Schaltfläche und Hinweis nennen die Menge und den Rest («2 Stück verbrauchen», «Danach bleiben 4 Stück im Vorrat»). Die Bestätigung nennt Menge, Produkt und Restbestand und bietet 20 Sekunden lang «Rückgängig» an.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Komponententests. Ablauf gegen die Datenbank nicht geprüft.                                                                                                                                     |
| «Name» in Einkaufsliste und Anmeldung unklar       | Feld «Produktname» in der Einkaufsliste. Fehlermeldungen nennen Feld und zulässige Zeichen, beim Benutzernamen auch die unzulässigen Zeichen.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | Komponententests.                                                                                                                                                                               |

Bestanden: Lint, Formatprüfung, Typecheck, Produktionsbuild, 179 Vitest-Tests und `npm run test:scanner:browser`. Nicht ausgeführt: SQL-Prüfungen und die Browsertests mit lokalem Supabase-Stack, weil auf dem Arbeitsgerät keine Container-Laufzeit verfügbar ist. Ihre Skripte sind an die neuen Beschriftungen angepasst, aber ungeprüft.

Bekannte Grenzen: Ob die Scanänderungen das Samsung-Problem beheben, zeigt erst der Nachtest mit den betroffenen Geräten und den kopierten technischen Angaben. Der Fotoweg hängt von der Kamera-App des Geräts ab. Lädt Android die Seite während der Aufnahme neu, geht das Foto verloren. Die Kamera startet weiterhin erst nach «Kamera starten». Die PO hat am 14. Dezember 2026 entschieden, diesen ausdrücklichen Start beizubehalten. «Rückgängig» stellt bei einem Teilverbrauch die Menge wieder her, wenn der Bestand seither unverändert ist. Nach einem Vollverbrauch entsteht ein neuer Eintrag, bei überschrittenem Datum ist das nicht möglich. Eine durch den Verbrauch reduzierte eigene Reservierung wird nicht wiederhergestellt. Die Massnahmen aus 5.4 bleiben geplant.

Veröffentlicht: App-Commit `ba95e10` läuft als geschützte Preview, der Testalias zeigt darauf. Der private Gastlink ist auf der neuen Fassung noch nicht kontrolliert. [Aktuelle Testversion](USER_TEST_RELEASE.md#aktuelle-testversion)

Manueller Nachtest: (1) Auf beiden Samsung-Geräten dieselben Produkte scannen und notieren, ob der Livescan gelingt. (2) Bei Misserfolg «Barcode fotografieren», danach «Andere Kamera ausprobieren» und «Licht» versuchen. (3) Nach jedem Versuch «Scan klappt nicht?» öffnen, «Technische Angaben für das Projektteam» kopieren und pro Gerät ablegen. Nach einem gelungenen Scan stehen die Werte dort unter «Zuletzt gelesener Code». (4) Nummer eintippen und Produktvorschlag prüfen. (5) Im Vorrat Suche, Status, Lagerort und Kategorie setzen, Marken einzeln entfernen und alle zurücksetzen. (6) Auf einem zweiten Gerät ein Produkt erfassen und «Neu» prüfen. (7) Teilmenge verbrauchen, Meldung lesen, «Rückgängig» wählen und den Bestand vergleichen. (8) Einkaufseintrag ohne Produktname und Registrierung mit Umlaut im Benutzernamen versuchen.

## Haushaltsvorgaben und Aktionsabstände · 2. Dezember 2026

Die ergänzende Migration führt die aktiven Vorgaben getrennt je Haushalt. Der lokale Browsertest prüfte das Entfernen einer Vorgabe, die Sperre für belegte Orte und Kategorien, das erneute Hinzufügen und die Erfassung nach Entfernen aller Kategorien. Die sichtbare Marke blieb unter 32 px hoch, ihre Trefferfläche mindestens 44 px. Bei 320, 390 und 768 px wurden die Abstände über und unter «Gesamten Bestand entfernen» sowie zwischen Speichern, Abbrechen und der Trennlinie zum Löschen im gerenderten Layout gemessen. Die 330 SQL-Prüfungen und 170 Komponententests sind bestanden.

## Zweite mobile Testrunde · 2. Dezember 2026

Anmeldung und Registrierung sind direkt erreichbar. Im Haushalt lassen sich unbenutzte eigene Katalogwerte entfernen. Supermärkte, gemeinsame Reihenfolge und die geschützte Löschung belegter Lagerorte und Kategorien wurden im lokalen Browser mit zwei Konten geprüft. Produktdetails verwenden die kompakte Reservierungsanzeige. Beim Abruf eines bekannten Barcodes auf der bisherigen Preview lieferte die Anfrage ohne Zugangscookie eine Umleitung, mit demselben Gastzugang den Produktnamen. Der optimierte Decoder wurde mit einem Kameratestvideo geprüft. Für die Erkennungsdauer auf realen Verpackungen ist ein erneuter Gerätetest erforderlich.

Der vollständige lokale Browsertest einschliesslich Registrierung, Einladung vor der Anmeldung, manueller Codeeingabe nach der Anmeldung, Reservierungen, Einkauf und Wiederherstellung ist bestanden. Auch SQL-Prüfung, Produktionsbuild, PWA-Browsertest und die geschützte HTTPS-Probe sind bestanden. Am Testalias lieferten `3017620422003` und `0034000470693` echte Namen, der unbekannte Testcode die erwartete Nicht-gefunden-Antwort.

## Testlink zur mobilen Fassung · 2. Dezember 2026

Die geschützte Preview von App-Commit `9c5490e` ist veröffentlicht. Der private Freigabelink führt Testpersonen ohne Vercel-Konto zur zäme-Registrierung. [Aktuelle Testversion und Prüfumfang](USER_TEST_RELEASE.md#aktuelle-testversion)

## Repository und Abnahmeunterlagen · 2. Dezember 2026

Der [Redesignbericht](REDESIGN.md) dokumentiert Umsetzung und Grenzen. Die [Geräte- und Haushaltsabnahme](abnahme/ABNAHME.md) bleibt im Projekt. Historische Messdaten und frühere Übergaben sind über ihre Git-Version verlinkt. Browserprüfungen schreiben ihre Bilder und Messdaten unter `test-results/`. Die GitHub-Datenbankprüfung führt auch `npm run test:browser:mobile` aus.

## Haushalt einrichten · 2. Dezember 2026

Nach dem visuellen Review misst der Browsertest den Abstand vom geöffneten Titel zur ersten Badge-Zeile für Lagerorte und Kategorien. Auf sieben Breiten von 320 bis 768 px beträgt er mindestens 16 px.

Der lokale Reviewzweig unterstützt das Umbenennen durch die Eigentümerrolle, gemeinsame Lagerorte und Kategorien sowie ein frei wählbares Produktsymbol aus 16 Vorlagen. Die Migration ergänzt bestehende Daten, beide Produktformulare und die Vorratsfilter greifen auf die Haushaltsauswahl zu. Zwei angemeldete Browser-Sitzungen und ein Konto aus einem fremden Haushalt decken den gemeinsamen Ablauf und die Haushaltsgrenze ab. Lint, Typecheck, Build, 169 Vitest-Tests, 327 SQL-Prüfungen und der Vergleich der generierten Datenbanktypen waren erfolgreich. Vite meldet weiterhin einen Hauptchunk über 500 kB. Die Geräteabnahme und die weitere Gestaltung bleiben offen. [Redesign und Teststand](REDESIGN.md)

## Mobile Reviewfassung · 2. Dezember 2026

Arbeitszweig `design/mobile-review` ab `acc212a`. Start, Vorrat und Einkauf sind als bedienbare Screens umgesetzt. Der PO hat die Gliederung nach Lagerort mit Datumssortierung innerhalb der Gruppe gewählt. Eine additive Migration ergänzt Produktbeschreibungen und die Urheberschaft neuer Einkaufszeilen. Die Prüfung erfolgte im eigenen lokalen Supabase-Stack. Freigabe der weiteren Gestaltung, Geräteabnahme und Deployment stehen aus. [Redesign und Teststand](REDESIGN.md)

## Manifest auf der geschützten Preview · 2. Dezember 2026

Chromium holte das Manifest ohne das für die Preview benötigte Zugangscookie. Der lokale Browsertest reproduzierte den Fehler und las das Manifest nach der HTML-Korrektur erfolgreich. Das im Konsolenbericht genannte Dialogskript ist Teil der Vercel-Feedbackleiste. Für die neue geschützte Preview ist diese Leiste ausgeschaltet vorgesehen. Der tatsächliche Hosted-Stand und der Link für Anika stehen im [Release-PR](https://github.com/AnikaA13/zaeme-m245/pull/11).

## Geschützte Testversion · 1. Dezember 2026

App-Commit `b91f81c` läuft als geschützte Preview. Registrierung und Passwortwiederherstellung mit Rettungscode sind auf HTTPS bestanden. Anika kann nach Freigabe einen privaten Link für dieselbe Bereitstellung ausstellen. Der Geräte- und Teilnehmernachweis ist offen. [Übergabe](https://github.com/AnikaA13/zaeme-m245/blob/acc212a425a3b7191260dd9ed1e0945939c465be/docs/review/task011c/SITZUNGSUEBERGABE.md)

## Dauerhafter Benutzerzugang · 1. Dezember 2026

Die PO hat für sämtliche zäme-Versionen Benutzername und Passwort gewählt. Beim lesenden Abgleich vor der Umstellung hatte das Hosted-Testprojekt null Konten. Die Mail-Abnahme aus 011C ist für den neuen Stand abgelöst. Geräteprüfungen, Teilnehmerzugang, Meldeweg und Aufbewahrungsentscheid bleiben eigene Freigaben.

## Historischer Abnahmestand 011C vom 28. November

**CODE MERGED, RELEASE BLOCKED.** Die letzte Prüfung bestätigt die interne Auslieferung. Für die Freigabe fehlen Teilnehmerzugang, realer Mailversand, Android-/iPhone-Abnahme und die betrieblichen Entscheide vor den Einladungen. Die PO hat ein Android-Handy. Das iPhone kann für die Prüfung ausgeliehen werden. [Abnahmematrix und Prüfprotokolle](abnahme/ABNAHME.md)

Beim früheren Abschluss 011B war 123d02b ausgeliefert. Die korrigierte Produktfunktion und vier getrennte Sitzungen haben die technische Prüfung auf der geschützten HTTPS-Preview bestanden. E-Mail-Zustellung, physische Geräte und Teilnehmerfreigabe sind offen. [Abschluss mit Messwerten und Gerätenachweis](https://github.com/AnikaA13/zaeme-m245/blob/acc212a425a3b7191260dd9ed1e0945939c465be/docs/review/task011b/RELEASE_ABNAHME.md)

PR #5 und der main-Build sind grün. Die geschützte Preview startet, alle sechs Hosted-Migrationen und die technische Datenisolation sind verifiziert. Der erste HTTPS-Produktabruf scheiterte beim Laden des Moduls. [Abnahmestand](USER_TEST_RELEASE.md)

GitHub hat beim Stand cc7bd29 den Scannerlauf bestanden. Der PWA-Lauf erreichte das erwartete Ereignis beim Workerwechsel nicht. Der Nachtest vergleicht die tatsächlich ausgelieferte zweite Datei und die Identität des aktivierten Controllers.

## Task 011B · Kandidat für den Haushaltstest

009B und 010B enthalten ihre jeweiligen Backend- und Scannergrundlagen. Sie sind zusammen mit der 011A-Vorprüfung auf Basis von PR #4 integriert. Der neue Funktionsstand umfasst Warnfrist, gemeinsamen Einkauf und Vorrat, privilegienarmen Produktabruf, Kamera, Installationssymbole und Offline-Hinweis. [Freigabe, Eintritt und offene Geräteprüfungen](USER_TEST_RELEASE.md) · [Prüfbericht](TEST_REPORT.md)

Die lokalen Datenbank-Upgrades ab Version 00200 und 00400 erhielten die bestehenden Testdaten. Die PO hat die externen Testprojekte benannt. Beide Anbieterzugänge und Projekt-IDs sind administrativ geprüft. Die Hosted-Datenbank ist fachlich leer, sechs Migrationen stehen laut Dry Run aus. Das vorhandene Git-Deployment ist Production. Migration, autorisierte Preview, SMTP-Zustellung und beide physischen Plattformen stehen aus. Die Testzielgruppe wurde nicht einbezogen. Der 1. Dezember ist ein Planungstermin.

## Task 009B · Gemeinsamer Einkauf und Warnfrist

Der separate lokale Integrationsbranch verbindet die abgenommene Vorratsoberfläche aus Task 008 mit dem Einkaufs- und Signalbackend aus 009A. Die Einkaufsliste, der Namensvorschlag aus dem Vorrat und die Warnfrist für den Haushalt sind implementiert. Die lokalen Prüfergebnisse, Messpunkte und Grenzen stehen in der [Übergabe für Task 011B](https://github.com/AnikaA13/zaeme-m245/blob/acc212a425a3b7191260dd9ed1e0945939c465be/REVIEW_HANDOFF.md). Die Releaseintegration bleibt bei Task 011B.

## Task 009A · Lokales Backend für Einkauf und Synchronisation

Der separate Backend-Branch ergänzt Einkauf, transaktionale Haushaltssignale und eine UPDATE-Publikation. Das lokale WebSocket-Szenario verifiziert Mitgliedschaftsentzug mit einem weiterhin gültigen JWT und den Zugriff nach Wiederbeitritt. Task 008 integriert den Vorratsclient unabhängig. Einkauf, Warnfrist-Bedienung und sichtbare Synchronisation auf zwei Geräten folgen in Task 009B. [Prüfbericht](TEST_REPORT.md) · [Integrationsvertrag](TASK_009B_VERTRAG.md)

## Task 010B · Scanner im geschützten Erfassungsablauf

Auf dem lokalen Branch `feature/m6-scanner-integration` führt ein echter Kameratreffer zur Produktprüfung und nach Bestätigung über den vorhandenen RPC in den Vorrat. Der Chromium-Test verwendet synthetisches Video, kontrollierte Anbieterantworten und einen eigenen Supabase-Stack. Die gesonderte Live-Abfrage ist im Review protokolliert. Ein freigegebener HTTPS-Ursprung, beide physischen Geräte und die Erhebung mit Haushalten stehen aus. Die Zusammenführung gehört zu 011B. [Prüfbericht](https://github.com/AnikaA13/zaeme-m245/blob/acc212a425a3b7191260dd9ed1e0945939c465be/REVIEW_HANDOFF.md) · [Messblatt](TASK_010A_GERAETETEST.md)

## Task 010A · isolierter F06-Kern

Der separate Branch `feature/m6-barcode-lookup-core` enthält die optische EAN-13-Erkennung, den Kameralebenszyklus, die abbrechbare Produktabfrage und einen lokalen Prüfstand. Chromium hat die Videofixture zweimal gelesen. Zwei separate Live-Abfragen bestätigten einen Namen und eine unbekannte EAN. Android Chrome und iOS Safari physisch **NOT RUN**. F06 bleibt bis zur Einbindung in F05 und zur Geräteabnahme offen. [Prüfnachweis 010A](TASK_010A_PRUEFBERICHT.md) · [Vertrag für 010B](TASK_010B_VERTRAG.md)

## Task 008 · Vorratsoberfläche

Im authentifizierten Haushalt sind Start, Vorrat, manuelle Erfassung, Bearbeitung, Verbrauch und eigene Reservierungen an die bestehende Datenbank angeschlossen. Einkauf zeigt einen Entwicklungshinweis. Die nächsten fachlichen Schritte sind Einkauf und Synchronisierung in 009 sowie Kamera und Produktsuche in 010. Geräteabnahme und Haushaltstests stehen aus. Umfang, Prüfstand und technische Anschlussstellen sind separat dokumentiert. [Anforderungsmatrix](IMPLEMENTATION_STATUS.md) · [Prüfbericht](TEST_REPORT.md) · [Anschlussvertrag](TASK_008_ANSCHLUSS.md)

## Task 011A · Hosted-Testumgebung blockiert

Die Baseline b229f93 ist mit GitHub abgeglichen. Acht Gast-Routen und der SQL-Vorprüfer wurden lokal geprüft. Ein bestätigter Providerzugang, eine ausgelieferte HTTPS-Preview, gewöhnliche Hosted-API-Sitzungen und der externe E-Mail-Nachweis fehlen. Die Freigabe für Haushaltstests bleibt offen. [Hosted-Testvertrag](HOSTED_TEST_VERTRAG.md)

## Task 007.2 · Freigabeprüfung

Die ersten beiden CI-Läufe bestanden die Frontendprüfungen und die Datenbankschritte bis einschliesslich Typvergleich. Der erste Chromium-Lauf stoppte bei der Registrierung, der zweite nach erfolgreicher Registrierung beim Passwortlink. Die Testeingabe prüft deshalb bei allen drei Auth-Formularen den abgeschlossenen Seitenwechsel. Die GitHub-Ergebnisse gehören zum jeweiligen Commit in [PR #3](https://github.com/AnikaA13/zaeme-m245/pull/3).

## Task 007.1 · integrierter Stand

Auf `integration/m3-auth-inventory` sind die Auth- und Haushaltsoberfläche von 006 und die Vorratsdatenbank von 007 zusammengeführt. Die vier Migrationen gelten unverändert. Für Abnahmeumfang, Prüfbefunde und offene Umgebungstests gilt der [aktuelle Prüfbericht](TEST_REPORT.md). Die nachfolgenden Aufgabenstände dokumentieren ihre jeweiligen historischen Prüfumgebungen.

F03, F05, F07, F10 und F17 benötigen noch die Vorratsoberfläche. F04 Realtime, F06 Kamerascan, F09 Einkauf, F15 physische Installation sowie Hosted SMTP, HTTPS, physische Geräte und Nutzertests bleiben offen. [Übergabe für 008](TASK_008_VERTRAG.md)

## Task 006 · lokale Auth- und Haushaltsoberfläche

Der Branch `feature/m2-auth-households` basiert direkt auf `4936f3f`. Die Anwendung unterstützt Registrierung, E-Mail-Bestätigung, Passwortreset, Profilpflege und den vollständigen Lebenszyklus der Haushaltsmitgliedschaft. Der Browserlauf mit vier getrennten Konten prüfte den Beitritt zu dritt, einen zweiten isolierten Haushalt, Entzug und Auflösung. Die lokale Abnahme gilt für Windows, Chromium und den isolierten Stack. Hosted SMTP, HTTPS-Preview, echte Mobilgeräte und Screenreader bleiben offen. [Prüfbericht](TEST_REPORT.md)

Nach technischem Review kann 007 den Vorrat und die transaktionale Freigabe von Reservationen bei Entfernung und Austritt ergänzen. Bis dahin gilt für F02 nur der geprüfte Haushaltsumfang. F19 zeigt die gespeicherte Warnfrist an.

## Task 005 · lokal verifiziert

Architekturcommit `e766d28`, Implementierung auf `feature/m1-database-foundation`. Frischer Reset und separater Upgrade vom leeren Backend bestanden. Nach geprüfter Loopback-Bindung bestanden 140 pgTAP-Prüfungen, elf fachliche HTTP-Szenarien und der Typvergleich. Die M0-Oberfläche verwendet die RPCs noch nicht. Remote-CI und die späteren Hosting-Prüfungen sind offen.

Nach dem technischen Review umfasst 006 Registrierung, Bestätigung, Sitzung, Passwortwiederherstellung und Haushaltsoberflächen. Parallel können Zwei-Browser-Testfälle, Mail-Rückkehr und Fixtures für 007 vorbereitet werden. [Testbericht](TEST_REPORT.md)

## Task 001

Die technische Grundlage von zäme ist im Repository eingerichtet. Das
Schulprojekt der GBS-Höhle der Löwen richtet sich an Haushalte ab drei
Personen. Die App soll den gemeinsamen Lebensmittelvorrat, Ablaufdaten und
Einkäufe koordinieren.

- React-Startbildschirm in Schweizer Standarddeutsch mit Entwicklungsstatus,
  mobiler Anordnung und zentralen CSS-Tokens.
- Browser-Routing für Startseite und unbekannte Adressen sowie eine
  Fehlergrenze mit Neuladeaktion.
- Strict TypeScript, Vite, ESLint, Prettier, Vitest und React Testing Library
  mit zwei Rauchtests und festgehaltenen Paketversionen.
- Web-App-Manifest, Vercel-SPA-Konfiguration und eine optionale
  Supabase-Umgebungsvorlage mit Platzhaltern.

## Task 002 · Verifikation vom 25. November 2026

Task 002 wurde auf `main` bei `230f829` geprüft. Zu diesem Zeitpunkt lag
die M0-Grundlage einschliesslich Sperrdatei und Workflow im Arbeitsverzeichnis.

Geprüft unter Windows mit Node.js 24.14.1 und npm 11.21.3.

| Prüfung                          | Ergebnis                                                             |
| -------------------------------- | -------------------------------------------------------------------- |
| `npm ci`                         | Erfolgreich mit Registry-Zugriff nach Beenden des alten Prüfservers. |
| `npm ls --depth=0`               | Erfolgreich, installierte Direktabhängigkeiten aufgelistet.          |
| `npm run lint`                   | Erfolgreich, ohne Warnungen.                                         |
| `npm run typecheck`              | Erfolgreich.                                                         |
| `npm run format:check`           | Erfolgreich.                                                         |
| `npm run test`                   | In der Sandbox `spawn EPERM`. Ausserhalb bestanden 3 von 3 Tests.    |
| `npm run test -- --pool=threads` | In der Sandbox bestanden 3 von 3 Tests.                              |
| `npm run build`                  | Erfolgreich, Produktionsdateien in `dist/`.                          |
| `git diff --check`               | Erfolgreich für die versionierte Arbeitskopie.                       |

Der erste Versuch mit `npm ci` scheiterte mit `EPERM` beim Löschen einer
nativen Rolldown-Datei. Nach dem Beenden des noch laufenden Prüfservers
gelang die Neuinstallation mit Freigabe ausserhalb der Sandbox. npm meldete
für ESLint 9.39.5 das Supportende.

Der Vitest-Standardpool startet einen Kindprozess. Die Windows-Sandbox
blockierte den Start vor Ausführung der Tests. Derselbe Befehl beendete sich
ausserhalb der Sandbox mit Exit 0. Die Testkonfiguration bleibt unverändert.
Der Thread-Pool ist eine lokale Alternative bei derselben Sandbox-Meldung.
[Vitest-Dokumentation zu Worker-Pools](https://vitest.dev/config/pool)

### Anwendung und Browser

- Die lokale Produktionsvorschau zeigte in Chrome die Startseite und die
  direkt aufgerufene Fehlroute bei 320 px und im Desktopfenster. Mit Tab
  war der Fokusrahmen am Rückkehrlink sichtbar. Die Eingabetaste öffnete
  die Startseite.
- Die Produktionsvorschau lieferte für beide Routen den HTML-Einstieg mit
  HTTP 200. Das Manifest war abrufbar und enthielt `de-CH` und `standalone`.
- Ein gezielt ausgelöster Renderfehler zeigte im Komponententest die
  Fehleransicht und die Neuladeschaltfläche. In einem separaten lokalen
  Browserlauf wurde der Fehler einmalig über den Entwicklungsserver
  injiziert. «Seite neu laden» stellte die Startseite wieder her.
- Ein fehlendes Wurzelelement, Fehler in Ereignishandlern und asynchrone
  Fehler ausserhalb des Komponentenbaums fallen ausserhalb der Fehlergrenze.
  Der Hinweis bei ausgeschaltetem JavaScript ist im HTML vorhanden und
  wurde nicht separat im Browser getestet.

### CI und Konfiguration

Der neue GitHub-Actions-Workflow sieht `npm ci`, Lint, Typprüfung,
Formatprüfung, Standardtests und Build unter Node.js 24 auf Ubuntu vor.
Die Sperrdatei passt zu `package.json` und enthält die entsprechenden
nativen Linux-Pakete für Rolldown und Lightning CSS.
Der Workflow setzt keine Supabase- oder
Vercel-Zugangsdaten voraus.

`.env.example` enthält zwei öffentliche Platzhalter. Die Ignore-Regeln
decken lokale Umgebungsdateien, Abhängigkeiten, Builds, Caches und
Testartefakte ab. Die geprüften Projektdateien enthielten keine Hinweise
auf Anmeldedaten, privilegierte Schlüssel oder personenbezogene Testdaten.

## Task 003 · Veröffentlichung der M0-Grundlage

Die geprüfte M0-Grundlage mit Sperrdatei und Workflow gehört auf den
Release-Zweig `chore/m0-application-foundation`. Der erste entfernte
CI-Lauf ist über den zugehörigen Pull Request zu prüfen.

## Offene Punkte

- Der HTML-Prototyp und das Originallogo fehlen im Checkout. Die Startseite
  verwendet provisorische Markenfarben und einen Schriftzug. Chromes
  automatische Anfrage nach `favicon.ico` ergab HTTP 404.
- Die PWA-Grundlage besteht aus dem Web-App-Manifest. App-Symbole, Service
  Worker und Offlinebetrieb fehlen. Die Installierbarkeit ist unbestätigt.
- Die Vercel-Konfiguration wurde lokal vorbereitet. Ein Vercel-Deployment
  steht aus. Nach dem Deployment die unbekannte Adresse direkt öffnen und den
  Abruf des Manifests prüfen.
- Die Projektgruppe prüft die vorhandene MVP-Spezifikation abschliessend.
  Die finale UX-Spezifikation ist ausstehend.

M0 ist aus lokaler technischer Sicht zur Freigabe bereit. Der empfohlene
nächste Meilenstein nach der Freigabe ist M1 mit Authentifizierung,
Haushaltsmitgliedschaft und überprüfter Datenisolation per RLS.

## Task 004 · Spezifikation und Architekturreview

PR #1 ist mit 690c769 auf main gemergt. Zweiter Elternteil ist der geprüfte M0-Stand a7ca126; beide Commits haben denselben Dateibaum. Sechs erfolgreiche CI-Prüfungen und drei bestandene M0-Tests sind aus der Release-Übergabe bekannt. Die vorhandene Foundation umfasst weiterhin Startansicht, Routing, Fehlergrenze und Manifest.

Die PO-Entscheide vom 25.11. einschliesslich fünf Navigationseinträgen sind in MVP, UX und Handoff abgeglichen. Die Gruppe prüft die Spezifikation noch. [Umsetzungsstatus](IMPLEMENTATION_STATUS.md) und [Umsetzungsplan](IMPLEMENTATION_PLAN.md) führen die Architektur zur Prüfung. Auth, Datenbank, RLS, Realtime, Kamera, Lookup, gemeinsame Liste und PWA-Installation sind geplant. Es gibt noch keine Produkt- oder Geräteabnahme.

Im Checkout fehlt die Originalmarke als einsetzbares Asset. Unter `~/Downloads/Hoehle-der-Loewen-final (1)/Hoehle-der-Loewen/Prototyp/zaeme_mobile.html` wurde der historische Quelltext mit eingebettetem SVG, simuliertem Scan und localStorage geprüft. Die lokale OneDrive-Kopie war bytegleich. Die Aufgabenstellung V2026-02 lag unter Downloads vor. Testprotokolle wurden in diesem Task nicht neu ausgewertet. Docker-Client vorhanden, Engine nicht erreichbar, Supabase CLI im PATH nicht gefunden. Der nächste Umsetzungsschritt setzt Architekturreview und eine isolierte Testumgebung voraus.

### Tatsächliche Prüfung der Review-Arbeitskopie

Formatprüfung, ESLint, Typprüfung und Produktionsbuild erfolgreich. Der Standardaufruf von Vitest endete vor Testbeginn mit spawn EPERM. Im dokumentierten Thread-Pool bestanden alle drei bestehenden M0-Tests. Diese Läufe prüfen die vorhandene Anwendungshülle. Die Fachverträge wurden ausschliesslich als Dokumentation geprüft.

## Task 007 · Gemeinsamer Vorrat und Reservierungen

Auf dem M1-Merge `0fb8398` sind zwei weitere Migrationen lokal installiert und geprüft. Mehrere Mitglieder können dieselbe Charge lesen, eigene Mengen reservieren und freie oder selbst reservierte Mengen verbrauchen. Ein explizit bestätigter Vollverbrauch ist an die angezeigte Menge, Einheit und Version gebunden. Austritt und Entfernung geben betroffene Reservierungen im selben Commit frei. Bestand und Quittung bleiben bei Abbruch konsistent.

Der technische Teilstand für F02/F03/F05/F07/F10/F17 ist lokal mit PostgreSQL, GoTrue und PostgREST belegt. Die Abnahmen der Oberfläche, Synchronisierung zwischen Geräten, Hosting und Nutzertests einschliesslich G01–G08 stehen aus. Task 006 bleibt ein separater Integrationsstand. Task 008 kann den [Schreibvertrag](RPC_SPEC.md) und den [Lesevertrag](DATABASE_SPEC.md) verwenden. [Nachweismatrix](IMPLEMENTATION_STATUS.md) · [Testbericht](TEST_REPORT.md)
