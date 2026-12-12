# FormFlow AI: run the MVP

## 1. Backend (port 3001)

```powershell
cd backend
npm install
# put your key in backend/.env:  GEMINI_API_KEY=...
npm run dev
```

`GET http://localhost:3001/api/health` shows `"ai": "gemini"` when the key is set, or `"rules"` when it isn't.
With no key (or if Gemini fails), extraction and mapping use the rule-based fallback, and the UI says so.

## 2. Frontend (port 5173)

```powershell
cd frontend
npm install
npm run dev
```

Dashboard: http://localhost:5173. Demo form: http://localhost:5173/demo-form.html

## 3. Extension

1. Open `chrome://extensions` and turn on Developer mode.
2. Click **Load unpacked** and select the `extension/` folder.
3. Reload the dashboard tab. The extension card should say **Connected**, and the profile syncs to the extension.

## Demo flow (about 90 seconds)

1. On the dashboard, paste a paragraph and click **Extract My Information**, then **Save Profile**.
2. Open the demo form and click the FormFlow icon, then **Scan Form**.
3. Review the suggestions and confidence labels. Sensitive and unmatched fields are skipped.
4. Click **Select all safe**, then **Fill**.
5. Submit the form yourself. FormFlow never submits.

Reset demo data: Dashboard → Settings → Delete saved profile.
Use fictional data only. localStorage is not a secure vault.
