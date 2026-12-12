
# Technical Steering: FormFlow AI

## Architecture

Use three components:

1. React web application
2. Express backend
3. Chrome Manifest V3 extension

The frontend manages profile creation and editing.

The backend communicates with the AI provider and performs profile extraction and field mapping.

The extension detects fields, requests mappings, previews suggestions, and fills approved fields.

## Technology

### Frontend
- React
- Vite
- TypeScript
- Tailwind CSS
- Fetch API

### Backend
- Node.js
- Express
- TypeScript or JavaScript
- LLM API through a server-side environment variable

### Extension
- Chrome Manifest V3
- JavaScript or TypeScript
- Content scripts
- Popup interface

## API Contracts

### GET /api/health

Response:

{
  "status": "ok"
}

### POST /api/profile/extract

Request:

{
  "paragraph": "My name is Jordan Lee. I study Software Engineering at Northbridge University. My email is jlee@example.test."
}

Response:

{
  "profile": {
    "firstName": "Jordan",
    "lastName": "Lee",
    "email": "jlee@example.test",
    "phone": "",
    "city": "",
    "country": "",
    "university": "Northbridge University",
    "degree": "Software Engineering",
    "studyYear": "",
    "skills": []
  }
}

### POST /api/form/map

Request:

{
  "profile": {
    "firstName": "Jordan",
    "lastName": "Lee",
    "email": "jlee@example.test"
  },
  "fields": [
    {
      "fieldId": "field-1",
      "label": "First Name",
      "name": "first_name",
      "id": "first-name",
      "placeholder": "",
      "type": "text",
      "options": []
    }
  ]
}

Response:

{
  "mappings": [
    {
      "fieldId": "field-1",
      "profileKey": "firstName",
      "value": "Jordan",
      "confidence": 0.99,
      "reason": "The field label matches the first name."
    }
  ]
}

## AI Requirements

- Keep API keys on the backend.
- Never expose API keys in frontend code or extension files.
- Use structured JSON output.
- Validate all AI-generated responses.
- Never invent profile information.
- Return unmatched fields instead of guessing.
- Use deterministic field matching before calling an LLM.
- Use AI only for ambiguous field labels.

## Field Detection

Detect:
- Text inputs
- Email inputs
- Telephone inputs
- Select dropdowns
- Textareas

Ignore:
- Password inputs
- Hidden inputs
- File inputs
- Submit buttons
- Reset buttons
- Payment-related fields
- Sensitive identity fields
- Disabled inputs
- Invisible inputs

## Privacy

- Use fictional data during the hackathon demonstration.
- Do not log profile values.
- Do not transmit unrelated website content.
- Send only field metadata needed for mapping.
- Do not collect passwords, payment details, or government identifiers.
- Use minimal extension permissions.
- Do not automatically submit forms.

For the MVP, localStorage is acceptable for demonstration data. Clearly communicate that this prototype is not a secure personal-data vault.

## Reliability

If the AI provider is unavailable:
- Use deterministic extraction fallbacks where possible.
- Use a dictionary of common field aliases for mapping.
- Display a useful error message.
- Never fill uncertain values just to make the demo appear successful.
