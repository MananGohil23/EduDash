const mongoose = require("mongoose");
const Chunk = require("../models/Chunk");
const Document = require("../models/Document");
const { embedQuery, EMBEDDING_MODEL } = require("./embeddings");

const DEFAULT_TOP_K = Number(process.env.TUTOR_TOP_K || 5);

const cosineSimilarity = (a, b) => {
  if (!a?.length || !b?.length || a.length !== b.length) return -1;

  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }

  if (!normA || !normB) return -1;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
};

// Finds the most relevant passages the user is allowed to search:
// global textbooks plus their own uploaded documents.
const retrieveSources = async ({
  userId,
  query,
  subjectId = null,
  categoryId = null,
  documentIds = [],
  limit = DEFAULT_TOP_K
}) => {
  const queryVector = await embedQuery(query);
  if (!queryVector.length) return [];

  const filter = {
    embeddingModel: EMBEDDING_MODEL,
    $or: [{ scope: "global" }, { scope: "user", ownerId: userId }]
  };

  if (categoryId) {
    // Custom category filter, e.g. only "Research Papers" documents.
    if (!mongoose.isValidObjectId(categoryId)) return [];
    filter.categoryId = new mongoose.Types.ObjectId(String(categoryId));
  } else if (subjectId === "none") {
    // "Not specific" filter: only documents with no subject and no category.
    filter.subjectId = null;
    filter.categoryId = null;
  } else if (subjectId !== null && subjectId !== undefined && subjectId !== "") {
    const parsed = Number(subjectId);
    if (Number.isInteger(parsed)) filter.subjectId = parsed;
  }

  const validDocIds = (Array.isArray(documentIds) ? documentIds : []).filter(
    (id) => mongoose.isValidObjectId(id)
  );

  if (validDocIds.length) {
    filter.documentId = { $in: validDocIds };
  }

  // Only identifiers + vectors are loaded for scoring; passage text is fetched
  // for the winning chunks afterwards to keep memory use down.
  const candidates = await Chunk.find(filter)
    .select("+embedding documentId")
    .lean();

  if (!candidates.length) return [];

  const top = candidates
    .map((chunk) => ({
      id: chunk._id,
      documentId: chunk.documentId,
      score: cosineSimilarity(queryVector, chunk.embedding)
    }))
    .filter((item) => item.score > -1)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  if (!top.length) return [];

  const topIds = top.map((item) => item.id);

  const [chunks, docs] = await Promise.all([
    Chunk.find({ _id: { $in: topIds } })
      .select("documentId page chunkIndex subjectId text")
      .lean(),
    Document.find({
      _id: { $in: [...new Set(top.map((item) => String(item.documentId)))] }
    })
      .select("title subjectName categoryName scope")
      .lean()
  ]);

  const chunkMap = new Map(chunks.map((chunk) => [String(chunk._id), chunk]));
  const docMap = new Map(docs.map((doc) => [String(doc._id), doc]));

  const sources = [];

  for (const item of top) {
    const chunk = chunkMap.get(String(item.id));
    const doc = chunk ? docMap.get(String(chunk.documentId)) : null;
    if (!chunk || !doc) continue;

    sources.push({
      index: sources.length + 1,
      documentId: String(chunk.documentId),
      title: doc.title,
      page: chunk.page ?? null,
      subjectName: doc.subjectName || "",
      categoryName: doc.categoryName || "",
      scope: doc.scope,
      text: chunk.text,
      score: item.score
    });
  }

  return sources;
};

module.exports = { retrieveSources };
