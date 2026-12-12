
# Project Structure

Keep the architecture simple. Do not overengineer.

## Frontend

```text
frontend/
├── src/
│   ├── components/
│   │   ├── Header.tsx
│   │   ├── ProfileForm.tsx
│   │   ├── ProfilePreview.tsx
│   │   └── FeatureCard.tsx
│   ├── pages/
│   │   └── Home.tsx
│   ├── services/
│   │   └── api.ts
│   ├── types/
│   │   └── profile.ts
│   ├── App.tsx
│   └── main.tsx
├── index.html
├── package.json
└── vite.config.ts
```

## Backend

```text
backend/
├── src/
│   ├── routes/
│   │   ├── profile.ts
│   │   └── mapping.ts
│   ├── services/
│   │   ├── ai.ts
│   │   └── mapping.ts
│   ├── utils/
│   │   └── validation.ts
│   └── server.ts
├── .env
├── .env.example
└── package.json
```

## Chrome Extension

```text
extension/
├── manifest.json
├── popup.html
├── popup.js
├── popup.css
├── content.js
└── icons/
```

## Responsibilities

### Frontend

- Accept natural-language descriptions.
- Display extraction results.
- Allow profile editing.
- Save the profile locally.
- Provide a clear success state.

### Backend

- Extract profile information.
- Validate AI output.
- Match profile fields to website fields.
- Provide deterministic fallback matching.

### Extension

- Detect supported form elements.
- Collect field metadata.
- Request mapping suggestions.
- Display a preview.
- Fill approved fields.
- Never submit forms.

## Communication

Frontend to backend:
HTTP JSON requests.

Extension to backend:
HTTP JSON requests.

Frontend to extension:
Use localStorage for the demo profile and chrome.storage.local to share it with the extension, if needed.

Keep the implementation simple and testable.
