const EMBEDDING_MODEL = (
  process.env.EMBEDDING_MODEL || "gemini-embedding-001"
).replace(/^models\//, "");

const EMBEDDING_DIMENSIONS = Number(process.env.EMBEDDING_DIMENSIONS || 768);
const API_BASE = "https://generativelanguage.googleapis.com/v1beta";
const BATCH_SIZE = 20;
const MAX_ATTEMPTS = 3;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const tutorError = (message, status = 503) => {
  const err = new Error(message);
  err.status = status;
  return err;
};

const requestEmbeddings = async (path, body) => {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    throw tutorError(
      "Embeddings are not configured on the server (missing GEMINI_API_KEY).",
      503
    );
  }

  let lastError;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    let response;

    try {
      response = await fetch(`${API_BASE}/models/${path}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify(body)
      });
    } catch (err) {
      lastError = err;
      if (attempt < MAX_ATTEMPTS) {
        await sleep(attempt * 1000);
        continue;
      }
      break;
    }

    if (response.ok) {
      return response.json();
    }

    const errorText = await response.text().catch(() => "");
    const retryable = response.status === 429 || response.status >= 500;

    if (retryable && attempt < MAX_ATTEMPTS) {
      const retryAfter = Number(response.headers.get("retry-after"));
      const waitMs =
        Number.isFinite(retryAfter) && retryAfter > 0
          ? retryAfter * 1000
          : attempt * 1500;
      await sleep(waitMs);
      continue;
    }

    console.error(
      "[tutor] embedding API error:",
      response.status,
      errorText.slice(0, 500)
    );

    if (response.status === 429) {
      throw tutorError(
        "The embedding service is rate-limited right now. Please try again in a minute.",
        503
      );
    }

    if (response.status === 400 || response.status === 401 || response.status === 403) {
      throw tutorError(
        "Embedding request was rejected. Check GEMINI_API_KEY and the embedding model settings on the server.",
        503
      );
    }

    throw tutorError(
      "The embedding service is unavailable right now. Please try again shortly.",
      503
    );
  }

  console.error("[tutor] embedding request failed:", lastError?.message || lastError);
  throw tutorError(
    "Could not reach the embedding service. Check the server's network connection and try again.",
    503
  );
};

const toEmbeddingRequest = (text, taskType) => ({
  model: `models/${EMBEDDING_MODEL}`,
  content: { parts: [{ text: String(text || " ").slice(0, 8000) }] },
  taskType,
  outputDimensionality: EMBEDDING_DIMENSIONS
});

// Embeds many passages (documents/notes) for storage. Batched to stay well
// inside the free-tier request size limits.
const embedTexts = async (texts, { taskType = "RETRIEVAL_DOCUMENT" } = {}) => {
  const vectors = [];

  for (let i = 0; i < texts.length; i += BATCH_SIZE) {
    const batch = texts.slice(i, i + BATCH_SIZE);

    const data = await requestEmbeddings(`${EMBEDDING_MODEL}:batchEmbedContents`, {
      requests: batch.map((text) => toEmbeddingRequest(text, taskType))
    });

    const embeddings = data.embeddings || [];

    if (embeddings.length !== batch.length) {
      throw tutorError(
        "The embedding service returned an unexpected number of vectors.",
        502
      );
    }

    for (const item of embeddings) {
      vectors.push(item.values || []);
    }
  }

  return vectors;
};

// Embeds a single student question for retrieval.
const embedQuery = async (text) => {
  const data = await requestEmbeddings(`${EMBEDDING_MODEL}:embedContent`, {
    ...toEmbeddingRequest(text, "RETRIEVAL_QUERY")
  });

  return data.embedding?.values || [];
};

module.exports = {
  embedTexts,
  embedQuery,
  EMBEDDING_MODEL,
  EMBEDDING_DIMENSIONS
};
