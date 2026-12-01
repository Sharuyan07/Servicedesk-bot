/**
 * ============================================================================
 * ICT SERVICEDESK - CHATBOT LOGICA & FORMULIERAFHANDELING
 * ============================================================================
 * Bevat:
 * - Fuzzy / gedeeltelijke trefwoordherkenning (zonder externe AI)
 * - Chatberichten met tijdsaanduiding en typ-indicator animatie
 * - Inline formulieren (wachtwoord reset, programma/website, algemeen ticket)
 * - Client-side validatie in het Nederlands
 * - Opslag van tickets in localStorage (demo-persistentie)
 * ============================================================================
 */

(function () {
  'use strict';

  var STORAGE_KEY = 'ict_servicedesk_tickets';
  var TYPING_DELAY_MS = 550;

  var config = window.ICT_SERVICEDESK_CONFIG;
  var keywordDatabase = window.KEYWORD_DATABASE || [];

  // Korte of veelvoorkomende Nederlandse woorden die alleen als exact woord mogen matchen
  // om valse treffers (bijv. 'aan' in 'vandaag' of 'word' in 'wordt') te voorkomen.
  var EXACT_ONLY_KEYWORDS = new Set(['aan', 'ww', 'app', 'word', 'laden']);

  // Enkele veelgebruikte Nederlandse vervoegingen gekoppeld aan het basistrefwoord.
  var KEYWORD_ALIASES = {
    laadt: 'laden',
    opent: 'openen',
    start: 'opstarten',
    verbindt: 'verbinden',
    gecrasht: 'crash',
    crasht: 'crash',
    geblokkeerd: 'geblokkeerd'
  };

  // Woorden met lager gewicht zodat specifieke onderwerpen (zoals 'wifi' of 'laptop') voorrang krijgen.
  var LOW_WEIGHT_KEYWORDS = {
    aan: 4,
    'werkt niet': 8
  };

  // Statische SVG-iconen voor de gebruikersinterface
  var ICONS = {
    bot:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<rect x="3" y="11" width="18" height="10" rx="2" />' +
      '<circle cx="12" cy="5" r="2" />' +
      '<path d="M12 7v4" />' +
      '<line x1="8" y1="16" x2="8" y2="16" />' +
      '<line x1="16" y1="16" x2="16" y2="16" />' +
      '</svg>',
    wifi:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M5 12.55a11 11 0 0 1 14.08 0" />' +
      '<path d="M1.42 9a16 16 0 0 1 21.16 0" />' +
      '<path d="M8.53 16.11a6 6 0 0 1 6.95 0" />' +
      '<line x1="12" y1="20" x2="12.01" y2="20" />' +
      '</svg>',
    shield:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />' +
      '<path d="M9 12l2 2 4-4" />' +
      '</svg>',
    laptop:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<rect x="3" y="4" width="18" height="12" rx="2" />' +
      '<line x1="2" y1="20" x2="22" y2="20" />' +
      '</svg>',
    key:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4" />' +
      '</svg>',
    app:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<rect x="3" y="3" width="7" height="7" rx="1" />' +
      '<rect x="14" y="3" width="7" height="7" rx="1" />' +
      '<rect x="14" y="14" width="7" height="7" rx="1" />' +
      '<rect x="3" y="14" width="7" height="7" rx="1" />' +
      '</svg>',
    form:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />' +
      '<path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />' +
      '</svg>',
    check:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />' +
      '<polyline points="22 4 12 14.01 9 11.01" />' +
      '</svg>'
  };

  // Definities voor de drie typen inline formulieren
  var FORM_DEFINITIONS = {
    wachtwoord: {
      titel: 'Wachtwoord reset aanvragen',
      categorie: 'Wachtwoord',
      knopTekst: 'Aanvraag versturen',
      velden: [
        {
          name: 'naam',
          label: 'Naam',
          type: 'text',
          placeholder: 'Bijv. Jan de Vries',
          required: true
        },
        {
          name: 'identificatienummer',
          label: 'Studentnummer / Medewerkersnummer',
          type: 'text',
          placeholder: 'Bijv. s1234567 of m98765',
          required: true
        },
        {
          name: 'email',
          label: 'E-mailadres',
          type: 'email',
          placeholder: 'Bijv. j.devries@school.nl',
          required: true
        }
      ]
    },
    programma: {
      titel: 'Probleem met programma of website melden',
      categorie: 'Programma',
      knopTekst: 'Melding versturen',
      velden: [
        {
          name: 'naam',
          label: 'Naam',
          type: 'text',
          placeholder: 'Bijv. Jan de Vries',
          required: true
        },
        {
          name: 'email',
          label: 'E-mailadres',
          type: 'email',
          placeholder: 'Bijv. j.devries@school.nl',
          required: true
        },
        {
          name: 'programma',
          label: 'Welk programma/website?',
          type: 'text',
          placeholder: 'Bijv. Microsoft Teams, Excel of Portaal',
          required: true
        },
        {
          name: 'domein',
          label: 'Welk domein/site?',
          type: 'text',
          placeholder: 'Bijv. portaal.school.nl (indien van toepassing)',
          required: false
        },
        {
          name: 'beschrijving',
          label: 'Beschrijving van het probleem',
          type: 'textarea',
          placeholder: 'Beschrijf kort wat er misgaat of welke foutmelding je krijgt...',
          required: true
        }
      ]
    },
    algemeen: {
      titel: 'Melding indienen bij ICT Servicedesk',
      categorie: 'Anders',
      knopTekst: 'Melding aanmaken',
      velden: [
        {
          name: 'naam',
          label: 'Naam',
          type: 'text',
          placeholder: 'Bijv. Jan de Vries',
          required: true
        },
        {
          name: 'email',
          label: 'E-mailadres',
          type: 'email',
          placeholder: 'Bijv. j.devries@school.nl',
          required: true
        },
        {
          name: 'identificatienummer',
          label: 'Studentnummer / Medewerkersnummer',
          type: 'text',
          placeholder: 'Bijv. s1234567 of m98765',
          required: true
        },
        {
          name: 'categorie',
          label: 'Categorie',
          type: 'select',
          options: config.ticketCategorieen,
          required: true
        },
        {
          name: 'beschrijving',
          label: 'Beschrijving van het probleem',
          type: 'textarea',
          placeholder: 'Omschrijf je probleem en geef eventueel aan wat je al hebt geprobeerd...',
          required: true
        }
      ]
    }
  };

  // DOM-referenties
  var chatMessagesEl = document.getElementById('chat-messages');
  var chatFormEl = document.getElementById('chat-form');
  var userInputEl = document.getElementById('user-input');
  var sendBtnEl = document.getElementById('send-btn');
  var newChatBtnEl = document.getElementById('new-chat-btn');
  var ticketsBtnEl = document.getElementById('tickets-btn');
  var ticketsCountEl = document.getElementById('tickets-count');
  var ticketsModalEl = document.getElementById('tickets-modal');
  var ticketsListEl = document.getElementById('tickets-list');
  var closeModalBtnEl = document.getElementById('close-modal-btn');
  var modalDoneBtnEl = document.getElementById('modal-done-btn');
  var clearTicketsBtnEl = document.getElementById('clear-tickets-btn');

  // Applicatiestatus
  var state = {
    isTyping: false,
    typingTimerId: null,
    lastCategory: null,
    lastHadTroubleshooting: false,
    formCounter: 0
  };

  /* ==========================================================================
     Hulpfuncties voor tekstnormalisatie en fuzzy trefwoordmatching
     ========================================================================== */

  /**
   * Maakt tekst klaar voor vergelijking: kleine letters, zonder accenten en leestekens.
   * @param {string} text
   * @returns {string}
   */
  function normalizeText(text) {
    return String(text || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9-\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * Zet een genormaliseerde tekst om in unieke woorden (incl. splitsing op koppeltekens).
   * @param {string} normalizedText
   * @returns {string[]}
   */
  function tokenize(normalizedText) {
    if (!normalizedText) {
      return [];
    }

    var rawParts = normalizedText.split(' ');
    var tokens = [];
    var seen = new Set();

    rawParts.forEach(function (part) {
      if (part && !seen.has(part)) {
        seen.add(part);
        tokens.push(part);
      }

      if (part.indexOf('-') !== -1) {
        part.split('-').forEach(function (subPart) {
          if (subPart && !seen.has(subPart)) {
            seen.add(subPart);
            tokens.push(subPart);
          }
        });
      }
    });

    return tokens;
  }

  /**
   * Berekent Damerau-Levenshtein bewerkingsafstand (vangt ook omgedraaide letters op).
   * @param {string} a
   * @param {string} b
   * @returns {number}
   */
  function damerauLevenshtein(a, b) {
    var lenA = a.length;
    var lenB = b.length;
    var matrix = [];
    var i;
    var j;

    for (i = 0; i <= lenA; i += 1) {
      matrix[i] = [i];
    }
    for (j = 0; j <= lenB; j += 1) {
      matrix[0][j] = j;
    }

    for (i = 1; i <= lenA; i += 1) {
      for (j = 1; j <= lenB; j += 1) {
        var cost = a[i - 1] === b[j - 1] ? 0 : 1;
        var value = Math.min(
          matrix[i - 1][j] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j - 1] + cost
        );

        if (
          i > 1 &&
          j > 1 &&
          a[i - 1] === b[j - 2] &&
          a[i - 2] === b[j - 1]
        ) {
          value = Math.min(value, matrix[i - 2][j - 2] + 1);
        }

        matrix[i][j] = value;
      }
    }

    return matrix[lenA][lenB];
  }

  /**
   * Controleert of een enkel woord overeenkomt met een trefwoord en geeft de matchscore terug.
   * @param {string} rawToken
   * @param {string} rawKeyword
   * @returns {number}
   */
  function scoreTokenAgainstKeyword(rawToken, rawKeyword) {
    var token = KEYWORD_ALIASES[rawToken] || rawToken;
    var keyword = normalizeText(rawKeyword);

    if (!token || !keyword) {
      return 0;
    }

    // 1. Exacte woordmatch
    if (token === keyword) {
      return LOW_WEIGHT_KEYWORDS[keyword] || 10;
    }

    // Woorden op de uitzonderingslijst matchen alleen exact
    if (EXACT_ONLY_KEYWORDS.has(keyword)) {
      return 0;
    }

    // 2. Gedeeltelijke prefix-match (bijv. 'wif' -> 'wifi', 'eduro' -> 'eduroam')
    if (
      keyword.length >= 4 &&
      token.length >= 3 &&
      keyword.indexOf(token) === 0 &&
      token.length / keyword.length >= 0.5
    ) {
      return 7;
    }

    // 3. Samenstellingen / meervouden (bijv. 'laptops' -> 'laptop', 'wifiverbinding' -> 'wifi')
    if (keyword.length >= 4 && token.indexOf(keyword) !== -1) {
      return 7;
    }

    // 4. Gemeenschappelijke Nederlandse stam (minstens 4 beginletters gelijk bij vergelijkbare lengte)
    if (
      keyword.length >= 5 &&
      token.length >= 4 &&
      Math.abs(token.length - keyword.length) <= 3 &&
      token.slice(0, 4) === keyword.slice(0, 4)
    ) {
      return 6;
    }

    // 5. Typefouttolerantie via Damerau-Levenshtein (bijv. 'wachtword' -> 'wachtwoord')
    if (keyword.length >= 4 && token.length >= 4) {
      var maxDist = keyword.length >= 7 ? 2 : 1;
      if (Math.abs(token.length - keyword.length) <= maxDist) {
        var dist = damerauLevenshtein(token, keyword);
        var maxLen = Math.max(token.length, keyword.length);
        var similarity = (maxLen - dist) / maxLen;
        if (dist <= maxDist && similarity >= 0.7) {
          return 6;
        }
      }
    }

    return 0;
  }

  /**
   * Controleert of een zin met meerdere woorden voorkomt als volledige woordgroep.
   * @param {string} normalizedInput
   * @param {string} phrase
   * @returns {boolean}
   */
  function containsWholePhrase(normalizedInput, phrase) {
    var escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    var regex = new RegExp('(^|\\s)' + escaped + '(\\s|$)');
    return regex.test(normalizedInput);
  }

  /**
   * Controleert of de gebruiker aangeeft dat de geboden oplossing niet heeft gewerkt
   * of expliciet om een formulier/ticket vraagt.
   * @param {string} normalizedInput
   * @returns {boolean}
   */
  function isExplicitEscalation(normalizedInput) {
    var zinnen = config.escalatieZinnen || [];
    return zinnen.some(function (zin) {
      return containsWholePhrase(normalizedInput, normalizeText(zin));
    });
  }

  /**
   * Berekent de best passende categorie uit KEYWORD_DATABASE voor een gebruikersbericht.
   * @param {string} userInput
   * @returns {{ entry: object | null, isEscalation: boolean }}
   */
  function findBestMatch(userInput) {
    var normalized = normalizeText(userInput);
    if (!normalized) {
      return { entry: null, isEscalation: false };
    }

    var tokens = tokenize(normalized);
    var bestEntry = null;
    var bestScore = 0;

    keywordDatabase.forEach(function (entry) {
      var totalScore = 0;
      var matchedPhraseOrToken = false;

      // Controleer meerwoordige trefwoorden eerst (bijv. 'laptop lenen', 'zwart scherm')
      entry.trefwoorden.forEach(function (rawKeyword) {
        var kw = normalizeText(rawKeyword);
        if (kw.indexOf(' ') !== -1 && containsWholePhrase(normalized, kw)) {
          totalScore += LOW_WEIGHT_KEYWORDS[kw] || 12;
          matchedPhraseOrToken = true;
        }
      });

      // Elke gebruikerstoken telt maximaal één keer mee binnen dezelfde categorie
      tokens.forEach(function (token) {
        var tokenBest = 0;
        entry.trefwoorden.forEach(function (rawKeyword) {
          var kw = normalizeText(rawKeyword);
          if (kw.indexOf(' ') !== -1) {
            return;
          }
          var score = scoreTokenAgainstKeyword(token, kw);
          if (score > tokenBest) {
            tokenBest = score;
          }
        });

        if (tokenBest > 0) {
          totalScore += tokenBest;
          matchedPhraseOrToken = true;
        }
      });

      if (matchedPhraseOrToken) {
        totalScore += (entry.prioriteit || 1) * 0.1;
      }

      if (totalScore > bestScore) {
        bestScore = totalScore;
        bestEntry = entry;
      }
    });

    // Als gebruiker expliciet zegt dat iets niet is opgelost of een ticket wil aanmaken,
    // of direct na een stappenplan alleen 'werkt niet' typt: open het algemene ticketformulier.
    var onlyGenericFailureAfterSteps =
      state.lastHadTroubleshooting &&
      bestEntry &&
      bestEntry.id === 'programma' &&
      bestScore <= 8.5;

    var escalation = isExplicitEscalation(normalized) || onlyGenericFailureAfterSteps;
    if (escalation) {
      var isGenericFailureAfterSteps =
        state.lastHadTroubleshooting &&
        (onlyGenericFailureAfterSteps ||
          containsWholePhrase(normalized, 'niet opgelost') ||
          containsWholePhrase(normalized, 'helpt niet') ||
          containsWholePhrase(normalized, 'hielp niet') ||
          containsWholePhrase(normalized, 'nog steeds niet'));

      if (isGenericFailureAfterSteps || !bestEntry || bestEntry.id === 'programma') {
        return { entry: null, isEscalation: true };
      }
    }

    return { entry: bestEntry, isEscalation: false };
  }

  /* ==========================================================================
     Ticketnummer genereren & opslaan in localStorage
     ========================================================================== */

  /**
   * Haalt alle opgeslagen demo-meldingen op uit localStorage.
   * @returns {Array<object>}
   */
  function loadTickets() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return [];
      }
      var parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (err) {
      return [];
    }
  }

  /**
   * Slaat een nieuwe melding op in localStorage (demo zonder backend).
   * @param {object} ticket
   */
  function saveTicket(ticket) {
    // OPMERKING VOOR BACKEND-INTEGRATIE:
    // Vervang of breid deze localStorage-opslag uit met een echte API-aanroep, bijvoorbeeld:
    //
    // fetch('/api/tickets', {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify(ticket)
    // });

    try {
      var tickets = loadTickets();
      tickets.unshift(ticket);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tickets));
    } catch (err) {
      // Negeer opslagfouten in strikte privémodus zodat de UI gewoon blijft werken
    }

    updateTicketBadge();
  }

  /**
   * Genereert een uniek ticketnummer zoals 'INC-2026-48392'.
   * @returns {string}
   */
  function generateTicketNumber() {
    var year = new Date().getFullYear();
    var existing = new Set(
      loadTickets().map(function (item) {
        return item.ticketnummer;
      })
    );
    var candidate;

    do {
      var randomDigits = Math.floor(10000 + Math.random() * 90000);
      candidate = 'INC-' + year + '-' + randomDigits;
    } while (existing.has(candidate));

    return candidate;
  }

  /**
   * Werkt de teller in de header bij op basis van het aantal opgeslagen meldingen.
   */
  function updateTicketBadge() {
    var count = loadTickets().length;
    ticketsCountEl.textContent = String(count);
    ticketsCountEl.hidden = count === 0;
  }

  /* ==========================================================================
     DOM-hulpfuncties & berichten opbouwen
     ========================================================================== */

  /**
   * Formatteert het huidige tijdstip als HH:MM in Nederlands formaat.
   * @returns {string}
   */
  function formatCurrentTime() {
    return new Date().toLocaleTimeString('nl-NL', {
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  /**
   * Maakt een veilige SVG-icooncontainer aan op basis van een vaste icoonnaam.
   * @param {string} iconName
   * @returns {HTMLSpanElement}
   */
  function createIconSpan(iconName) {
    var span = document.createElement('span');
    span.style.display = 'inline-flex';
    span.style.alignItems = 'center';
    span.innerHTML = ICONS[iconName] || '';
    return span;
  }

  /**
   * Scrolt het chatvenster soepel naar het meest recente bericht.
   */
  function scrollToBottom() {
    chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;
  }

  /**
   * Bouwt een berichtenrij (bot links of gebruiker rechts) en voegt die toe aan de chat.
   * @param {'bot' | 'user'} sender
   * @param {HTMLElement} contentEl
   * @param {object} [options]
   * @returns {HTMLDivElement}
   */
  function appendMessageRow(sender, contentEl, options) {
    var opts = options || {};
    var row = document.createElement('div');
    row.className = 'message-row message-row--' + sender;

    var group = document.createElement('div');
    group.className = 'message-group';

    if (sender === 'bot') {
      var avatar = document.createElement('div');
      avatar.className = 'bot-avatar';
      avatar.setAttribute('aria-hidden', 'true');
      avatar.innerHTML = ICONS.bot;
      group.appendChild(avatar);
    }

    var bubble = document.createElement('div');
    bubble.className = 'message-bubble message-bubble--' + sender;
    if (opts.wide) {
      bubble.classList.add('message-bubble--wide');
    }
    bubble.appendChild(contentEl);
    group.appendChild(bubble);

    row.appendChild(group);

    if (!opts.hideTime) {
      var timeEl = document.createElement('span');
      timeEl.className = 'message-time';
      timeEl.textContent = formatCurrentTime();
      row.appendChild(timeEl);
    }

    chatMessagesEl.appendChild(row);
    if (opts.scrollStart) {
      row.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      scrollToBottom();
    }
    return row;
  }

  /**
   * Voegt een eenvoudig tekstbericht van de gebruiker toe.
   * @param {string} text
   */
  function appendUserMessage(text) {
    var p = document.createElement('p');
    p.className = 'message-text';
    p.textContent = text;
    appendMessageRow('user', p);
  }

  /**
   * Toont het welkomstbericht met de vijf snelle actieknoppen.
   */
  function showWelcomeMessage() {
    var wrapper = document.createElement('div');

    var textEl = document.createElement('p');
    textEl.className = 'message-text';
    textEl.textContent = config.teksten.welkom;
    wrapper.appendChild(textEl);

    var quickActions = document.createElement('div');
    quickActions.className = 'quick-actions';
    quickActions.setAttribute('role', 'group');
    quickActions.setAttribute('aria-label', 'Veelvoorkomende onderwerpen');

    config.snelleActies.forEach(function (action) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'quick-action-btn';

      var labelSpan = document.createElement('span');
      labelSpan.textContent = action.label;

      btn.appendChild(createIconSpan(action.icoon));
      btn.appendChild(labelSpan);

      btn.addEventListener('click', function () {
        handleUserSubmission(action.label);
      });

      quickActions.appendChild(btn);
    });

    wrapper.appendChild(quickActions);
    appendMessageRow('bot', wrapper);
  }

  /**
   * Toont een typ-indicator animatie en voert daarna de callback uit.
   * @param {function} callback
   */
  function showTypingThenRespond(callback) {
    setInputLocked(true);

    var typingContent = document.createElement('div');
    typingContent.className = 'typing-bubble';
    typingContent.setAttribute('aria-label', 'De ICT Servicedesk assistent is aan het typen');

    for (var i = 0; i < 3; i += 1) {
      var dot = document.createElement('span');
      dot.className = 'typing-dot';
      typingContent.appendChild(dot);
    }

    var typingRow = appendMessageRow('bot', typingContent, { hideTime: true });
    // Verwijder extra padding rond de dots zodat de bubbel compact oogt
    var bubble = typingRow.querySelector('.message-bubble--bot');
    if (bubble) {
      bubble.style.padding = '0';
    }

    state.typingTimerId = window.setTimeout(function () {
      state.typingTimerId = null;
      if (typingRow.parentNode) {
        typingRow.parentNode.removeChild(typingRow);
      }
      setInputLocked(false);
      callback();
      userInputEl.focus();
    }, TYPING_DELAY_MS);
  }

  /**
   * Schakelt invoerveld en verzendknop tijdelijk uit tijdens de typ-animatie.
   * @param {boolean} locked
   */
  function setInputLocked(locked) {
    state.isTyping = locked;
    userInputEl.disabled = locked;
    sendBtnEl.disabled = locked;
  }

  /* ==========================================================================
     Inline formulier bouwen, valideren en verwerken
     ========================================================================== */

  /**
   * Valideert een e-mailadres met een gangbaar formaat.
   * @param {string} email
   * @returns {boolean}
   */
  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
  }

  /**
   * Maakt een inline formulierkaart aan op basis van het gekozen formuliertype.
   * @param {'wachtwoord' | 'programma' | 'algemeen'} formType
   * @param {object} [options]
   * @returns {HTMLDivElement}
   */
  function createInlineFormElement(formType, options) {
    var opts = options || {};
    var definition = FORM_DEFINITIONS[formType] || FORM_DEFINITIONS.algemeen;

    state.formCounter += 1;
    var formPrefix = 'ticket-form-' + state.formCounter;

    var card = document.createElement('div');
    card.className = 'inline-form-card';

    var heading = document.createElement('h3');
    heading.className = 'inline-form-card__heading';
    heading.appendChild(createIconSpan('form'));
    var headingText = document.createElement('span');
    headingText.textContent = definition.titel;
    heading.appendChild(headingText);
    card.appendChild(heading);

    var form = document.createElement('form');
    form.className = 'form-grid';
    form.noValidate = true;

    var fieldRefs = [];

    definition.velden.forEach(function (field) {
      var fieldWrapper = document.createElement('div');
      fieldWrapper.className = 'form-field';

      var inputId = formPrefix + '-' + field.name;

      var label = document.createElement('label');
      label.className = 'form-label';
      label.setAttribute('for', inputId);
      label.textContent = field.label;

      if (field.required) {
        var reqMark = document.createElement('span');
        reqMark.className = 'form-required';
        reqMark.textContent = '*';
        reqMark.setAttribute('aria-hidden', 'true');
        label.appendChild(reqMark);
      } else {
        var optMark = document.createElement('span');
        optMark.className = 'form-optional';
        optMark.textContent = ' (optioneel)';
        label.appendChild(optMark);
      }

      var control;
      if (field.type === 'textarea') {
        control = document.createElement('textarea');
        control.placeholder = field.placeholder || '';
      } else if (field.type === 'select') {
        control = document.createElement('select');
        (field.options || []).forEach(function (optionValue) {
          var optionEl = document.createElement('option');
          optionEl.value = optionValue;
          optionEl.textContent = optionValue;
          if (opts.defaultCategory && opts.defaultCategory === optionValue) {
            optionEl.selected = true;
          }
          control.appendChild(optionEl);
        });
      } else {
        control = document.createElement('input');
        control.type = field.type;
        control.placeholder = field.placeholder || '';
      }

      control.id = inputId;
      control.name = field.name;
      control.className = 'form-control';
      if (field.required) {
        control.required = true;
      }

      var errorEl = document.createElement('p');
      errorEl.className = 'field-error';
      errorEl.hidden = true;

      // Haal foutmelding weg zodra de gebruiker het veld aanpast
      control.addEventListener('input', function () {
        control.classList.remove('form-control--error');
        errorEl.hidden = true;
        errorEl.textContent = '';
      });

      fieldWrapper.appendChild(label);
      fieldWrapper.appendChild(control);
      fieldWrapper.appendChild(errorEl);
      form.appendChild(fieldWrapper);

      fieldRefs.push({
        meta: field,
        control: control,
        errorEl: errorEl
      });
    });

    var submitRow = document.createElement('div');
    submitRow.className = 'form-submit-row';

    var submitBtn = document.createElement('button');
    submitBtn.type = 'submit';
    submitBtn.className = 'form-submit-btn';
    submitBtn.textContent = definition.knopTekst;
    submitRow.appendChild(submitBtn);
    form.appendChild(submitRow);

    form.addEventListener('submit', function (event) {
      event.preventDefault();

      var firstInvalidControl = null;
      var formData = {};
      var hasErrors = false;

      fieldRefs.forEach(function (ref) {
        var value = ref.control.value.trim();
        var errorMessage = '';

        if (ref.meta.required && !value) {
          errorMessage = 'Dit veld is verplicht.';
        } else if (ref.meta.type === 'email' && value && !isValidEmail(value)) {
          errorMessage = 'Vul een geldig e-mailadres in (bijv. naam@school.nl).';
        }

        if (errorMessage) {
          hasErrors = true;
          ref.control.classList.add('form-control--error');
          ref.errorEl.textContent = errorMessage;
          ref.errorEl.hidden = false;
          if (!firstInvalidControl) {
            firstInvalidControl = ref.control;
          }
        } else {
          ref.control.classList.remove('form-control--error');
          ref.errorEl.hidden = true;
          ref.errorEl.textContent = '';
          formData[ref.meta.name] = value;
        }
      });

      if (hasErrors) {
        if (firstInvalidControl) {
          firstInvalidControl.focus();
        }
        return;
      }

      // Vergrendel het formulier na geldige verzending
      fieldRefs.forEach(function (ref) {
        ref.control.disabled = true;
      });
      submitBtn.disabled = true;
      submitBtn.textContent = 'Verzonden ✓';
      card.classList.add('inline-form-card--submitted');

      var ticket = {
        ticketnummer: generateTicketNumber(),
        formulierType: formType,
        categorie: formData.categorie || definition.categorie,
        naam: formData.naam || '',
        email: formData.email || '',
        identificatienummer: formData.identificatienummer || '',
        programma: formData.programma || '',
        domein: formData.domein || '',
        beschrijving: formData.beschrijving || '',
        aangemaaktOp: new Date().toISOString()
      };

      saveTicket(ticket);
      showTicketConfirmation(ticket);
    });

    card.appendChild(form);
    return card;
  }

  /**
   * Toont het bevestigingsbericht met het gegenereerde ticketnummer in de chat.
   * @param {object} ticket
   */
  function showTicketConfirmation(ticket) {
    var box = document.createElement('div');
    box.className = 'confirmation-card';

    var header = document.createElement('div');
    header.className = 'confirmation-card__header';
    header.appendChild(createIconSpan('check'));
    var headerTitle = document.createElement('span');
    headerTitle.textContent = 'Melding succesvol ontvangen';
    header.appendChild(headerTitle);
    box.appendChild(header);

    var body = document.createElement('p');
    body.className = 'confirmation-card__body';

    var parts = config.teksten.bevestigingTemplate.split('{ticketnummer}');
    body.appendChild(document.createTextNode(parts[0]));

    var pill = document.createElement('span');
    pill.className = 'ticket-pill';
    pill.textContent = ticket.ticketnummer;
    body.appendChild(pill);

    body.appendChild(document.createTextNode(parts[1] || ''));
    box.appendChild(body);

    var meta = document.createElement('div');
    meta.className = 'confirmation-card__meta';
    var summaryBits = ['Categorie: ' + ticket.categorie];
    if (ticket.naam) {
      summaryBits.push('Naam: ' + ticket.naam);
    }
    if (ticket.programma) {
      summaryBits.push('Programma: ' + ticket.programma);
    }
    meta.textContent = summaryBits.join(' • ');
    box.appendChild(meta);

    appendMessageRow('bot', box, { wide: true });
  }

  /* ==========================================================================
     Bot-antwoorden renderen
     ========================================================================== */

  /**
   * Rendert een antwoord van de chatbot op basis van een gematchte categorie.
   * @param {object} entry
   */
  function renderMatchedResponse(entry) {
    state.lastCategory = entry.categorie || 'Anders';
    state.lastHadTroubleshooting = entry.type === 'stappen';

    if (entry.type === 'bericht') {
      var msgWrap = document.createElement('div');
      var title = document.createElement('p');
      title.className = 'message-title';
      title.textContent = entry.titel;

      var body = document.createElement('p');
      body.className = 'message-text';
      body.textContent = entry.bericht;

      msgWrap.appendChild(title);
      msgWrap.appendChild(body);
      appendMessageRow('bot', msgWrap);
      return;
    }

    if (entry.type === 'formulier') {
      var formWrap = document.createElement('div');

      var formTitle = document.createElement('p');
      formTitle.className = 'message-title';
      formTitle.textContent = entry.titel;
      formWrap.appendChild(formTitle);

      if (entry.intro) {
        var introEl = document.createElement('p');
        introEl.className = 'message-text';
        introEl.textContent = entry.intro;
        formWrap.appendChild(introEl);
      }

      formWrap.appendChild(
        createInlineFormElement(entry.formulierType || 'algemeen', {
          defaultCategory: entry.categorie
        })
      );
      appendMessageRow('bot', formWrap, { wide: true, scrollStart: true });
      return;
    }

    // Standaard: stappenplan met knop 'Niet opgelost? Vul een formulier in'
    var stepsWrap = document.createElement('div');

    var stepsTitle = document.createElement('p');
    stepsTitle.className = 'message-title';
    stepsTitle.textContent = entry.titel;
    stepsWrap.appendChild(stepsTitle);

    if (entry.intro) {
      var stepsIntro = document.createElement('p');
      stepsIntro.className = 'message-text';
      stepsIntro.textContent = entry.intro;
      stepsWrap.appendChild(stepsIntro);
    }

    var ol = document.createElement('ol');
    ol.className = 'steps-list';

    (entry.stappen || []).forEach(function (stap, index) {
      var li = document.createElement('li');
      li.className = 'steps-list__item';

      var num = document.createElement('span');
      num.className = 'steps-list__number';
      num.textContent = String(index + 1);

      var text = document.createElement('span');
      text.textContent = stap;

      li.appendChild(num);
      li.appendChild(text);
      ol.appendChild(li);
    });

    stepsWrap.appendChild(ol);

    var actionRow = document.createElement('div');
    actionRow.className = 'bubble-actions';

    var unresolvedBtn = document.createElement('button');
    unresolvedBtn.type = 'button';
    unresolvedBtn.className = 'action-btn action-btn--outline';
    unresolvedBtn.appendChild(createIconSpan('form'));

    var btnText = document.createElement('span');
    btnText.textContent = config.teksten.formulierKnopStappen;
    unresolvedBtn.appendChild(btnText);

    unresolvedBtn.addEventListener('click', function () {
      unresolvedBtn.disabled = true;
      showGeneralFormInChat(entry.categorie, config.teksten.nietOpgelostReactie);
    });

    actionRow.appendChild(unresolvedBtn);
    stepsWrap.appendChild(actionRow);

    appendMessageRow('bot', stepsWrap, { wide: true });
  }

  /**
   * Opent het algemene ticketformulier inline in het chatgesprek.
   * @param {string} [defaultCategory]
   * @param {string} [introText]
   */
  function showGeneralFormInChat(defaultCategory, introText) {
    var wrap = document.createElement('div');

    if (introText) {
      var p = document.createElement('p');
      p.className = 'message-text';
      p.textContent = introText;
      wrap.appendChild(p);
    }

    wrap.appendChild(
      createInlineFormElement('algemeen', {
        defaultCategory: defaultCategory || state.lastCategory || 'Anders'
      })
    );

    appendMessageRow('bot', wrap, { wide: true, scrollStart: true });
  }

  /**
   * Rendert de melding wanneer geen enkel trefwoord overeenkomt.
   */
  function renderNoMatchResponse() {
    state.lastHadTroubleshooting = false;

    var wrap = document.createElement('div');

    var p = document.createElement('p');
    p.className = 'message-text';
    p.textContent = config.teksten.geenMatch;
    wrap.appendChild(p);

    var actionRow = document.createElement('div');
    actionRow.className = 'bubble-actions';

    var openFormBtn = document.createElement('button');
    openFormBtn.type = 'button';
    openFormBtn.className = 'action-btn action-btn--primary';
    openFormBtn.appendChild(createIconSpan('form'));

    var btnLabel = document.createElement('span');
    btnLabel.textContent = config.teksten.formulierKnopGeenMatch;
    openFormBtn.appendChild(btnLabel);

    openFormBtn.addEventListener('click', function () {
      openFormBtn.disabled = true;
      showGeneralFormInChat('Anders');
    });

    actionRow.appendChild(openFormBtn);
    wrap.appendChild(actionRow);

    appendMessageRow('bot', wrap);
  }

  /* ==========================================================================
     Gebruikersinvoer afhandelen & nieuw gesprek starten
     ========================================================================== */

  /**
   * Verwerkt een verzonden gebruikersvraag of snelle actieknop.
   * @param {string} rawText
   */
  function handleUserSubmission(rawText) {
    var trimmed = String(rawText || '').trim();
    if (!trimmed || state.isTyping) {
      return;
    }

    appendUserMessage(trimmed);

    var matchResult = findBestMatch(trimmed);

    showTypingThenRespond(function () {
      if (matchResult.isEscalation) {
        state.lastHadTroubleshooting = false;
        showGeneralFormInChat(
          state.lastCategory || 'Anders',
          config.teksten.nietOpgelostReactie
        );
        return;
      }

      if (matchResult.entry) {
        renderMatchedResponse(matchResult.entry);
        return;
      }

      renderNoMatchResponse();
    });
  }

  /**
   * Wist het huidige gesprek en toont de beginbegroeting opnieuw.
   */
  function resetConversation() {
    if (state.typingTimerId) {
      window.clearTimeout(state.typingTimerId);
      state.typingTimerId = null;
    }

    state.isTyping = false;
    state.lastCategory = null;
    state.lastHadTroubleshooting = false;
    setInputLocked(false);

    chatMessagesEl.innerHTML = '';
    userInputEl.value = '';
    showWelcomeMessage();
    userInputEl.focus();
  }

  /* ==========================================================================
     Modal met opgeslagen meldingen (demo)
     ========================================================================== */

  /**
   * Vult en opent het overzicht van lokaal opgeslagen meldingen.
   */
  function openTicketsModal() {
    var tickets = loadTickets();
    ticketsListEl.innerHTML = '';

    if (tickets.length === 0) {
      var empty = document.createElement('p');
      empty.className = 'ticket-empty';
      empty.textContent =
        'Er zijn nog geen meldingen aangemaakt in deze browser.';
      ticketsListEl.appendChild(empty);
      clearTicketsBtnEl.disabled = true;
    } else {
      clearTicketsBtnEl.disabled = false;
      tickets.forEach(function (ticket) {
        var item = document.createElement('article');
        item.className = 'saved-ticket-item';

        var top = document.createElement('div');
        top.className = 'saved-ticket-item__top';

        var num = document.createElement('span');
        num.className = 'saved-ticket-item__number';
        num.textContent = ticket.ticketnummer;

        var cat = document.createElement('span');
        cat.className = 'saved-ticket-item__category';
        cat.textContent = ticket.categorie || 'Algemeen';

        top.appendChild(num);
        top.appendChild(cat);
        item.appendChild(top);

        var details = document.createElement('p');
        details.className = 'saved-ticket-item__details';
        var infoParts = [];
        if (ticket.naam) {
          infoParts.push(ticket.naam);
        }
        if (ticket.email) {
          infoParts.push(ticket.email);
        }
        if (ticket.identificatienummer) {
          infoParts.push('Nr: ' + ticket.identificatienummer);
        }
        if (ticket.programma) {
          infoParts.push('Programma: ' + ticket.programma);
        }
        if (ticket.domein) {
          infoParts.push('Domein: ' + ticket.domein);
        }
        details.textContent = infoParts.join(' • ');
        item.appendChild(details);

        if (ticket.beschrijving) {
          var desc = document.createElement('p');
          desc.className = 'saved-ticket-item__details';
          desc.style.marginTop = '4px';
          desc.textContent = ticket.beschrijving;
          item.appendChild(desc);
        }

        if (ticket.aangemaaktOp) {
          var dateEl = document.createElement('p');
          dateEl.className = 'saved-ticket-item__date';
          dateEl.textContent =
            'Aangemaakt op ' +
            new Date(ticket.aangemaaktOp).toLocaleString('nl-NL', {
              dateStyle: 'medium',
              timeStyle: 'short'
            });
          item.appendChild(dateEl);
        }

        ticketsListEl.appendChild(item);
      });
    }

    ticketsModalEl.hidden = false;
    closeModalBtnEl.focus();
  }

  /**
   * Sluit het meldingenoverzicht.
   */
  function closeTicketsModal() {
    ticketsModalEl.hidden = true;
    ticketsBtnEl.focus();
  }

  /* ==========================================================================
     Eventlisteners & initialisatie
     ========================================================================== */

  chatFormEl.addEventListener('submit', function (event) {
    event.preventDefault();
    var value = userInputEl.value;
    if (!value.trim() || state.isTyping) {
      return;
    }
    userInputEl.value = '';
    handleUserSubmission(value);
  });

  newChatBtnEl.addEventListener('click', resetConversation);
  ticketsBtnEl.addEventListener('click', openTicketsModal);
  closeModalBtnEl.addEventListener('click', closeTicketsModal);
  modalDoneBtnEl.addEventListener('click', closeTicketsModal);

  clearTicketsBtnEl.addEventListener('click', function () {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch (err) {
      // Negeer opslagfouten
    }
    updateTicketBadge();
    openTicketsModal();
  });

  ticketsModalEl.addEventListener('click', function (event) {
    if (event.target === ticketsModalEl) {
      closeTicketsModal();
    }
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && !ticketsModalEl.hidden) {
      closeTicketsModal();
    }
  });

  // Start applicatie
  updateTicketBadge();
  showWelcomeMessage();
  userInputEl.focus();
})();
