# Wunschbaum: Bau-Paket für Claude Code (Stand 1. Dezember 2026, Spec v1.2)

Alles in diesem Ordner gehört **flach in die oberste Ebene** deines neuen GitHub-Repos `wunschbaum`. Der Ordner `reference/` kommt als Ganzes mit.

1. **GitHub:** Lege das Repo `wunschbaum` an und lade alle Dateien und den Ordner `reference/` hoch.
2. **Wunschliste:** `wishes.csv` enthält die echten 41 Wünsche vom Friedensdorf auf Deutsch und Englisch. Claude Code übernimmt sie wortgleich.
3. **Netlify:** Im Netlify-Dashboard „Add new site → Import from GitHub“ wählen und das Repo verbinden.
4. **Resend:** Lege ein kostenloses Konto an, füge greenfriend.org hinzu und trag die angezeigten DNS-Einträge bei Wix ein. Das ist nicht dringend, die Seite geht auch ohne E-Mail live. Mit Resend kommen die Bestätigungs-E-Mail an Spender und die Info an dich, wenn jemand einen Wunsch wieder freigibt.
5. **Claude Code:** Öffne das Repo in Claude Code und schreib „Lies CLAUDE.md und starte“. Bevor Claude Code die Datenbank anlegt, fragt es dich nach dem Projektnamen (anika-wunschbaum).
6. **Nach der ersten Sitzung:** In Netlify unter Extensions → Supabase → Install den Schritt „Connect“ ausführen und das Projekt auswählen. Danach die Variablen aus PROGRESS.md von Hand ergänzen und neu deployen.

Verbindlich für Aussehen, Texte und Abläufe sind `reference/prototype.html` und die Screenshots in `reference/screenshots/`. Den Paketaufkleber zeigt `reference/label-example-DE.pdf`. Zum Ansehen öffnest du den Ordner `reference` mit `npx serve`, damit die Musik lädt.

Bis Weihnachten brauchst du kein eigenes Admin-Tool. Reservierungen, Spender und freigegebene Wünsche siehst du im Supabase-Dashboard (Tabellen `reservations` und `releases`). Das Organisator-Tool (Tool B) kommt später.

Noch mit dem Friedensdorf klären: Werden Pakete mit „Wishing Tree 2026“ an der Sammelstelle Lanterstraße 21, 46539 Dinslaken bis zum 22. Dezember angenommen?
