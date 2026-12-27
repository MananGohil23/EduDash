const mongoose = require("mongoose");

// Citation snapshot stored with each assistant message so reopened chats can
// still show sources even if the underlying document is later deleted.
const sourceSchema = new mongoose.Schema(
  {
    index: Number,
    documentId: String,
    title: String,
    page: Number,
    subjectName: String,
    categoryName: String,
    scope: String
  },
  { _id: false }
);

const messageSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ["user", "assistant"],
      required: true
    },
    content: {
      type: String,
      default: ""
    },
    sources: {
      type: [sourceSchema],
      default: []
    },
    error: {
      type: Boolean,
      default: false
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  },
  { _id: false }
);

const conversationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },

    title: {
      type: String,
      default: "New chat",
      trim: true,
      maxlength: 80
    },

    // Filter used on the latest question: null = all sources, "none" = only
    // documents with no subject/category, number = built-in subject id.
    subjectId: {
      type: mongoose.Schema.Types.Mixed,
      default: null
    },

    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      default: null
    },

    messages: {
      type: [messageSchema],
      default: []
    }
  },
  { timestamps: true }
);

conversationSchema.index({ userId: 1, updatedAt: -1 });

module.exports = mongoose.model("Conversation", conversationSchema);
