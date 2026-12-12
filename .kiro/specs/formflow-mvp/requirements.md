
# Requirements: FormFlow AI MVP

## 1. Profile Creation

### Requirement

Users must be able to describe their personal information in natural language.

### Acceptance Criteria

- The application provides a large text input.
- The user can submit a paragraph.
- The backend extracts structured information.
- The application displays extracted information.
- Users can edit extracted information.
- Missing values remain empty.
- The user can save their profile.

## 2. Profile Storage

### Requirement

Users must be able to reuse their saved information.

### Acceptance Criteria

- Store the profile in localStorage.
- Load the profile when the application reopens.
- Allow the user to edit saved fields.
- Do not store passwords or payment information.

## 3. Chrome Extension

### Requirement

Users must be able to access their profile through a Chrome extension.

### Acceptance Criteria

- Extension uses Manifest V3.
- Popup displays the saved profile status.
- Popup provides a Scan Form action.
- Extension detects supported fields on the active tab.
- Extension does not inspect unrelated page content.

## 4. Form Mapping

### Requirement

The system must suggest profile values for detected form fields.

### Acceptance Criteria

- Extract labels, input names, IDs, placeholders, and types.
- Send field metadata and profile data to the backend.
- Match common fields accurately.
- Show unmatched fields.
- Never invent values.
- Never guess when confidence is low.

## 5. Autofill Preview

### Requirement

Users must review suggested values before filling fields.

### Acceptance Criteria

- Show detected fields in a list.
- Display proposed values.
- Display confidence or match status.
- Allow individual selections.
- Allow selection of all safe suggestions.
- Fill only selected fields after explicit approval.

## 6. Safety

### Acceptance Criteria

- Never fill password fields.
- Never fill payment fields.
- Never fill government identity fields.
- Never fill hidden or disabled inputs.
- Never submit forms.
- Do not request unnecessary permissions.
- Do not log personal information.

## 7. Demo

### Acceptance Criteria

The complete workflow must be demonstrable using fictional information and a local test form.
