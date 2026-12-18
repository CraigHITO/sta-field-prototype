# Switching on AI drafting

The app sends the STA's notes to a small drafting function in HITO's own Azure. The function applies the TSV format
rules (`api/src/prompt.js`, adapted from HITO's TSV write-up instructions) with an AI model deployed in HITO's Azure
tenant, and returns the visit details, the three ITOMIC fields, staff note, language note and strengthen list as JSON.
Nothing is stored or logged by the function. No Copilot Studio agent is involved.

If AI drafting is not set up, the STA is signed out, the phone is offline or the call fails, the app falls back to the
offline keyword-rule draft and says so on screen.

## 1. AI model (Azure AI Foundry / Azure OpenAI)
1. Create (or reuse) an Azure OpenAI resource in an Australia East region, and deploy a chat model that supports
   structured outputs (JSON schema). Model choice and cost per draft: TBC.
2. Note the endpoint (https://<resource>.openai.azure.com) and the deployment name.

## 2. Drafting function (Azure Functions, Node 20+)
1. Create a Function App (Flex Consumption or Consumption) and deploy the `api/` folder.
2. App settings: `AOAI_ENDPOINT`, `AOAI_DEPLOYMENT`, optionally `AOAI_API_VERSION` (default 2024-10-21, check it supports JSON schema output for the chosen model).
3. Turn on the system-assigned managed identity. On the Azure OpenAI resource, give that identity the role
   "Cognitive Services OpenAI User". No API keys.
4. Authentication (Easy Auth): add Microsoft as identity provider, single tenant, "Require authentication", return 401.
   This creates the API app registration. In it, Expose an API > add scope `access_as_user`.
5. CORS: allow `https://craighito.github.io`.

## 3. App registration for the phone app (Entra ID)
1. New registration, single tenant, e.g. "STA Field app (prototype)".
2. Authentication > Add a platform > Single-page application. Redirect URI:
   `https://craighito.github.io/sta-field-prototype/redirect.html`
3. API permissions > My APIs > the function's API > `access_as_user`. Grant admin consent. No client secret.
4. In the function's Easy Auth settings, add this app's client ID to the allowed client applications.

## 4. On the phone
Sent records > AI drafting settings. Enter tenant ID, the phone app's client ID, the API scope
(`api://<function-api-client-id>/access_as_user`) and the function address (`https://<app>.azurewebsites.net/api/draft-tsv`).
Save, then Sign in with Microsoft. Values stay in that browser only and are never committed to this public repository.

## What is sent
Programme, visit date, time and location, the learner's unit list (number and title) and the STA's notes. The app adds
no learner name, ID or email; anything the STA says aloud is in the notes. Prototype: made-up learners only.

## Tests
`cd api && npm test` (format rules plumbing, no Azure needed).
