// POST /api/draft-tsv
// Sign-in is enforced by App Service Authentication (Easy Auth) with Microsoft Entra ID, set to "Require authentication".
// Easy Auth adds x-ms-client-principal only for a signed-in HITO user; requests without it are refused here as well.
// Nothing is stored: the transcript and draft are not logged or saved.
const { app } = require("@azure/functions");
const { draftTsv } = require("../draft");
const { callModel } = require("../model");

app.http("draft-tsv", {
  methods: ["POST"],
  authLevel: "anonymous",
  route: "draft-tsv",
  handler: async (request, context) => {
    if (!request.headers.get("x-ms-client-principal")) return { status: 401, jsonBody: { error: "Sign in required" } };
    let body;
    try { body = await request.json(); } catch (e) { return { status: 400, jsonBody: { error: "Body must be JSON." } }; }
    try {
      return { status: 200, jsonBody: await draftTsv(body, callModel) };
    } catch (e) {
      context.error("draft-tsv failed: " + e.message); // message only, never the transcript
      return { status: e.status || 502, jsonBody: { error: e.status ? e.message : "The draft could not be made. Try again or use the offline draft." } };
    }
  }
});
