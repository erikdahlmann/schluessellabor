// ============================================================================
//  REGISTRY – zentrale Liste aller Schlüsselexperimente (KLP Physik GK NRW)
// ----------------------------------------------------------------------------
//  Neues Experiment hinzufügen:
//   1. Datei  experiments/<id>.js  nach Vorlage experiments/_vorlage.js anlegen
//   2. Hier beim passenden Eintrag  status: 'bereit'  setzen und die id unter THEMEN eintragen
//   Mehr braucht es nicht: Startseite, Navigation und Routing lesen nur hier.
// ============================================================================

export const FIELDS = [
  {
    id: 'wellen-felder',
    title: 'Klassische Wellen und geladene Teilchen in Feldern',
    short: 'Wellen & Felder',
    hue: 'copper',
    intro: 'Wie sich Schwingungen und Wellen ausbreiten und wie Felder geladene Teilchen lenken.'
  },
  {
    id: 'quanten',
    title: 'Quantenobjekte',
    short: 'Quantenobjekte',
    hue: 'violet',
    intro: 'Licht verhält sich manchmal wie ein Teilchen, ein Elektron manchmal wie eine Welle.'
  },
  {
    id: 'elektrodynamik',
    title: 'Elektrodynamik und Energieübertragung',
    short: 'Elektrodynamik',
    hue: 'signal',
    intro: 'Vom Magneten und der Spule bis zum Strom aus der Steckdose.'
  },
  {
    id: 'strahlung',
    title: 'Strahlung und Materie',
    short: 'Strahlung & Materie',
    hue: 'phosphor',
    intro: 'Was Licht und Röntgenstrahlung über den Aufbau der Atome verraten.'
  }
];

// Themen innerhalb der Inhaltsfelder, in der Reihenfolge der Startseite
export const THEMEN = [
  { field: 'wellen-felder', title: 'Schwingungen und Wellen', ids: ['federpendel', 'wellenwanne'] },
  { field: 'wellen-felder', title: 'Licht als Welle', ids: ['doppelspalt', 'gitter'] },
  { field: 'wellen-felder', title: 'Geladene Teilchen in Feldern', ids: ['fadenstrahlrohr', 'millikan', 'zyklotron'] },
  { field: 'quanten', title: 'Welle oder Teilchen?', ids: ['photoeffekt', 'elektronen-doppelspalt'] },
  { field: 'elektrodynamik', title: 'Kraft und Induktion', ids: ['leiterschaukel', 'leiterschleife', 'thomson-ring'] },
  { field: 'elektrodynamik', title: 'Energie umwandeln und übertragen', ids: ['generator', 'transformator', 'freileitung'] },
  { field: 'elektrodynamik', title: 'Zeitliche Vorgänge sichtbar machen', ids: ['kondensator', 'oszilloskop'] },
  { field: 'strahlung', title: 'Licht und Atome', ids: ['flammenfaerbung', 'linienspektren', 'sonnenspektrum', 'franck-hertz'] },
  { field: 'strahlung', title: 'Ionisierende Strahlung und Absorption', ids: ['roentgen', 'geiger-mueller', 'absorption'] }
];

// tech: '3d' (WebGL/Three.js) | '2d' (SVG/Canvas)
export const EXPERIMENTS = [
  // --- Wellen & Felder ------------------------------------------------------
  { id: 'federpendel', field: 'wellen-felder', title: 'Federpendel', tech: '3d', status: 'bereit',
    teaser: 'Schwingungsdauer in Abhängigkeit von Masse und Federhärte – mit Ultraschall-Bewegungssensor.' },
  { id: 'wellenwanne', field: 'wellen-felder', title: 'Wellenwanne', tech: '3d', status: 'bereit',
    teaser: 'Kreis- und ebene Wellen, Reflexion, Beugung und Interferenz an der Wasseroberfläche.' },
  { id: 'fadenstrahlrohr', field: 'wellen-felder', title: 'Fadenstrahlrohr', tech: '3d', status: 'bereit',
    teaser: 'Elektronen auf der Kreisbahn im Helmholtz-Feld – Bestimmung der spezifischen Ladung e/m.' },
  { id: 'doppelspalt', field: 'wellen-felder', title: 'Doppelspalt', tech: '2d', status: 'bereit',
    teaser: 'Interferenz von Laserlicht – Wellenlängenbestimmung aus dem Streifenmuster.' },
  { id: 'gitter', field: 'wellen-felder', title: 'Gitter', tech: '2d', status: 'bereit',
    teaser: 'Scharfe Maxima am optischen Gitter, Spektren weißen Lichts.' },
  { id: 'millikan', field: 'wellen-felder', title: 'Millikan-Versuch', tech: '3d', status: 'bereit',
    teaser: 'Schwebende Öltröpfchen im Kondensatorfeld – die Quantelung der Ladung.' },
  { id: 'zyklotron', field: 'wellen-felder', title: 'Zyklotron', tech: '2d', status: 'bereit',
    teaser: 'Teilchenbeschleunigung durch Wechselfeld und Magnetfeld (Modellexperiment).' },

  // --- Quantenobjekte -------------------------------------------------------
  { id: 'photoeffekt', field: 'quanten', title: 'Photoeffekt', tech: '2d', status: 'bereit',
    teaser: 'Gegenfeldmethode mit Fotozelle – Bestimmung des Planck’schen Wirkungsquantums.' },
  { id: 'elektronen-doppelspalt', field: 'quanten', title: 'Doppelspaltversuch mit Elektronen', short: 'Elektronen-Doppelspalt', tech: '2d', status: 'bereit',
    teaser: 'Einzelne Elektronen bauen ein Interferenzmuster auf – Wahrscheinlichkeitsdeutung.' },

  // --- Elektrodynamik -------------------------------------------------------
  { id: 'leiterschaukel', field: 'elektrodynamik', title: 'Leiterschaukel', tech: '3d', status: 'bereit',
    teaser: 'Lorentzkraft auf einen stromdurchflossenen Leiter im Hufeisenmagneten.' },
  { id: 'leiterschleife', field: 'elektrodynamik', title: 'Leiterschleife', tech: '3d', status: 'bereit',
    teaser: 'Induktionsspannung bei Bewegung einer Leiterschleife im Magnetfeld.' },
  { id: 'transformator', field: 'elektrodynamik', title: 'Transformator', tech: '3d', status: 'bereit',
    teaser: 'Spannungs- und Stromübersetzung, belasteter und unbelasteter Trafo.' },
  { id: 'freileitung', field: 'elektrodynamik', title: 'Modellexperiment zu Freileitungen', short: 'Freileitung', tech: '2d', status: 'bereit',
    teaser: 'Energieübertragung mit und ohne Hochspannung – Leitungsverluste im Modell.' },
  { id: 'kondensator', field: 'elektrodynamik', title: 'Auf- und Entladevorgang bei Kondensatoren', short: 'Kondensator', tech: '2d', status: 'bereit',
    teaser: 'RC-Glied mit Messwerterfassung: Zeitkonstante, Ladung und Kapazität bestimmen.' },
  { id: 'oszilloskop', field: 'elektrodynamik', title: 'Oszilloskop bzw. Messwerterfassungssystem', short: 'Oszilloskop', tech: '2d', status: 'bereit',
    teaser: 'Zeitlich veränderliche Spannungen sichtbar machen und auswerten.' },
  { id: 'generator', field: 'elektrodynamik', title: 'Generator', tech: '3d', status: 'bereit',
    teaser: 'Rotierende Spule im Magnetfeld – sinusförmige Wechselspannung.' },
  { id: 'thomson-ring', field: 'elektrodynamik', title: 'Thomson’scher Ringversuch', tech: '3d', status: 'bereit',
    teaser: 'Ein Aluminiumring springt von der Spule – Lenz’sche Regel live.' },

  // --- Strahlung & Materie --------------------------------------------------
  { id: 'roentgen', field: 'strahlung', title: 'Röntgenspektren', tech: '2d', status: 'bereit',
    teaser: 'Bremsspektrum und charakteristische Linien, Bragg-Reflexion am Kristall.' },
  { id: 'geiger-mueller', field: 'strahlung', title: 'Geiger-Müller-Zählrohr', tech: '2d', status: 'bereit',
    teaser: 'Zählrate, Nullrate und statistische Schwankung beim radioaktiven Zerfall.' },
  { id: 'flammenfaerbung', field: 'strahlung', title: 'Flammenfärbung', tech: '2d', status: 'bereit',
    teaser: 'Metallsalze färben die Flamme charakteristisch – Spektroskopie im Alltag.' },
  { id: 'linienspektren', field: 'strahlung', title: 'Linienspektren bzw. Spektralanalyse', short: 'Linienspektren', tech: '2d', status: 'bereit',
    teaser: 'Spektrallampen am Gitter – Energieniveaus aus Spektrallinien.' },
  { id: 'franck-hertz', field: 'strahlung', title: 'Franck-Hertz-Versuch', tech: '2d', status: 'bereit',
    teaser: 'Diskrete Energieabgabe von Elektronen an Quecksilber- oder Neonatome.' },
  { id: 'sonnenspektrum', field: 'strahlung', title: 'Sonnenspektrum, Fraunhofer’sche Linien', short: 'Sonnenspektrum', tech: '2d', status: 'bereit',
    teaser: 'Dunkle Absorptionslinien verraten die Elemente der Sonnenatmosphäre.' },
  { id: 'absorption', field: 'strahlung', title: 'Absorptionsexperimente', tech: '2d', status: 'bereit',
    teaser: 'Resonanzabsorption (Natriumflamme) und Absorption ionisierender Strahlung.' }
];

export const byId = id => EXPERIMENTS.find(e => e.id === id);
export const fieldOf = e => FIELDS.find(f => f.id === e.field);
