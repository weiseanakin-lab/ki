# Tauben-Simulator (Roblox)

Vollständiges Roblox-Spiel: Futter werfen, Tauben sammeln, Gehege ausrüsten, trainieren und 20 Welten im langen Gang erreichen.

## In Roblox Studio starten (Rojo)

1. [Rojo](https://rojo.space/) installieren und das Plugin in Roblox Studio aktivieren.
2. In Studio ein neues Projekt mit **Baseplate** (oder leerer Welt) öffnen.
3. In Rojo: `Connect` → Ordner `tauben-simulator` auswählen → `default.project.json` → synchronisieren.
4. Spiel starten. Der Server baut Insel, Gehege, Gang und alle Systeme zur Laufzeit.

Alternativ ohne Rojo: Ordnerstruktur aus `src/` in Studio nachbauen und die `.lua`-Dateien per Copy/Paste in die passenden Container kopieren (`Config.lua` = ModuleScript, `*.server.lua` = Script, `*.client.lua` = LocalScript).

## Struktur

```
tauben-simulator/
  default.project.json          Rojo-Projektdatei
  src/
    ReplicatedStorage/Shared/
      Config.lua                20 Welten, 24 Futtersorten, Seltenheiten, Training, Aufgaben
    ServerScriptService/Server/
      Bootstrap.server.lua      Startpunkt
      Systems.lua               Remotes + gesamte Spiellogik (serverseitig validiert)
      Data.lua                  DataStore Speichern/Laden
      WorldGenerator.lua        Spieler-Insel + langer Gang (20 Welten) + Prompts
      PigeonFactory.lua         blockige Tauben mit Lauf/Idle/Picken/Flattern
    StarterGui/GameGui/
      UIClient.client.lua       HUD, Shop, Index, Inventar, Aufgaben, Einstellungen,
                                Wurf-Timing, Training-Animation, Einsammel-Popup
```

## Spielwerte

- **Training:** Kosten und Stärkegewinn verdoppeln sich pro Stufe (40/80/160 … Münzen, +2/+4/+8 … Stärke).
- **Futtersorten:** 24 Sorten; Normale Körner kostenlos, danach Preis ×3 pro Sorte (120, 360, 1.080 …). Jede Sorte wird durch Erreichen einer Welt freigeschaltet.
- **Wurf:** Timing-Leiste 0–20; Bonus bis +20 % Wurfweite. Weite skaliert mit Stärke (`10 + √Stärke · 6`).
- **Tauben:** 7 Seltenheiten (Common–Secret), 3 Varianten (Normal/Gold/Diamant mit CPS-Multiplikator). CPS fließen sekündlich in den Münzstand.
- **Speichern:** DataStore `PigeonSimulator_v1`, automatisches Speichern beim Verlassen und Server-Shutdown.

## Hinweise

- Musik/Sound-Einstellungen wirken, wenn du Sounds mit den Namen `PigeonMusic` und `PigeonSFX` in `ReplicatedStorage` legst.
- Alle wichtigen Aktionen (Kaufen, Trainieren, Werfen, Einsammeln, Ausrüsten) werden serverseitig geprüft.
- Multiplayer: jeder Spieler erhält eine eigene Insel mit vier Gehegen; der lange Gang ist gemeinsam.
