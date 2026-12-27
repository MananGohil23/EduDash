const express = require("express");
const multer = require("multer");
const protect = require("../middleware/authMiddleware");
const {
  uploadDocument,
  listDocuments,
  deleteDocument,
  reprocessDocument,
  listCategories,
  createCategory,
  deleteCategory,
  listConversations,
  getConversation,
  renameConversation,
  deleteConversation,
  chat
} = require("../controllers/tutorController");

const router = express.Router();

const MAX_UPLOAD_MB = Number(process.env.TUTOR_MAX_UPLOAD_MB || 25);

// Files are kept in memory only: the extracted text is stored on the Document,
// never the original file, because Render's disk is ephemeral.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_UPLOAD_MB * 1024 * 1024,
    files: 1
  },
  fileFilter: (req, file, cb) => {
    if (/\.(pdf|txt|md)$/i.test(file.originalname || "")) {
      return cb(null, true);
    }

    cb(new Error("Only PDF, TXT and Markdown files are allowed."));
  }
});

const handleUpload = (req, res, next) => {
  upload.single("file")(req, res, (err) => {
    if (!err) return next();

    if (err.code === "LIMIT_FILE_SIZE") {
      return res
        .status(413)
        .json({ message: `File is too large (max ${MAX_UPLOAD_MB}MB).` });
    }

    return res.status(400).json({ message: err.message || "Upload failed." });
  });
};

router.post("/documents", protect, handleUpload, uploadDocument);
router.get("/documents", protect, listDocuments);
router.delete("/documents/:id", protect, deleteDocument);
router.post("/documents/:id/reprocess", protect, reprocessDocument);
router.get("/categories", protect, listCategories);
router.post("/categories", protect, createCategory);
router.delete("/categories/:id", protect, deleteCategory);
router.get("/conversations", protect, listConversations);
router.get("/conversations/:id", protect, getConversation);
router.patch("/conversations/:id", protect, renameConversation);
router.delete("/conversations/:id", protect, deleteConversation);
router.post("/chat", protect, chat);

module.exports = router;
