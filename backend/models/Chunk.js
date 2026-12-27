const mongoose = require("mongoose");

const chunkSchema = new mongoose.Schema(
  {
    documentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Document",
      required: true
    },

    // Copied from the document so retrieval can filter without a join.
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },

    scope: {
      type: String,
      enum: ["global", "user"],
      required: true
    },

    subjectId: {
      type: Number,
      default: null
    },

    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      default: null
    },

    chapterIndex: {
      type: Number,
      default: null
    },

    page: {
      type: Number,
      default: null
    },

    chunkIndex: {
      type: Number,
      required: true
    },

    text: {
      type: String,
      required: true
    },

    embeddingModel: {
      type: String,
      default: ""
    },

    embedding: {
      type: [Number],
      default: undefined,
      select: false
    }
  },
  { timestamps: true }
);

chunkSchema.index({ documentId: 1, chunkIndex: 1 }, { unique: true });
chunkSchema.index({ scope: 1, ownerId: 1, subjectId: 1 });
chunkSchema.index({ scope: 1, ownerId: 1, categoryId: 1 });

module.exports = mongoose.model("Chunk", chunkSchema);
