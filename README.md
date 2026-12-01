# ICT Servicedesk Chatbot 🤖

Een slimme keyword-gebaseerde chatbot voor de ICT Servicedesk. Beantwoordt veelvoorkomende vragen automatisch wanneer de servicedesk niet beschikbaar is (bijv. tijdens pauzes).

## ✨ Features

- **Keyword-matching** (geen AI) — herkent vragen over wifi, authenticatie, laptops, wachtwoorden en meer
- **Fuzzy matching** — vangt typefouten en gedeeltelijke woorden op (bijv. "wif" → "wifi")
- **Inline formulieren** — ticket indienen direct vanuit de chat
- **Automatisch ticketnummer** — genereert nummers als `INC-2026-48392`
- **Meldingen overzicht** — bekijk eerder ingediende tickets
- **Responsive design** — werkt op desktop, tablet en telefoon
- **Volledig Nederlands** — alle teksten in het Nederlands

## 📁 Bestanden

```
Servicedesk-bot/
├── index.html          ← Hoofdpagina (open in browser)
├── css/
│   └── style.css       ← Alle styling
├── js/
│   ├── keywords.js     ← Trefwoorden & antwoorden (makkelijk aan te passen!)
│   └── chatbot.js      ← Chatbot logica & formulieren
└── README.md
```

## 🚀 Starten

1. Open `index.html` in je browser — klaar!
2. Geen server, geen installatie, geen dependencies nodig

## 🔧 Antwoorden aanpassen

Open [`js/keywords.js`](js/keywords.js) — bovenin staat een uitgebreide uitleg hoe je categorieën kunt toevoegen of wijzigen. Je hebt geen programmeerkennis nodig!

### Categorieën

| Categorie | Type | Wat het doet |
|-----------|------|-------------|
| Wifi / Eduroam | Stappenplan | Stap-voor-stap troubleshooting |
| Authenticatie / MFA | Stappenplan | Stap-voor-stap troubleshooting |
| Laptop | Stappenplan | Stap-voor-stap troubleshooting |
| Wachtwoord | Formulier | Direct wachtwoord-reset formulier |
| Programma | Formulier | Melding programma/website probleem |
| Uitlenen | Bericht | Verwijst naar de receptie |

## 🔌 Backend integratie

Momenteel worden tickets opgeslagen in `localStorage` (browser). Om tickets naar een echte backend te sturen, zie het commentaar in [`js/chatbot.js`](js/chatbot.js) bij de `saveTicket()` functie (regel ~530).

## 📄 Licentie

Intern project — ICT Servicedesk