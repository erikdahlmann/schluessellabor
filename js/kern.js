// ============================================================================
//  kern.js – Worum es bei jedem Versuch geht und wie man ihn sinnvoll auswertet.
//  Grundlage: Kompetenzerwartungen im KLP Physik GOSt NRW 2022 (Grundkurs).
//  frage: steht auf der Kachel der Startseite
//  art: 'beobachten' (Hinsehen, Richtungen, Regel finden)
//       'bild'       (Bilder aufnehmen, vergleichen, ausmessen)
//       'messen'     (Messreihe, Diagramm, Größe bestimmen)
// ============================================================================
export const ARTEN = {
  beobachten: { kurz: 'Beobachten', tab: 'Beobachtung & Auswertung' },
  bild: { kurz: 'Bilder auswerten', tab: 'Bilder & Auswertung' },
  messen: { kurz: 'Messen', tab: 'Messwerte & Auswertung' }
};
export const KERN = {
  federpendel: { art: 'messen', frage: 'Wovon hängt die Schwingungsdauer ab?', kern: 'Wovon hängt die Schwingungsdauer ab? Verändert immer nur eine Größe: Masse, Feder oder Auslenkung. In der Aufnahme lassen sich außerdem Ort, Geschwindigkeit und Energie vergleichen.' },
  wellenwanne: { art: 'bild', frage: 'Was passiert, wenn Wellen auf Spalte, Wände und andere Wellen treffen?', kern: 'Beugung, Interferenz, Reflexion und Brechung sehen und mit Elementarwellen erklären. Nehmt zu jeder Erscheinung ein Bild auf, beschriftet es und messt darin die Wellenlänge.' },
  fadenstrahlrohr: { art: 'messen', frage: 'Wie schwer ist ein Elektron?', kern: 'Wie lenkt das Magnetfeld die Elektronen ab? Zuerst die Bahn beobachten, dann aus Radius, Spannung und Spulenstrom die Masse des Elektrons bestimmen.' },
  doppelspalt: { art: 'bild', frage: 'Wie entstehen helle und dunkle Streifen aus Licht?', kern: 'Das Streifenmuster zeigt, dass Licht eine Welle ist. Vergleicht Schirmbilder für verschiedene Spaltabstände und Farben, danach bestimmt ihr aus den Streifen die Wellenlänge.' },
  gitter: { art: 'bild', frage: 'Welche Farben stecken im weißen Licht?', kern: 'Viele Spalte machen die Maxima schmal und hell. Vergleicht die Schirmbilder von einfarbigem und weißem Licht und bestimmt Wellenlängen.' },
  millikan: { art: 'messen', frage: 'Gibt es eine kleinste Ladung?', kern: 'Gibt es eine kleinste Ladung? Ein einzelnes Tröpfchen sagt darüber nichts. Erst die Verteilung vieler Messwerte zeigt es.' },
  zyklotron: { art: 'beobachten', frage: 'Warum reicht zum Beschleunigen eine feste Frequenz?', kern: 'Warum reicht eine feste Frequenz, obwohl das Teilchen immer schneller wird? Vergleicht Bahnradius, Geschwindigkeit und Umlaufdauer von Umlauf zu Umlauf.' },
  photoeffekt: { art: 'messen', frage: 'Was ändert die Farbe, was die Helligkeit des Lichts?', kern: 'Was ändert die Farbe des Lichts, was ändert die Helligkeit? Daraus folgt, dass Licht seine Energie in Portionen abgibt. Aus U_0 über f folgt h.' },
  'elektronen-doppelspalt': { art: 'bild', frage: 'Wo landet das nächste Elektron?', kern: 'Jedes Elektron trifft an einer zufälligen Stelle auf, viele zusammen ergeben ein festes Muster. Nehmt das Trefferbild bei 10, 100, 1000 und 10 000 Elektronen auf.' },
  leiterschaukel: { art: 'beobachten', frage: 'In welche Richtung wirkt die Kraft auf den Strom?', kern: 'In welche Richtung wirkt die Kraft, und welches Vorzeichen hat die Spannung? Kehrt Strom, Magnetfeld und Bewegung einzeln um und findet die Regel. Zahlen sind hier Nebensache.' },
  leiterschleife: { art: 'beobachten', frage: 'Wann entsteht eine Spannung und wann nicht?', kern: 'Wann entsteht eine Spannung und wann nicht? Vergleicht den Verlauf von U(t) mit der Fläche der Schleife im Magnetfeld.' },
  transformator: { art: 'messen', frage: 'Wie macht man aus 230 V kleine Spannungen?', kern: 'Wie verändert ein Transformator Spannung und Stromstärke? Eine kleine Messtabelle mit Verhältnissen reicht dafür aus.' },
  freileitung: { art: 'beobachten', frage: 'Warum überträgt man Energie mit Hochspannung?', kern: 'Warum überträgt man elektrische Energie mit Hochspannung? Vergleicht die Helligkeit der Lampe und den Weg der Energie mit und ohne Transformatoren.' },
  kondensator: { art: 'messen', frage: 'Wie schnell lädt und entlädt sich ein Kondensator?', kern: 'Wie ändern sich Spannung und Stromstärke mit der Zeit? Die Messwerterfassung liefert viele Messpunkte. Sie lassen sich hier oder in einer Tabellenkalkulation auswerten.' },
  oszilloskop: { art: 'bild', frage: 'Wie liest man ein Schirmbild?', kern: 'Schirmbilder lesen: Periodendauer, Amplitude und Phase aus Kästchen und Einstellungen bestimmen. Ein Schirmbild gehört immer mit seinen Einstellungen ins Protokoll.' },
  generator: { art: 'beobachten', frage: 'Wie wird aus einer Drehung eine Wechselspannung?', kern: 'In welcher Stellung der Spule ist die Spannung null, in welcher am größten? Daraus folgt, warum eine Sinuskurve entsteht. Die Messreihe zu Û und f kommt danach.' },
  'thomson-ring': { art: 'beobachten', frage: 'Warum springt der Ring von der Spule weg?', kern: 'Stellt Vermutungen auf: Was tut der Ring beim Einschalten, bei konstantem Strom und beim Ausschalten? Erklärt es danach mit dem Induktionsgesetz.' },
  roentgen: { art: 'bild', frage: 'Woher kommen Bremsspektrum und Linien?', kern: 'Woher kommen das breite Bremsspektrum und die scharfen Linien? Beobachtet, was sich mit der Spannung und was sich mit dem Anodenmaterial ändert.' },
  'geiger-mueller': { art: 'messen', frage: 'Wie misst man, was nur zufällig passiert?', kern: 'Zählen, wenn der Zufall mitspielt: Nullrate, Streuung und Halbwertszeit aus Zählraten bestimmen.' },
  flammenfaerbung: { art: 'beobachten', frage: 'Welches Metall steckt in der Probe?', kern: 'Jedes Metall hat seine eigenen Linien. Legt eine Farbtafel an und bestimmt damit die unbekannte Probe.' },
  linienspektren: { art: 'messen', frage: 'Was verraten Spektrallinien über die Energie im Atom?', kern: 'Aus den Wellenlängen der Linien folgen Photonenenergien und daraus die Energiestufen im Atom.' },
  'franck-hertz': { art: 'messen', frage: 'Welche Energieportionen nimmt ein Atom auf?', kern: 'Die Kurve steigt und fällt in gleichen Abständen. Der Abstand zeigt, welche Energieportion ein Atom aufnimmt.' },
  sonnenspektrum: { art: 'bild', frage: 'Woraus besteht die Sonne?', kern: 'Welche Stoffe gibt es auf der Sonne? Vergleicht die dunklen Linien mit den Spektraltafeln der Elemente.' },
  absorption: { art: 'beobachten', frage: 'Wann wirft eine Flamme einen Schatten?', kern: 'Teil 1: Wann wirft eine Flamme einen Schatten? Teil 2: Welche Strahlung wird von Papier, Aluminium oder Blei aufgehalten?' }
};
