# Pip & Pop — Die verrückte Kirmes

Ein originaler, abhängigkeitsfreier 2D-Run-and-Gun im Vintage-Cartoon-Stil. Das Spiel läuft als HTML5-Canvas-Webseite und verwendet prozedurale Grafik, Animationen, Jazz-Musik und Soundeffekte.

## Starten

```bash
npm start
```

Danach `http://127.0.0.1:8080` im Browser öffnen. Es ist kein Build und keine Installation externer Pakete nötig.

## Tests

```bash
npm test
```

## Inhalt

- Fünf miteinander verknüpfte Auftritte: zwei Run-and-Gun-Level, zwei Bosskämpfe und ein Flugzeug-Bosslevel
- Pip und Pop mit eigenen Animationen sowie optionalem lokalem Koop
- Laufen, Springen, freischaltbarer Doppelsprung, Ducken, Zielen, Ausweichen und Waffenaustausch
- Fünf Waffen: Kernschuss, Streufeuer, Sucherrakete, Knallkern und Nahschuss
- Pinkfarbene Projektile parieren, Superenergie aufladen und radiale Superangriffe einsetzen
- Fünf Gegnerarten mit eigenen Bewegungen und Angriffen
- Bosskämpfe mit Einführungsphase, Phasenwechsel, eigenen Mustern und Niederlageanimationen
- Weltkarte, Münzen, Waffenfreischaltungen, Schwierigkeitsgrade und lokaler Speicherstand
- Hauptmenü, Levelauswahl, Ausrüstung, Einstellungen, Pause-, Sieg- und Niederlagebildschirm

## Steuerung

| Aktion | Pip / Spieler 1 | Pop / Spieler 2 |
| --- | --- | --- |
| Laufen / Zielen | A, D, W, S | Pfeiltasten |
| Springen | Leertaste | Rechte Shift-Taste |
| Schießen | F | / |
| Ausweichen | G | . |
| Parieren in der Luft | H | , |
| Superangriff | R | M |
| Waffe wechseln | Q | N |
| Pause | Escape | Escape |

Parieren erfordert einen Sprung und das Parieren in der Luft. Pinkfarbene Projektile werden zurückgeschlagen und laden den Superbalken auf.

## Projektstruktur

- `index.html` und `styles.css`: Webseite und Menüoberfläche
- `src/game.js`: Physik, Kampf, Gegner, Bosse und Levelablauf
- `src/renderer.js`: prozedurale Cartoon-Grafik und Animationen
- `src/audio.js`: WebAudio-Musik und Soundeffekte
- `src/data.js`: Levels, Waffen, Gegner und Schwierigkeitsgrade
- `src/logic.js`: Speicherstand und Fortschritt
- `tests/`: Unit- und Spielsmoke-Tests

Alle Figuren, Welten, Bossnamen und musikalischen Muster sind eigene Entwürfe. Es werden keine Cuphead-Assets oder anderen externen Spielinhalte verwendet.
