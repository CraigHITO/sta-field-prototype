# Switching on AI drafting (TSV Write-up agent)

The app sends the STA's notes to HITO's existing Copilot Studio "TSV Write-up" agent and splits its reply into the
visit details and the three ITOMIC fields. The agent's instructions stay the single source of the write-up rules.
If the agent is not set up, the STA is signed out, the phone is offline or the agent fails, the app falls back to the
offline keyword-rule draft and says so on screen.

Method: Microsoft 365 Agents SDK Copilot Studio client, delegated sign-in (no secret, no server).
Source: https://learn.microsoft.com/microsoft-copilot-studio/agents-experience/integrate-copilot-studio-web-native-apps

## 1. Copilot Studio (agent owner)
1. Open the TSV Write-up agent. Settings > Security > Authentication: "Authenticate with Microsoft" (or manual Entra ID).
2. Make sure the agent is published and shared with the STAs who will test.
3. Settings > Advanced > Metadata: copy the Environment ID and the Schema name.

## 2. Entra ID app registration (IT admin)
1. App registrations > New registration. Name e.g. "STA Field app (prototype)". Single tenant.
2. Authentication > Add a platform > Single-page application. Redirect URI:
   `https://craighito.github.io/sta-field-prototype/redirect.html`
3. API permissions > Add > APIs my organization uses > Power Platform API > Delegated > CopilotStudio.Copilots.Invoke.
   Grant admin consent. (If Power Platform API is not listed, see the tip in the SDK README to add it to the tenant.)
4. Do not create a client secret. Copy the Directory (tenant) ID and Application (client) ID.

## 3. On the phone
Sent records > AI drafting settings. Enter the four values, Save, then Sign in with Microsoft.
Values are kept in that browser only and are never committed to this public repository.

## Notes
- Each visit starts a new agent conversation. "Send answers and redraft" continues that conversation, so the agent
  reissues only the sections it changes.
- The app adds programme, visit date and time and location to the STA's notes. It adds no learner identifiers.
- Copilot Studio message (credit) cost per draft: TBC, check HITO's Copilot Studio capacity in the Power Platform admin centre.
- Prototype: made-up learners only. Do not dictate real learner details.
