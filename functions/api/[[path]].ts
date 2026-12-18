import { handleApi, type Env } from "../_lib/core";

/**
 * Pages Function catch-all per /api/*.
 * Tutta la logica sta in functions/_lib/core.ts (testabile e condivisa).
 */
export const onRequest = async (context: { request: Request; env: Env }): Promise<Response> => {
  try {
    return await handleApi(context.request, context.env);
  } catch (error) {
    console.error("[api]", error);
    return new Response(JSON.stringify({ error: "Errore interno del servizio." }), {
      status: 500,
      headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" },
    });
  }
};
