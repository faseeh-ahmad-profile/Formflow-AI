
# FormFlow AI

**Fill repetitive online forms in seconds — with AI assistance and your approval.**

FormFlow AI is a web application and Chrome extension that extracts information from a user's natural-language description, stores it as a structured profile, detects form fields on websites, and suggests matching profile information for autofill.

## Hackathon MVP

The complete demo should support this flow:

1. User enters a paragraph describing themselves.
2. AI extracts the information into structured profile fields.
3. User reviews and saves their profile.
4. User opens a sample form in Chrome.
5. Chrome extension detects supported form fields.
6. AI maps saved profile information to those fields.
7. Extension displays a preview of proposed values.
8. User approves the selected values.
9. Extension fills the fields.
10. User manually submits the form.

**Important:** Never automatically submit forms.

## Tech Stack

- Frontend: React + Vite + TypeScript
- Styling: Tailwind CSS
- Backend: Node.js + Express
- Browser extension: Chrome Manifest V3
- AI: LLM API called from the backend
- Demo persistence: localStorage

## Project Structure

```text
formflow-ai/
├── .kiro/
│   ├── steering/
│   │   ├── product.md
│   │   ├── tech.md
│   │   └── structure.md
│   └── specs/
│       └── formflow-mvp/
│           ├── requirements.md
│           ├── design.md
│           └── tasks.md
├── frontend/
├── backend/
├── extension/
└── README.md
```

## Time Limit

This project must be built in 120 minutes.

Prioritize:
1. Working profile extraction.
2. Working Chrome extension.
3. Accurate field mapping.
4. User-approved autofill.
5. Attractive UI.
6. Demo reliability.

Do not implement authentication, payments, subscription plans, complex databases, or unnecessary features.

## Development

Run frontend:

```bash
cd frontend
npm install
npm run dev
```

Run backend:

```bash
cd backend
npm install
npm run dev
```

Load the Chrome extension:
1. Open chrome://extensions
2. Enable Developer mode.
3. Click Load unpacked.
4. Select the extension directory.

## Demo Data

Use fictional information:

- Name: Jordan Lee
- Email: jlee@example.test
- Phone: +1 202 555 0148
- University: Northbridge University
- Degree: Software Engineering
- Study year: 3
- Skills: React, TypeScript, Python

## MVP Definition of Done

A user can describe themselves, save a profile, open a test form, see suggested field mappings, approve the suggestions, and watch the extension fill the form successfully.
