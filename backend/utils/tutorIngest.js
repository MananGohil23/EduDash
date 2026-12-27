const Document = require("../models/Document");
const Chunk = require("../models/Chunk");
const { chunkText } = require("./chunker");
const { embedTexts, EMBEDDING_MODEL } = require("./embeddings");

// Guard against two processing runs for the same document in one process.
const processingIds = new Set();

const buildChunks = (doc, rawPages) => {
  const chunks = [];

  for (const pageEntry of rawPages) {
    const pageText = pageEntry.text || "";
    if (!pageText.trim()) continue;

    const pieces = chunkText(pageText);

    for (const text of pieces) {
      chunks.push({
        documentId: doc._id,
        ownerId: doc.ownerId || null,
        scope: doc.scope,
        subjectId: doc.subjectId ?? null,
        categoryId: doc.categoryId ?? null,
        chapterIndex: doc.chapterIndex ?? null,
        page: pageEntry.page ?? null,
        chunkIndex: chunks.length,
        text,
        embeddingModel: EMBEDDING_MODEL
      });
    }
  }

  return chunks;
};

const markFailed = async (documentId, message) => {
  await Document.updateOne(
    { _id: documentId },
    { $set: { status: "failed", error: message } }
  );
};

// Chunks, embeds and stores the extracted pages for a Document. Safe to run in
// the background after the upload request has already returned 202.
const processDocument = async (documentId) => {
  const key = String(documentId);

  if (processingIds.has(key)) return;
  processingIds.add(key);

  try {
    const doc = await Document.findById(key).select("+rawPages");
    if (!doc) return;

    if (doc.status === "ready") return;

    const rawPages = Array.isArray(doc.rawPages) ? doc.rawPages : [];

    if (!rawPages.length) {
      await markFailed(
        key,
        "The extracted text for this document is no longer available. Delete it and upload the file again."
      );
      return;
    }

    const chunks = buildChunks(doc, rawPages);

    if (!chunks.length) {
      await markFailed(key, "No readable text could be extracted from this document.");
      return;
    }

    const vectors = await embedTexts(
      chunks.map((chunk) => chunk.text),
      { taskType: "RETRIEVAL_DOCUMENT" }
    );

    chunks.forEach((chunk, index) => {
      chunk.embedding = vectors[index];
    });

    // The document may have been deleted while embeddings were being built.
    const stillExists = await Document.exists({ _id: doc._id });
    if (!stillExists) return;

    await Chunk.deleteMany({ documentId: doc._id });
    await Chunk.insertMany(chunks);

    await Document.updateOne(
      { _id: doc._id },
      {
        $set: {
          status: "ready",
          chunkCount: chunks.length,
          error: "",
          embeddingModel: EMBEDDING_MODEL,
          pageCount: doc.pageCount || rawPages.length
        },
        $unset: { rawPages: 1 }
      }
    );
  } catch (err) {
    console.error(`[tutor] ingestion failed for document ${key}:`, err.message);

    try {
      await markFailed(key, err.message || "Could not process this document.");
    } catch (updateErr) {
      console.error("[tutor] failed to record ingestion error:", updateErr.message);
    }
  } finally {
    processingIds.delete(key);
  }
};

module.exports = { processDocument };
