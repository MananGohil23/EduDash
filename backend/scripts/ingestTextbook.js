// Bulk-ingest a textbook as a global document from the command line.
//
//   node scripts/ingestTextbook.js <file.pdf|.txt|.md> --subject <id> --title "Book title" [--chapter <index>]
//   node scripts/ingestTextbook.js <file.pdf|.txt|.md> --category "Research Papers" --title "Paper title"
//
// Subject ids: 1 Physics, 2 Mathematics, 3 BEE & DE, 4 CEM, 5 Chemistry,
//              6 C Programming, 7 OOP Using Java
// Chapter index is 0-based and optional (omit for a whole-book upload).
// --category uses (or creates) an admin category instead of a subject.

const fs = require("fs");
const path = require("path");

require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

if (!process.env.EMBEDDING_MODEL) process.env.EMBEDDING_MODEL = "gemini-embedding-001";

const mongoose = require("mongoose");
const connectDB = require("../config/db");
const Document = require("../models/Document");
const Chunk = require("../models/Chunk");
const TUTOR_SUBJECTS = require("../utils/tutorSubjects");
const { extractPdfPages, extractTextPages } = require("../utils/extractText");
const { findOrCreateCategory } = require("../utils/tutorCategories");
const { processDocument } = require("../utils/tutorIngest");

const MAX_TEXT_CHARS = 6_000_000;

const usage = () => {
  console.log(
    "Usage: node scripts/ingestTextbook.js <file.pdf|.txt|.md> --subject <id> --title \"Book title\" [--chapter <index>]"
  );
  console.log(
    "   or: node scripts/ingestTextbook.js <file.pdf|.txt|.md> --category \"Research Papers\" --title \"Paper title\""
  );
  console.log("\nSubjects:");
  for (const [id, name] of Object.entries(TUTOR_SUBJECTS)) {
    console.log(`  ${id}  ${name}`);
  }
};

const parseArgs = (argv) => {
  const parsed = {};

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];

    if (arg === "--subject") parsed.subject = argv[++i];
    else if (arg === "--category") parsed.category = argv[++i];
    else if (arg === "--title") parsed.title = argv[++i];
    else if (arg === "--chapter") parsed.chapter = argv[++i];
    else if (arg === "--help" || arg === "-h") parsed.help = true;
    else if (!arg.startsWith("--") && !parsed.file) parsed.file = arg;
  }

  return parsed;
};

const main = async () => {
  const args = parseArgs(process.argv.slice(2));

  if (args.help || !args.file) {
    usage();
    process.exit(args.help ? 0 : 1);
  }

  const filePath = path.resolve(process.cwd(), args.file);

  if (!fs.existsSync(filePath)) {
    console.error(`File not found: ${filePath}`);
    process.exit(1);
  }

  const hasCategory = args.category !== undefined;

  let subjectId = null;
  let subjectName = "";
  let chapterIndex = null;

  if (hasCategory) {
    if (args.subject !== undefined || args.chapter !== undefined) {
      console.error("Use either --category or --subject/--chapter, not both.");
      process.exit(1);
    }
  } else {
    subjectId = Number(args.subject);
    subjectName = TUTOR_SUBJECTS[subjectId];

    if (!Number.isInteger(subjectId) || !subjectName) {
      console.error("Provide either a valid --subject id or --category \"Name\".");
      usage();
      process.exit(1);
    }

    if (args.chapter !== undefined) {
      chapterIndex = Number(args.chapter);
      if (!Number.isInteger(chapterIndex) || chapterIndex < 0) {
        console.error("--chapter must be a non-negative whole number (0-based).");
        process.exit(1);
      }
    }
  }

  if (!process.env.GEMINI_API_KEY) {
    console.error("GEMINI_API_KEY is not set in backend/.env");
    process.exit(1);
  }

  const originalName = path.basename(filePath);
  const title =
    (args.title || "").trim() ||
    path.basename(filePath, path.extname(filePath)).replace(/[_-]+/g, " ") ||
    "Untitled textbook";

  const buffer = fs.readFileSync(filePath);
  const ext = path.extname(originalName).toLowerCase();

  console.log(`Extracting text from ${originalName}…`);

  const rawPages =
    ext === ".pdf"
      ? await extractPdfPages(buffer)
      : ext === ".txt" || ext === ".md"
      ? extractTextPages(buffer)
      : null;

  if (!rawPages) {
    console.error("Only PDF, TXT and Markdown files are supported.");
    process.exit(1);
  }

  const pages = rawPages
    .map((entry) => ({ page: entry.page, text: (entry.text || "").trim() }))
    .filter((entry) => entry.text.length > 0);

  const totalChars = pages.reduce((sum, entry) => sum + entry.text.length, 0);

  if (!pages.length || totalChars < 20) {
    console.error(
      "No selectable text found. Scanned or image-only PDFs aren't supported yet."
    );
    process.exit(1);
  }

  if (totalChars > MAX_TEXT_CHARS) {
    console.error("This file has too much text to process (over ~6M characters).");
    process.exit(1);
  }

  await connectDB();

  try {
    let categoryId = null;
    let categoryName = "";

    if (hasCategory) {
      const category = await findOrCreateCategory(args.category, null);
      categoryId = category._id;
      categoryName = category.name;
      console.log(`Using category "${categoryName}"`);
    }

    const doc = await Document.create({
      ownerId: null,
      scope: "global",
      title: title.slice(0, 200),
      originalName,
      mimeType: ext === ".pdf" ? "application/pdf" : "text/plain",
      subjectId,
      subjectName,
      categoryId,
      categoryName,
      chapterIndex,
      pageCount: pages.length,
      status: "processing",
      rawPages: pages
    });

    console.log(
      `Created document ${doc._id} (${pages.length} pages, ${totalChars.toLocaleString()} chars). Embedding chunks…`
    );

    await processDocument(doc._id);

    const finished = await Document.findById(doc._id)
      .select("status chunkCount pageCount error")
      .lean();

    if (finished?.status === "ready") {
      console.log(
        `Done: "${title}" indexed — ${finished.chunkCount} chunks from ${finished.pageCount} pages.`
      );
    } else {
      console.error(`Ingestion failed: ${finished?.error || "unknown error"}`);
      await Chunk.deleteMany({ documentId: doc._id });
      await Document.deleteOne({ _id: doc._id });
      console.error("Removed the failed document row.");
      process.exitCode = 1;
    }
  } finally {
    await mongoose.disconnect();
  }
};

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
