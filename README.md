# Schlüssellabor Physik

Die Schlüsselexperimente des Grundkurses Physik (Kernlehrplan NRW, gymnasiale Oberstufe) als virtuelle Versuchsaufbauten.
Live: https://dm-pkg.de/schluessellabor/

Durchführbar: Federpendel, Wellenwanne, Fadenstrahlrohr, Doppelspalt, Gitter, Millikan-Versuch, Zyklotron (Modellexperiment), Photoeffekt, Elektronen-Doppelspalt, Kondensator, Leiterschaukel, Leiterschleife, Transformator, Freileitung (Modellexperiment), Oszilloskop, Generator, Thomson-Ring, Röntgenspektren, Geiger-Müller-Zählrohr, Flammenfärbung, Linienspektren (H, He, Na, Hg, unbekannte Lampe X), Franck-Hertz-Versuch (Hg und Ne), Sonnenspektrum mit Fraunhoferlinien und Absorptionsexperimente (Natriumflamme, ionisierende Strahlung). Jeder Versuch hat einen 2D- und einen 3D-Aufbau sowie eine Modellansicht (Feldlinien, Elektronen, Photonen, Kräfte, Energie).

## Aufbau

- `index.html`, `css/style.css` – Rahmen
- `js/registry.js` – Liste aller Versuche (Status `bereit` schaltet einen Versuch frei)
- `js/app.js` – Startseite, Routing (`#<id>`), Reiter, Protokoll als PDF
- `js/kern.js` – je Versuch Leitfrage, Kern und Art der Auswertung (beobachten, Bilder auswerten, messen)
- `js/lib/beobachten.js` – Beobachtungsreihe (vermuten, durchführen, Merksatz), Zuordnungsaufgaben; `js/lib/foto.js` – Fotos der Bühne, Bildsammlung mit Notizen, Lineal
- `js/lib/` – Bausteine: 3D-Labor mit Modell-Bausteinen (Pfeile, Beschriftungen, Leuchtpunkte), Umschalter 2D/3D und Real/Modell (`views.js`), Diagramm, Ausgleichsrechnung, CSV, Bedienelemente
- `js/lib/bild.js` – Bildaufbau der 3D-Ansichten: Laborraum, Tischspiegelung, weiche Schatten, Umgebungsverdeckung; drei Grafikstufen (`?qualitaet=0|1|2`, sonst automatisch)
- `js/lib/geraete.js` – Laborgeräte (Stativ, Spule, Oszilloskop, Multimeter, Flamme …), `js/lib/tief.js` – echte Indizes für U_A, P_ein …
- `js/lib/brille.js` – erkennt die VR-Brille und wählt die Grafikstufe (`?vrstufe=0–3` legt sie fest)
- `js/lib/vr.js` – VR-Ansicht (WebXR): Hände, Greifen, Bedientafeln links und rechts, Gehen; `vr-hand.js` Hand und Ärmel, `vr-tafel.js` Tafeln, `griffe.js` Knöpfe, Pulte und Ablagen für die Versuche, `takt.js` Bildtakt der Brille
- `raum/` – Panorama des Laborraums und Tischplatte (selbst gerendert)
- `bilder/` – Kopfbilder je Versuch (KI-generiert), `bilder/labor/` – Kachelbilder der Startseite, aufgenommen in den 3D-Aufbauten
- `experiments/<id>.js` – je ein Versuch; Vorlage `experiments/_vorlage.js`
- `lib/three/` – Three.js r169 (MIT-Lizenz) lokal, `fonts/` – Archivo und IBM Plex (SIL OFL) lokal

Keine externen Dienste. Im Browserspeicher stehen nur die zuletzt gewählte Ansicht und die Grafikstufe der Brille. VR braucht https oder localhost. Start nur über einen Webserver (ES-Module).
