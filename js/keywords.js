/**
 * ============================================================================
 * ICT SERVICEDESK - TREFWOORDENDATABASE (Eenvoudig te beheren)
 * ============================================================================
 *
 * INSTRUCTIES VOOR HET TOEVOEGEN OF AANPASSEN VAN ANTWOORDEN:
 *
 * Elke categorie in de lijst `KEYWORD_DATABASE` hieronder heeft een vaste structuur:
 *
 *   {
 *     id: 'unieke-naam',                  // Korte unieke naam zonder spaties
 *     titel: 'Titel boven het antwoord',  // Wordt getoond in het chatbericht
 *     categorie: 'Wifi',                  // Categorie voor het ticketformulier
 *     prioriteit: 2,                      // Hoger getal geeft voorrang bij gelijke score
 *     type: 'stappen',                    // Kies uit: 'stappen', 'formulier' of 'bericht'
 *     trefwoorden: ['woord1', 'woord2'],  // Woorden waarop deze categorie reageert (kleine letters)
 *
 *     // Vul afhankelijk van `type` één van de volgende opties in:
 *     // - Bij type 'stappen':   intro: '...', stappen: ['Stap 1', 'Stap 2']
 *     // - Bij type 'formulier': formulierType: 'wachtwoord' | 'programma' | 'algemeen', intro: '...'
 *     // - Bij type 'bericht':   bericht: 'De directe tekst die de bot terugstuurt.'
 *   }
 *
 * VOORBEELD VAN EEN NIEUWE CATEGORIE (bijv. Printer):
 *
 *   {
 *     id: 'printer',
 *     titel: 'Printerproblemen',
 *     categorie: 'Anders',
 *     prioriteit: 2,
 *     type: 'stappen',
 *     trefwoorden: ['printer', 'printen', 'afdrukken', 'papier', 'toner'],
 *     intro: 'Probeer deze stappen als het printen niet lukt:',
 *     stappen: [
 *       'Controleer of je bent ingelogd met je schoolpas bij de printer',
 *       'Kijk of het juiste bestandstype (PDF) wordt gebruikt',
 *       'Als niets werkt, vul het formulier in'
 *     ]
 *   }
 *
 * ============================================================================
 */

window.ICT_SERVICEDESK_CONFIG = {
  /**
   * Standaardteksten van de chatbot.
   */
  teksten: {
    welkom:
      'Hallo! 👋 Ik ben de ICT Servicedesk assistent. Ik kan je helpen met veelvoorkomende problemen. Waar kan ik je mee helpen? Je kunt ook op een van de knoppen hieronder klikken.',
    geenMatch:
      'Ik kon helaas geen antwoord vinden op je vraag. Je kunt een formulier invullen zodat een medewerker je zo snel mogelijk kan helpen.',
    nietOpgelostReactie:
      'Vervelend dat het probleem nog niet is opgelost. Vul het onderstaande formulier in, dan maakt de ICT Servicedesk direct een melding voor je aan.',
    formulierKnopStappen: 'Niet opgelost? Vul een formulier in',
    formulierKnopGeenMatch: 'Formulier invullen',
    bevestigingTemplate:
      'Je melding is aangemaakt met ticketnummer {ticketnummer}. We nemen zo snel mogelijk contact met je op.'
  },

  /**
   * Snelle actieknoppen onder het welkomstbericht.
   */
  snelleActies: [
    { label: 'Wifi', zoekterm: 'wifi', icoon: 'wifi' },
    { label: 'Authenticatie', zoekterm: 'authenticatie', icoon: 'shield' },
    { label: 'Laptop', zoekterm: 'laptop', icoon: 'laptop' },
    { label: 'Wachtwoord', zoekterm: 'wachtwoord', icoon: 'key' },
    { label: 'Programma', zoekterm: 'programma', icoon: 'app' }
  ],

  /**
   * Zinnen waarmee de gebruiker aangeeft dat een oplossing niet werkte of om een formulier vraagt.
   */
  escalatieZinnen: [
    'niet opgelost',
    'helpt niet',
    'hielp niet',
    'werkt nog steeds niet',
    'doet het nog steeds niet',
    'lukt nog steeds niet',
    'nog steeds niet',
    'formulier',
    'ticket',
    'melding maken',
    'medewerker spreken'
  ],

  /**
   * Beschikbare categorieën in het algemene ticketformulier.
   */
  ticketCategorieen: [
    'Wifi',
    'Authenticatie',
    'Laptop',
    'Wachtwoord',
    'Programma',
    'Anders'
  ]
};

/**
 * Hoofddatabase met categorieën, trefwoorden en vooraf geschreven antwoorden.
 */
window.KEYWORD_DATABASE = [
  {
    id: 'wifi',
    titel: 'Wifi / Eduroam verbinding',
    categorie: 'Wifi',
    prioriteit: 2,
    type: 'stappen',
    trefwoorden: [
      'wifi',
      'eduroam',
      'internet',
      'verbinding',
      'verbinden',
      'netwerk',
      'draadloos'
    ],
    intro: 'Heb je problemen met wifi of eduroam? Probeer de volgende stappen:',
    stappen: [
      'Zet je wifi uit en weer aan',
      "Vergeet het netwerk 'eduroam' en verbind opnieuw",
      'Gebruik je school-email als gebruikersnaam (bijv. student@school.nl)',
      'Herstart je laptop/telefoon',
      'Probeer een andere locatie (soms is het bereik slecht)',
      'Als niets werkt, vul het formulier in'
    ]
  },
  {
    id: 'authenticatie',
    titel: 'Authenticatie / MFA (twee-staps verificatie)',
    categorie: 'Authenticatie',
    prioriteit: 2,
    type: 'stappen',
    trefwoorden: [
      'authenticatie',
      'authenticator',
      'mfa',
      'verificatie',
      'melding',
      'telefoon',
      'goedkeuren',
      'twee-staps',
      '2fa',
      'inloggen'
    ],
    intro: 'Lukt de verificatie via de Authenticator app niet? Loop deze stappen na:',
    stappen: [
      'Controleer of je telefoon internetverbinding heeft',
      'Open de Microsoft Authenticator app handmatig en kijk of er een verzoek staat',
      'Zorg ervoor dat meldingen voor de Authenticator app aan staan',
      'Herstart de Authenticator app',
      'Als niets werkt, vul het formulier in'
    ]
  },
  {
    id: 'laptop',
    titel: 'Laptopproblemen',
    categorie: 'Laptop',
    prioriteit: 2,
    type: 'stappen',
    trefwoorden: [
      'laptop',
      'scherm',
      'aan',
      'opstarten',
      'opstart',
      'start niet',
      'zwart scherm',
      'bevroren',
      'vastgelopen',
      'crash'
    ],
    intro: 'Start je laptop niet goed op of blijft het scherm zwart? Probeer dit:',
    stappen: [
      'Houd de aan/uit-knop 10 seconden ingedrukt om de laptop geforceerd uit te schakelen',
      'Wacht 30 seconden en zet de laptop weer aan',
      'Controleer of de oplader goed is aangesloten en het lampje brandt',
      'Probeer een ander stopcontact',
      'Als het scherm zwart blijft, sluit een externe monitor aan als dat mogelijk is',
      'Als niets werkt, vul het formulier in'
    ]
  },
  {
    id: 'wachtwoord',
    titel: 'Wachtwoord resetten',
    categorie: 'Wachtwoord',
    prioriteit: 2.1,
    type: 'formulier',
    formulierType: 'wachtwoord',
    trefwoorden: [
      'wachtwoord',
      'password',
      'reset',
      'vergeten',
      'ww',
      'inloggen',
      'locked',
      'geblokkeerd',
      'account'
    ],
    intro: 'Wij nemen zo snel mogelijk contact met je op om je wachtwoord te resetten.'
  },
  {
    id: 'programma',
    titel: 'Programma of website werkt niet',
    categorie: 'Programma',
    prioriteit: 1,
    type: 'formulier',
    formulierType: 'programma',
    trefwoorden: [
      'programma',
      'software',
      'applicatie',
      'app',
      'fout',
      'error',
      'werkt niet',
      'openen',
      'laden',
      'site',
      'website',
      'domein',
      'teams',
      'outlook',
      'office',
      'excel',
      'word'
    ],
    intro: 'We maken een melding aan en nemen contact met je op.'
  },
  {
    id: 'uitlenen',
    titel: 'Apparatuur uitlenen',
    categorie: 'Anders',
    prioriteit: 3,
    type: 'bericht',
    trefwoorden: [
      'lenen',
      'uitlenen',
      'huren',
      'laptop lenen',
      'oplader',
      'lader',
      'kabel',
      'muis',
      'toetsenbord',
      'adapter',
      'toebehoren'
    ],
    bericht:
      'Het uitlenen van apparatuur (laptops, opladers, kabels, etc.) is niet mogelijk bij de ICT Servicedesk. Hiervoor kun je terecht bij de receptie.'
  }
];
