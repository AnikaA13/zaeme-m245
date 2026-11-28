# Synchronisation zwischen den Geräten

**NOT RUN.** Keine physischen Messwerte vorhanden. Geräte, Betriebssysteme und Browser aus den beiden Geräteblättern übernehmen. Datum/Uhrzeit mit Zeitzone ____, Netz und Signal ____, App-Commit ____, Ursprung ____, Kürzel ____.

Ein Gerät als A (Leitung) und eines als B (Mitglied) am gleichen synthetischen Haushalt anmelden. Optional C am Desktop. Für jede Mutation die bestätigte Änderung auf dem Sender und die erste sichtbare Änderung auf dem Empfänger mit gemeinsamer Stoppuhr messen. Start beim bestätigten Abschluss, Stopp bei sichtbarer Änderung ohne Neuladen. Bei getrennten Uhren Zeitabgleich dokumentieren. Nach Möglichkeit die Richtung wechseln. Bei instabilem Netz Befund und Wiederholung getrennt eintragen.

| Aktion                                           | Von → an | Bestätigung / sichtbar (Uhrzeit) | Differenz ms | Erwartung                                                 | Beobachtung |
| ------------------------------------------------ | -------- | -------------------------------- | ------------ | --------------------------------------------------------- | ----------- |
| Charge manuell anlegen                           |          |                                  |              | Neue Charge, ≤3000 ms                                     |             |
| Teilmenge verbrauchen                            |          |                                  |              | Richtige Restmenge, ≤3000 ms                              |             |
| Reservation anlegen                              |          |                                  |              | Verfügbarkeit sinkt, ≤3000 ms                             |             |
| Reservation freigeben                            |          |                                  |              | Verfügbarkeit steigt, ≤3000 ms                            |             |
| Einkauf hinzufügen                               |          |                                  |              | Eintrag sichtbar, ≤3000 ms                                |             |
| Eintrag abhaken                                  |          |                                  |              | Status übernommen, ≤3000 ms                               |             |
| Häkchen entfernen                                |          |                                  |              | Wieder offen, ≤3000 ms                                    |             |
| Warnfrist ändern                                 |          |                                  |              | Ablaufklassifikation aktualisiert, ≤3000 ms               |             |
| B offline, A mutiert, B verbindet erneut         |          |                                  |              | Offline-Hinweis, danach korrekter Bestand                 |             |
| A entfernt B, B versucht Vorrat erneut zu öffnen |          |                                  |              | Keine weitere private Ansicht, Reservierungen freigegeben |             |

Die Messwerte des Desktop-Laufs stehen in der [Abnahmematrix](ABNAHME.md). Nach Abschluss nur die für diese Sitzung eindeutig identifizierten Testkonten und Testhaushalte bereinigen. Resultat, Zeitpunkt und Restbestand ohne Identifikatoren protokollieren.
