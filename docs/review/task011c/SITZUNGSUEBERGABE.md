# Sitzungsübergabe · Geschützter Haushaltstest

Stand der technischen Prüfung am 1. Dezember 2026, Zeiten in der Zeitzone Europe/Zurich. Die Anleitung für Testpersonen und die Vercel-Schritte für Anika stehen in der [README](../../../README.md).

## Welcher Stand läuft?

- Repository `AnikaA13/zaeme-m245`, Version 0.1.0. PR #9 hat den dauerhaften Wechsel auf Benutzername, Passwort und Einmal-Rettungscode integriert. Der Deployment-Commit ist `b91f81c788bad32fb960165471cb736c8d437e53`, der getestete Git-Baum `613d7e0832a210ef4eaf20b675fac6c93147c53c`. Spätere Änderungen an der Anleitung erfordern kein neues Deployment. [Merge und Prüfungen](https://github.com/AnikaA13/zaeme-m245/pull/9)
- Vercel-Team `team_tg8GVUUZuGvxM834vJPf0DJG`, Projekt `prj_zOBuG3OC2Bin9crch9YhLLRurWKw`, geschützte Preview `dpl_5QFdBQj9mQX8XbHbengn69dA4iJx`. Die Anbieterabfrage meldete READY. Der direkte HTTPS-Aufruf ohne Freigabelink ergab HTTP 302 zur Vercel-Anmeldung. [Deployment für Anika](https://vercel.com/zaeme1/zaeme-m245/5QFdBQj9mQX8XbHbengn69dA4iJx)
- Supabase-Organisation `zaeme`, Projekt `zaeme-m245`, Referenz `rfvtspjxtaetytwbqaqd`, Region London. Am 1. Dezember um 20:05 waren sieben Migrationen eingespielt, darunter `20261201000100_username_accounts.sql`. Alle zwölf geprüften Tabellen hatten RLS. Die öffentliche Anwendung hatte keine direkten Tabellen- oder Spaltenschreibrechte. Die Kontofunktion verwendet einen auf den Preview-Server beschränkten Schlüssel.

## Was wurde geprüft?

[Zeitgestempelte Nachweise für Preview, Kontoprüfung und Bereinigung](kontopruefung.json)

| Prüfung                                        | Beobachtung                                                                                                                                                                                                                                                                                                                                           |
| ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Automatisierte Regression für den Kontowechsel | 166 Unit-Tests, 324 pgTAP-Prüfungen, 22 API-Tests, 6 Einkaufstests, 1 Realtime-Test, 41 kombinierte Browsergruppen und separater PWA-Lauf bestanden. [Anwendungs-CI](https://github.com/AnikaA13/zaeme-m245/actions/runs/46721161014) · [Datenbank-CI](https://github.com/AnikaA13/zaeme-m245/actions/runs/46721161013)                               |
| Geschützte HTTPS-Preview, 20:12                | Zwei synthetische Konten über die Oberfläche registriert und Profile eingerichtet. Passwort mit Rettungscode geändert. Erneute Verwendung des verbrauchten Codes und Anmeldung mit dem alten Passwort abgewiesen. Das neue Passwort funktionierte in einer frischen Sitzung. In den geladenen App-Skripten wurde der Server-Schlüssel nicht gefunden. |
| Bereinigung, 20:13                             | Beide synthetischen Konten entfernt. Kontrollzählung ergab null Auth-Konten, Profile und Rettungscode-Datensätze. Der kurzlebige interne Freigabelink war widerrufen.                                                                                                                                                                                 |
| Gemeinsamer Haushalt                           | Der frühere Hosted-Lauf mit vier getrennten Browsersitzungen prüfte unter anderem Beitritt, Vorrat, Einkauf, Reservationen und Isolation. Er gehört zum damaligen App-Stand. [011B-Protokoll mit Messwerten](../task011b/RELEASE_ABNAHME.md)                                                                                                          |
| Neuer Einstieg für die Gruppe                  | Die Namen der Schaltflächen in der README wurden an der Oberfläche im Quellcode geprüft. Ein Einstieg über einen von Anika für die Gruppe ausgestellten Link und Beobachtungen auf echten Telefonen stehen aus.                                                                                                                                       |

## Was bleibt für Anika und den nächsten Chat?

1. Anika kann die geprüfte Preview gemäss README privat teilen. Den Link vor der Weitergabe in einem frischen Browser ohne Vercel-Anmeldung prüfen. Keine automatische Umstellung auf Production und kein Versand von Test-E-Mails erforderlich.
2. Das vorhandene Android-Gerät für Installation, Standalone-Anmeldung, Kamera, manuelle Erfassung, Kamera-Freigabe und Wiederverbindung prüfen. Für iPhone Safari fehlt bisher ein reales Gerät. Für die Abnahme sind auf beiden Plattformen dieselben 20 Packungen sowie eine Synchronisationsmessung zwischen zwei Geräten vorgesehen. Es gibt noch keine physischen Scanquoten, Medianzeiten oder Messwerte. TalkBack und VoiceOver sind ebenfalls offen. [Android-Bogen](ANDROID.md) · [iPhone-Bogen](IPHONE.md)
3. Vor dem Einladen den privaten Fehlermeldeweg, die Aufbewahrung und das Löschdatum festlegen, die Open-Food-Facts-Nutzungsmeldung klären und die Teilnehmerfreigabe einholen. Es wurden keine Teilnehmenden eingeladen und keine Nutzungsbeobachtungen erhoben.

**CODE MERGED, RELEASE BLOCKED.** Der technische Kontotest auf der geschützten Version ist bestanden. Der Testlink für die Gruppe, die physischen Abnahmen und die ausstehenden Entscheide sind durch die README allein nicht nachgewiesen.
