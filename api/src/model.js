// Calls the chat model deployed in HITO's Azure (Azure OpenAI in Azure AI Foundry) with the Function's managed identity.
// No keys: grant the Function's identity "Cognitive Services OpenAI User" on the resource.
// App settings: AOAI_ENDPOINT (https://<resource>.openai.azure.com), AOAI_DEPLOYMENT, AOAI_API_VERSION (optional).
const { DefaultAzureCredential } = require("@azure/identity");

const credential = new DefaultAzureCredential();

async function callModel(messages, schema) {
  const endpoint = process.env.AOAI_ENDPOINT, deployment = process.env.AOAI_DEPLOYMENT;
  if (!endpoint || !deployment) throw new Error("AOAI_ENDPOINT and AOAI_DEPLOYMENT must be set");
  const version = process.env.AOAI_API_VERSION || "2024-10-21";
  const token = await credential.getToken("https://cognitiveservices.azure.com/.default");
  const res = await fetch(`${endpoint.replace(/\/$/, "")}/openai/deployments/${encodeURIComponent(deployment)}/chat/completions?api-version=${version}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + token.token },
    body: JSON.stringify({ messages, temperature: 0.2, max_tokens: 4000, response_format: { type: "json_schema", json_schema: schema } }),
    signal: AbortSignal.timeout(90000)
  });
  if (!res.ok) throw new Error("Model call failed: HTTP " + res.status);
  const j = await res.json();
  return j.choices && j.choices[0] && j.choices[0].message ? j.choices[0].message.content : "";
}

module.exports = { callModel };
