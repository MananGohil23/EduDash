const mongoose = require("mongoose");

const documentSchema = new mongoose.Schema(
  {
    // null for global (textbook) documents uploaded by an admin
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true
    },

    scope: {
      type: String,
      enum: ["global", "user"],
      required: true,
      default: "user",
      index: true
    },

    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200
    },

    originalName: {
      type: String,
      default: ""
    },

    mimeType: {
      type: String,
      default: ""
    },

    subjectId: {
      type: Number,
      default: null
    },

    subjectName: {
      type: String,
      default: ""
    },

    // Admin-defined category (e.g. "Research Papers"), used instead of a
    // subject for documents outside the built-in subject list.
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      default: null,
      index: true
    },

    categoryName: {
      type: String,
      default: ""
    },

    // 0-based index into the subject's chapter list, or null when whole-book
    chapterIndex: {
      type: Number,
      default: null
    },

    pageCount: {
      type: Number,
      default: 0
    },

    chunkCount: {
      type: Number,
      default: 0
    },

    embeddingModel: {
      type: String,
      default: ""
    },

    status: {
      type: String,
      enum: ["processing", "ready", "failed"],
      default: "processing",
      index: true
    },

    error: {
      type: String,
      default: ""
    },

    // Extracted page text kept only while ingesting / after a failure so the
    // document can be retried without re-uploading the original file.
    rawPages: {
      type: [{ page: Number, text: String }],
      default: undefined,
      select: false
    }
  },
  { timestamps: true }
);

documentSchema.index({ scope: 1, ownerId: 1, createdAt: -1 });

module.exports = mongoose.model("Document", documentSchema);
