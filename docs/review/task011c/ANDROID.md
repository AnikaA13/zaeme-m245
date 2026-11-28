# Android · Geräteabnahme für zäme 0.1.0

**NOT RUN.** 0 durchgeführte Versuche, keine Trefferquote, n=0 auswertbare Zeiten, Median offen. Eintrag durch die Person am physischen Gerät. Das ursprüngliche [TT05-Blatt](../../TASK_010A_GERAETETEST.md) ist die Grundlage.

| Merkmal                                         | Tatsächlicher Wert |
| ----------------------------------------------- | ------------------ |
| Prüfperson (Kürzel), Start/Ende mit Zeitzone    |                    |
| Modell, Android-Version, Android Chrome-Version |                    |
| HTTPS-Ursprung, Deployment-ID, App-Commit       |                    |
| Netz, Signalstärke, Beleuchtung                 |                    |
| Frühere Installation, Berechtigungszustand      |                    |

## Bedienung und Installation

Je Zeile Status, Uhrzeit und konkrete Beobachtung eintragen. Beim ersten Schritt ein frisches Browserprofil ohne Vercel-Zugang verwenden. Die persönliche Sitzung bleibt getrennt. Bei einem blockierten Einstieg hier anhalten. Nur synthetische Haushaltsdaten verwenden.

| Handlung                                                                                                                                                             | Erwartete Beobachtung                                                                                                                          | Status / Zeit / tatsächliches Ergebnis |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| Teilnehmeradresse in Android Chrome öffnen, mit Geräte-Testkonto anmelden                                                                                            | zäme erscheint direkt, Start und Vorrat laden                                                                                                  | NOT RUN                                |
| Start, Vorrat, Hinzufügen, Einkauf, Haushalt besuchen; Artikel manuell erfassen                                                                                      | Alle fünf Ziele erreichbar, genau eine Charge mit richtigem Inhalt                                                                             | NOT RUN                                |
| In Chrome das Menü öffnen und «App installieren» bzw. «Zum Startbildschirm hinzufügen» wählen. Beobachtete Menübezeichnung eintragen.                                | App heisst zäme und zeigt das Originalzeichen                                                                                                  | NOT RUN                                |
| Browser schliessen, über App-Symbol starten, App schliessen und erneut starten                                                                                       | Eigenes App-Fenster; Zustand der Sitzung beim ersten und beim nächsten Start jeweils notieren. Falls Anmeldung verlangt wird, separat erfassen | NOT RUN                                |
| Scanner in normalem Browser und in installierter App getrennt öffnen                                                                                                 | Kamera erst nach Start, Berechtigungsdialog, Rückkamera per Abdecken bestätigen, Vorschau sichtbar                                             | NOT RUN                                |
| Verpackung scannen, Vorschlag prüfen und explizit speichern; unbekanntes Produkt manuell benennen                                                                    | Vor Bestätigung kein Vorratseintrag, anschliessend genau eine beabsichtigte Charge                                                             | NOT RUN                                |
| Bewilligung verweigern, laufende Kamera abbrechen, zurück navigieren                                                                                                 | Meldung verständlich, manuelle Erfassung möglich, Geräteindikator erlischt, zweite Kamera-App kann übernehmen                                  | NOT RUN                                |
| Bei laufender Kamera sperren, in Hintergrund wechseln und zurückkehren                                                                                               | Kamera freigegeben, kein unerwarteter Neustart                                                                                                 | NOT RUN                                |
| Zweites Gerät ändert den Bestand; Flugmodus ein-/ausschalten                                                                                                         | Offline-Hinweis, nach Wiederverbindung aktueller berechtigter Stand. Zeiten im [Sync-Blatt](GERAETE_SYNC.md) eintragen                         | NOT RUN                                |
| Ausloggen, zurück navigieren, App erneut öffnen                                                                                                                      | Private Haushaltsansichten bleiben geschlossen                                                                                                 | NOT RUN                                |
| Bei vorhandener bekannter Vorversion sicheren App-Wechsel prüfen                                                                                                     | Neuer Stand nach vereinbartem Update sichtbar, keine alten privaten Ansichten. Ohne Vorversion Grund eintragen                                 | NOT RUN                                |
| TalkBack einschalten; Navigation, Produktfelder, Hauptaktion, Validierungsfehler, Verbrauchsbestätigung und Reservation vorlesen lassen; vergrösserte Schrift prüfen | Elemente unterscheidbar und erreichbar, Fokus und Rückmeldungen verständlich                                                                   | NOT RUN                                |

## Physische Barcodeversuche

Vor dem ersten Scan dieselben 20 Verpackungen für beide Geräte nummerieren und Artikel sowie alle 13 gedruckten Ziffern eintragen. Mindestens ein Code mit führender Null, falls verfügbar. Eine fehlende Packung ausdrücklich vermerken. Start und zentrale Erfassung abwechseln. Uhr bei der ersten Scanaktion starten. Maximal 15 Sekunden dekodieren. Ende beim bestätigten Speichern. Fehler, Abbruch und manuellen Ersatzweg separat messen. Zwischen externen Abfragen aller Geräte am gemeinsamen Anschluss mindestens fünf Sekunden warten. Bei HTTP 429 pausieren und Retry-After beachten. Nur einen tatsächlichen, passenden OFF-Namen als Treffer zählen.

| Nr. | Packung / gedruckte EAN | Decode / richtig? | Lookup / Name passt? | Vorschau / Objektiv | Korrektur / manueller Weg und Zeit | Sekunden bis Decode / bestätigtes Speichern | Genau eine Charge? / Kamera frei? |
| --- | ----------------------- | ----------------- | -------------------- | ------------------- | ---------------------------------- | ------------------------------------------- | --------------------------------- |
| 1   |                         |                   |                      |                     |                                    |                                             |                                   |
| 2   |                         |                   |                      |                     |                                    |                                             |                                   |
| 3   |                         |                   |                      |                     |                                    |                                             |                                   |
| 4   |                         |                   |                      |                     |                                    |                                             |                                   |
| 5   |                         |                   |                      |                     |                                    |                                             |                                   |
| 6   |                         |                   |                      |                     |                                    |                                             |                                   |
| 7   |                         |                   |                      |                     |                                    |                                             |                                   |
| 8   |                         |                   |                      |                     |                                    |                                             |                                   |
| 9   |                         |                   |                      |                     |                                    |                                             |                                   |
| 10  |                         |                   |                      |                     |                                    |                                             |                                   |
| 11  |                         |                   |                      |                     |                                    |                                             |                                   |
| 12  |                         |                   |                      |                     |                                    |                                             |                                   |
| 13  |                         |                   |                      |                     |                                    |                                             |                                   |
| 14  |                         |                   |                      |                     |                                    |                                             |                                   |
| 15  |                         |                   |                      |                     |                                    |                                             |                                   |
| 16  |                         |                   |                      |                     |                                    |                                             |                                   |
| 17  |                         |                   |                      |                     |                                    |                                             |                                   |
| 18  |                         |                   |                      |                     |                                    |                                             |                                   |
| 19  |                         |                   |                      |                     |                                    |                                             |                                   |
| 20  |                         |                   |                      |                     |                                    |                                             |                                   |

Korrekt dekodiert ____ / 20 (Ziel ≥18). Passende Namen ____ / 20 (Ziel ≥14). Alle 20 Versuche einschliesslich Fehlschlägen zählen. Vollständige Zeiten für korrekt erkannte bekannte Artikel sortieren, mittleren Wert bzw. Mittel der beiden mittleren Werte bilden. Anzahl gültiger Zeiten ____, Median ____ s (Ziel ≤20 s). Abbrüche ____, manuelle Ersatzwege ____. Keine Kamerabilder, Anmelde- oder Einladungsdaten beilegen.

## Weitere Beobachtungen je Gerät

| Handlung                                                                                             | Erwartung                                                                                       | Beobachtung |
| ---------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ----------- |
| Berechtigung zurücksetzen, Start, Erlaubnis verweigern                                               | Verständliche Meldung, manuelle Eingabe möglich, kein erneuter Dialog ohne Klick                |             |
| Nach Start vor Antwort abbrechen, dann erlauben, sofern das System den Abbruch zulässt               | Verspätete Tracks enden, Ansicht bleibt geschlossen                                             |             |
| Abbrechen bei laufendem Video, zurück navigieren, anderen Tab öffnen, Gerät sperren und zurückkehren | Kameraindikator erlischt, Kamera-App kann übernehmen, kein automatischer Neustart               |             |
| Unbekanntes Produkt, unterbrochenes Netz, Wechsel zu «Manuell erfassen» während Lookup               | Gültige EAN bleibt editierbar, verspätete Antwort überschreibt keine Eingabe                    |             |
| Zweites Mal starten, Produktnamen korrigieren                                                        | Ein Treffer pro Start, Kamera danach frei, Daten erst nach Bestätigung im integrierten Formular |             |
| Beim vereinbarten Entzugstest die Mitgliedschaft im Scanner beenden                                  | Kamera endet, kein verspäteter Produktvorschlag im nächsten Konto                               |             |

Nur Barcode, Ergebnis und technische Beobachtungen protokollieren. Keine Bilder, Videos, Konten oder Sitzungsdaten beilegen.
