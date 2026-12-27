import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FaRobot,
  FaBook,
  FaFileUpload,
  FaPaperPlane,
  FaTrash,
  FaSyncAlt,
  FaFileAlt,
  FaExclamationTriangle,
  FaInfoCircle,
  FaGraduationCap,
  FaUser,
  FaSpinner,
  FaGlobe,
  FaPlus,
  FaTags,
  FaTimes,
  FaHistory,
  FaCheck,
  FaPen,
} from "react-icons/fa";
import { createPortal } from "react-dom";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { SUBJECTS } from "../../subjects/subjectData";
import {
  getTutorDocuments,
  getTutorCategories,
  createTutorCategory,
  deleteTutorCategory,
  getTutorConversations,
  getTutorConversation,
  renameTutorConversation,
  deleteTutorConversation,
  uploadTutorDocument,
  deleteTutorDocument,
  reprocessTutorDocument,
  streamTutorChat,
} from "../../services/tutorService";

// target: "" = not specific, "subject:<id>", "category:<id>", "__new__" (admin)
const emptyUpload = {
  file: null,
  title: "",
  target: "",
  chapterIndex: "",
  newCategoryName: "",
  scope: "user",
};

const REMARK_PLUGINS = [remarkGfm];

const STARTERS = [
  "Summarize the key points of this topic.",
  "Explain it with a simple example.",
  "Give me a practice question to test my understanding.",
];

const filterFromConversation = (conversation) => {
  if (conversation.categoryId) return `category:${conversation.categoryId}`;
  if (conversation.subjectId === "none") return "none";
  if (
    conversation.subjectId !== null &&
    conversation.subjectId !== undefined &&
    conversation.subjectId !== ""
  ) {
    return `subject:${conversation.subjectId}`;
  }
  return "";
};

const formatConversationDate = (value) => {
  if (!value) return "";
  const date = new Date(value);
  const minutes = Math.floor((Date.now() - date.getTime()) / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString(undefined, { day: "numeric", month: "short" });
};

const Tutor = () => {
  const [documents, setDocuments] = useState([]);
  const [canUploadGlobal, setCanUploadGlobal] = useState(false);
  const [limits, setLimits] = useState({ maxUserDocs: 15, dailyChats: 20 });
  const [loadingDocs, setLoadingDocs] = useState(true);
  const [docError, setDocError] = useState("");
  const [actionError, setActionError] = useState("");

  const [upload, setUpload] = useState(emptyUpload);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef(null);

  const [categories, setCategories] = useState([]);
  const [categoriesLoaded, setCategoriesLoaded] = useState(false);
  const [categoryError, setCategoryError] = useState("");
  const [newCategoryName, setNewCategoryName] = useState("");
  const [addingCategory, setAddingCategory] = useState(false);
  const [deletingCategoryId, setDeletingCategoryId] = useState(null);

  const [conversations, setConversations] = useState([]);
  const [historyLimits, setHistoryLimits] = useState({
    maxConversations: 50,
    maxMessages: 200,
  });
  const [loadingConversations, setLoadingConversations] = useState(true);
  const [conversationError, setConversationError] = useState("");
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [openingConversationId, setOpeningConversationId] = useState(null);
  const [conversationBusyId, setConversationBusyId] = useState(null);
  const [confirmDeleteConversationId, setConfirmDeleteConversationId] = useState(null);
  const [renamingConversationId, setRenamingConversationId] = useState(null);
  const [renameDraft, setRenameDraft] = useState("");

  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [chatFilter, setChatFilter] = useState("");
  const [activePanel, setActivePanel] = useState(null);
  const messagesEndRef = useRef(null);
  const abortRef = useRef(null);

  const loadDocuments = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoadingDocs(true);

    try {
      const data = await getTutorDocuments();
      setDocuments(data.documents || []);
      setCanUploadGlobal(Boolean(data.canUploadGlobal));
      if (data.limits) setLimits(data.limits);
      setDocError("");
    } catch (err) {
      console.error(err);
      if (!silent) {
        setDocError(
          err.response?.data?.message ||
            "Could not load your documents. Please refresh and try again."
        );
      }
    } finally {
      if (!silent) setLoadingDocs(false);
    }
  }, []);

  const loadCategories = useCallback(async () => {
    try {
      const data = await getTutorCategories();
      setCategories(data.categories || []);
      setCategoryError("");
    } catch (err) {
      console.error(err);
      setCategoryError(
        err.response?.data?.message || "Could not load categories."
      );
    } finally {
      setCategoriesLoaded(true);
    }
  }, []);

  const loadConversations = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoadingConversations(true);

    try {
      const data = await getTutorConversations();
      setConversations(data.conversations || []);
      if (data.limits) setHistoryLimits(data.limits);
      setConversationError("");
    } catch (err) {
      console.error(err);
      if (!silent) {
        setConversationError(
          err.response?.data?.message || "Could not load chat history."
        );
      }
    } finally {
      if (!silent) setLoadingConversations(false);
    }
  }, []);

  useEffect(() => {
    loadDocuments();
    loadCategories();
    loadConversations();
  }, [loadDocuments, loadCategories, loadConversations]);

  // Clear a selected category filter if that category was deleted.
  useEffect(() => {
    if (!categoriesLoaded || !chatFilter.startsWith("category:")) return;
    const id = chatFilter.slice("category:".length);
    if (!categories.some((category) => category._id === id)) {
      setChatFilter("");
    }
  }, [categories, categoriesLoaded, chatFilter]);

  const hasProcessing = documents.some((doc) => doc.status === "processing");

  useEffect(() => {
    if (!hasProcessing) return undefined;

    const timer = setInterval(() => {
      loadDocuments({ silent: true });
    }, 3000);

    return () => clearInterval(timer);
  }, [hasProcessing, loadDocuments]);

  useEffect(() => {
    if (!canUploadGlobal && upload.scope === "global") {
      setUpload((current) => ({ ...current, scope: "user" }));
    }
  }, [canUploadGlobal, upload.scope]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  // Drawer behavior: lock page scroll and close on Escape while a panel is open.
  useEffect(() => {
    if (!activePanel) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") setActivePanel(null);
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [activePanel]);

  useEffect(() => {
    if (!canUploadGlobal && activePanel === "categories") {
      setActivePanel(null);
    }
  }, [canUploadGlobal, activePanel]);

  const textbooks = useMemo(
    () => documents.filter((doc) => doc.scope === "global"),
    [documents]
  );

  const myDocuments = useMemo(
    () => documents.filter((doc) => doc.scope === "user"),
    [documents]
  );

  const readyCount = useMemo(
    () => documents.filter((doc) => doc.status === "ready").length,
    [documents]
  );

  const activeConversation = useMemo(
    () =>
      conversations.find(
        (conversation) => conversation._id === activeConversationId
      ) || null,
    [conversations, activeConversationId]
  );

  const selectedSubject = useMemo(() => {
    if (!upload.target.startsWith("subject:")) return null;
    const id = upload.target.slice("subject:".length);
    return SUBJECTS.find((subject) => String(subject.id) === id) || null;
  }, [upload.target]);

  // ---------- Library actions ----------

  const pickFile = (file) => {
    if (!file) return;

    setUploadError("");

    if (!/\.(pdf|txt|md)$/i.test(file.name)) {
      setUploadError("Only PDF, TXT and Markdown files are supported.");
      return;
    }

    setUpload((current) => ({
      ...current,
      file,
      title:
        current.title ||
        file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " "),
    }));
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    pickFile(e.dataTransfer.files?.[0]);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setDragActive(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setDragActive(false);
  };

  const handleUpload = async (e) => {
    e.preventDefault();

    if (!upload.file) {
      setUploadError("Choose a PDF, TXT or Markdown file first.");
      return;
    }

    const payload = {
      file: upload.file,
      title: upload.title.trim(),
      scope: upload.scope,
    };

    if (upload.target.startsWith("subject:")) {
      payload.subjectId = upload.target.slice("subject:".length);
      if (upload.chapterIndex !== "") payload.chapterIndex = upload.chapterIndex;
    } else if (upload.target.startsWith("category:")) {
      payload.categoryId = upload.target.slice("category:".length);
    } else if (upload.target === "__new__") {
      const name = upload.newCategoryName.trim();
      if (name.length < 2) {
        setUploadError("Enter a name for the new category (at least 2 characters).");
        return;
      }
      payload.categoryName = name;
    }

    setUploadError("");
    setUploading(true);

    try {
      await uploadTutorDocument(payload);

      setUpload({ ...emptyUpload, scope: canUploadGlobal ? upload.scope : "user" });
      if (fileInputRef.current) fileInputRef.current.value = "";
      await Promise.all([loadDocuments({ silent: true }), loadCategories()]);
      // Show ingestion progress in the Library panel.
      setActivePanel("library");
    } catch (err) {
      console.error(err);
      setUploadError(err.response?.data?.message || "Upload failed. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id) => {
    setActionError("");
    setBusyId(id);

    try {
      await deleteTutorDocument(id);
      setConfirmDeleteId(null);
      await loadDocuments({ silent: true });
    } catch (err) {
      console.error(err);
      setActionError(
        err.response?.data?.message ||
          "Could not delete the document. Please try again."
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleReprocess = async (id) => {
    setActionError("");
    setBusyId(id);

    try {
      await reprocessTutorDocument(id);
      await loadDocuments({ silent: true });
    } catch (err) {
      console.error(err);
      setActionError(
        err.response?.data?.message ||
          "Could not retry processing this document."
      );
    } finally {
      setBusyId(null);
    }
  };

  // ---------- Categories ----------

  const handleAddCategory = async (e) => {
    e.preventDefault();
    const name = newCategoryName.trim();

    if (name.length < 2) {
      setCategoryError("Category names must be at least 2 characters.");
      return;
    }

    setCategoryError("");
    setAddingCategory(true);

    try {
      await createTutorCategory(name);
      setNewCategoryName("");
      await loadCategories();
    } catch (err) {
      console.error(err);
      setCategoryError(
        err.response?.data?.message ||
          "Could not create the category. Please try again."
      );
    } finally {
      setAddingCategory(false);
    }
  };

  const handleDeleteCategory = async (category) => {
    setCategoryError("");
    setDeletingCategoryId(category._id);

    try {
      await deleteTutorCategory(category._id);
      if (chatFilter === `category:${category._id}`) setChatFilter("");
      if (upload.target === `category:${category._id}`) {
        setUpload((current) => ({ ...current, target: "" }));
      }
      await loadCategories();
    } catch (err) {
      console.error(err);
      setCategoryError(
        err.response?.data?.message ||
          "Could not delete the category. Please try again."
      );
    } finally {
      setDeletingCategoryId(null);
    }
  };

  // ---------- Conversations (chat history) ----------

  const handleNewChat = () => {
    if (sending) return;

    setActiveConversationId(null);
    setMessages([]);
    setInput("");
    setChatFilter("");
    setConfirmDeleteConversationId(null);
    setRenamingConversationId(null);
    setRenameDraft("");
    setConversationError("");
    setActivePanel(null);
  };

  const handleOpenConversation = async (conversation) => {
    if (sending) return;

    setOpeningConversationId(conversation._id);
    setConversationError("");

    try {
      const data = await getTutorConversation(conversation._id);
      const loaded = data.conversation;

      setActiveConversationId(loaded._id);
      setMessages(
        (loaded.messages || []).map((message, index) => ({
          id: `${loaded._id}-${index}`,
          role: message.role,
          content: message.content || "",
          sources: message.sources || [],
          error: Boolean(message.error),
          pending: false,
        }))
      );
      setChatFilter(filterFromConversation(loaded));
      setConfirmDeleteConversationId(null);
      setRenamingConversationId(null);
      setRenameDraft("");
      setActivePanel(null);
    } catch (err) {
      console.error(err);
      setConversationError(
        err.response?.data?.message || "Could not load that chat."
      );
    } finally {
      setOpeningConversationId(null);
    }
  };

  const startRenameConversation = (conversation) => {
    setConversationError("");
    setRenamingConversationId(conversation._id);
    setRenameDraft(conversation.title || "");
  };

  const handleRenameConversation = async (e, id) => {
    e.preventDefault();
    const title = renameDraft.replace(/\s+/g, " ").trim();

    if (!title) {
      setConversationError("Title cannot be empty.");
      return;
    }

    setConversationBusyId(id);
    setConversationError("");

    try {
      const data = await renameTutorConversation(id, title);
      const savedTitle = data.conversation?.title || title;

      setConversations((prev) =>
        prev.map((conversation) =>
          conversation._id === id
            ? { ...conversation, title: savedTitle }
            : conversation
        )
      );
      setRenamingConversationId(null);
      setRenameDraft("");
    } catch (err) {
      console.error(err);
      setConversationError(
        err.response?.data?.message || "Could not rename this chat."
      );
    } finally {
      setConversationBusyId(null);
    }
  };

  const handleDeleteConversation = async (id) => {
    setConversationBusyId(id);
    setConversationError("");

    try {
      await deleteTutorConversation(id);
      setConversations((prev) =>
        prev.filter((conversation) => conversation._id !== id)
      );
      setConfirmDeleteConversationId(null);

      if (activeConversationId === id) {
        setActiveConversationId(null);
        setMessages([]);
        setChatFilter("");
      }

      if (renamingConversationId === id) {
        setRenamingConversationId(null);
        setRenameDraft("");
      }
    } catch (err) {
      console.error(err);
      setConversationError(
        err.response?.data?.message || "Could not delete this chat."
      );
    } finally {
      setConversationBusyId(null);
    }
  };

  // ---------- Chat ----------

  const sendMessage = async (text) => {
    const question = (text ?? input).trim();

    if (!question || sending) return;

    setInput("");

    let subjectId;
    let categoryId;

    if (chatFilter === "none") {
      subjectId = "none";
    } else if (chatFilter.startsWith("subject:")) {
      subjectId = chatFilter.slice("subject:".length);
    } else if (chatFilter.startsWith("category:")) {
      categoryId = chatFilter.slice("category:".length);
    }

    const history = messages
      .filter((message) => !message.error && message.content.trim())
      .slice(-6)
      .map((message) => ({ role: message.role, content: message.content }));

    const userMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: question,
    };

    const assistantId = `a-${Date.now()}`;
    const assistantMessage = {
      id: assistantId,
      role: "assistant",
      content: "",
      sources: [],
      pending: true,
    };

    setMessages((prev) => [...prev, userMessage, assistantMessage]);
    setSending(true);

    const controller = new AbortController();
    abortRef.current = controller;

    const updateAssistant = (updater) => {
      setMessages((prev) =>
        prev.map((message) =>
          message.id === assistantId ? updater(message) : message
        )
      );
    };

    try {
      await streamTutorChat({
        message: question,
        subjectId,
        categoryId,
        conversationId: activeConversationId || undefined,
        history,
        signal: controller.signal,
        onConversation: (info) => {
          if (!info?.conversationId) return;

          setActiveConversationId(info.conversationId);
          setConversations((prev) => {
            const exists = prev.some(
              (conversation) => conversation._id === info.conversationId
            );

            if (exists) {
              return prev.map((conversation) =>
                conversation._id === info.conversationId
                  ? { ...conversation, title: info.title || conversation.title }
                  : conversation
              );
            }

            return [
              {
                _id: info.conversationId,
                title: info.title || "New chat",
                updatedAt: new Date().toISOString(),
                messageCount: 2,
                subjectId: null,
                categoryId: null,
              },
              ...prev,
            ];
          });
        },
        onSources: (sources) =>
          updateAssistant((message) => ({ ...message, sources })),
        onDelta: (chunk) =>
          updateAssistant((message) => ({
            ...message,
            content: message.content + chunk,
          })),
      });

      updateAssistant((message) => ({ ...message, pending: false }));
    } catch (err) {
      if (err.name === "AbortError") {
        updateAssistant((message) => ({ ...message, pending: false }));
      } else {
        console.error(err);
        updateAssistant((message) => ({
          ...message,
          pending: false,
          error: true,
          content:
            message.content ||
            err.message ||
            "Something went wrong while getting the answer.",
        }));
      }
    } finally {
      setSending(false);
      abortRef.current = null;
      loadConversations({ silent: true });
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage();
  };

  // ---------- Render helpers ----------

  const renderDocument = (doc) => {
    const isBusy = busyId === doc._id;
    // Admins manage admin-uploaded docs; users manage only their own uploads.
    const canManage = Boolean(doc.canManage);

    const statusBadge =
      doc.status === "ready"
        ? { label: "Ready", cls: "nb-badge-success" }
        : doc.status === "failed"
        ? { label: "Failed", cls: "nb-badge-danger" }
        : { label: "Processing", cls: "nb-badge-warning" };

    const meta = [
      doc.categoryName || doc.subjectName,
      doc.subjectId && doc.chapterIndex !== null && doc.chapterIndex !== undefined
        ? `Ch. ${doc.chapterIndex + 1}`
        : null,
      doc.pageCount ? `${doc.pageCount} p.` : null,
    ]
      .filter(Boolean)
      .join(" · ");

    return (
      <li key={doc._id} className="rounded-brutal border-[3px] border-line bg-card p-3">
        <div className="flex items-start gap-2.5">
          <span className="nb-tile h-8 w-8 shrink-0 text-[11px]">
            <FaFileAlt />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-extrabold text-ink" title={doc.title}>
              {doc.title}
            </p>
            <p className="nb-mono mt-0.5 truncate text-[10px] font-medium uppercase tracking-wide text-muted">
              {meta || "General"}
            </p>
          </div>
          <span className={`nb-badge ${statusBadge.cls}`}>
            {doc.status === "processing" && (
              <FaSpinner className="mr-1 inline animate-spin" />
            )}
            {statusBadge.label}
          </span>
        </div>

        {doc.status === "ready" && (
          <p className="nb-mono mt-2 text-[10px] font-medium text-muted">
            {doc.chunkCount} passages indexed
          </p>
        )}

        {doc.status === "processing" && (
          <p className="mt-2 text-[11px] text-muted">
            Extracting text and building the index. This can take a minute for large books.
          </p>
        )}

        {doc.status === "failed" && doc.error && (
          <p className="mt-2 rounded-brutal-sm border-2 border-line bg-surface-2 px-2 py-1.5 text-[11px] font-semibold text-ink">
            <FaExclamationTriangle className="nb-text-danger mr-1.5 inline" />
            {doc.error}
          </p>
        )}

        {canManage && (
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            {doc.status === "failed" && (
              <button
                type="button"
                onClick={() => handleReprocess(doc._id)}
                disabled={isBusy}
                className="nb-btn nb-btn-ink nb-btn-sm"
              >
                {isBusy ? (
                  <FaSpinner className="animate-spin" />
                ) : (
                  <FaSyncAlt className="h-3 w-3" />
                )}
                Retry
              </button>
            )}

            {confirmDeleteId === doc._id ? (
              <>
                <button
                  type="button"
                  onClick={() => handleDelete(doc._id)}
                  disabled={isBusy}
                  className="nb-btn nb-btn-danger nb-btn-sm"
                >
                  {isBusy ? (
                    <FaSpinner className="animate-spin" />
                  ) : (
                    <FaTrash className="h-3 w-3" />
                  )}
                  Confirm delete
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(null)}
                  disabled={isBusy}
                  className="nb-btn nb-btn-sm"
                >
                  Cancel
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDeleteId(doc._id)}
                className="nb-btn nb-btn-delete nb-btn-sm"
                aria-label={`Delete ${doc.title}`}
              >
                <FaTrash className="h-3 w-3" />
                Delete
              </button>
            )}
          </div>
        )}
      </li>
    );
  };

  const tabs = [
    { id: "history", label: "History", icon: FaHistory, count: conversations.length },
    { id: "upload", label: "Add material", icon: FaFileUpload },
    { id: "library", label: "Library", icon: FaBook, count: documents.length },
    ...(canUploadGlobal
      ? [{ id: "categories", label: "Categories", icon: FaTags, count: categories.length }]
      : []),
  ];

  const activePanelMeta =
    {
      history: {
        title: "Chat history",
        subtitle: `${conversations.length} of ${historyLimits.maxConversations} saved chats`,
      },
      upload: {
        title: "Add material",
        subtitle: `PDF, TXT or Markdown · up to ${limits.maxUploadMb || 25} MB`,
      },
      library: {
        title: "Library",
        subtitle: "Sources the tutor can search",
      },
      categories: {
        title: "Categories",
        subtitle: "Custom search filters for documents",
      },
    }[activePanel] || null;

  const renderTabStrip = (inDrawer) => (
    <div
      role="tablist"
      aria-label="Tutor tools"
      className={
        inDrawer
          ? "flex flex-wrap items-center gap-1.5"
          : "flex flex-wrap items-center gap-2"
      }
    >
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const selected = activePanel === tab.id;

        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls="tutor-tabpanel"
            onClick={() =>
              inDrawer
                ? setActivePanel(tab.id)
                : setActivePanel((current) =>
                    current === tab.id ? null : tab.id
                  )
            }
            className={`nb-btn nb-btn-sm ${selected ? "nb-btn-ink" : ""}`}
          >
            <Icon className="h-3 w-3" />
            {tab.label}
            {typeof tab.count === "number" && (
              <span className="nb-mono rounded-brutal-sm border-2 border-current px-1 text-[10px] leading-tight">
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="space-y-4">
      <section className="nb-card overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 p-4 sm:p-5">
          <span className="nb-tile nb-tile-primary h-10 w-10 text-base">
            <FaRobot />
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="nb-h2 text-[21px]">AI Tutor</h1>
            <p className="mt-0.5 text-[12px] text-muted">
              Ask questions about your textbooks and notes. Answers cite the exact sources.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <span className="nb-badge nb-badge-success">
              {readyCount} ready source{readyCount === 1 ? "" : "s"}
            </span>
            <span className="nb-badge">{limits.dailyChats} questions / day</span>
          </div>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-2">
        {renderTabStrip(false)}
        <button
          type="button"
          onClick={handleNewChat}
          disabled={sending}
          className="nb-btn nb-btn-primary nb-btn-sm"
        >
          <FaPlus className="h-3 w-3" /> New chat
        </button>
      </div>

      {activePanel &&
        createPortal(
          <div
            className="fixed inset-0 z-50"
            role="dialog"
            aria-modal="true"
            aria-label={activePanelMeta ? activePanelMeta.title : "Tutor panel"}
          >
            <div
              className="nb-overlay absolute inset-0"
              onClick={() => setActivePanel(null)}
              aria-hidden="true"
            />
            <aside
              id="tutor-tabpanel"
              role="tabpanel"
              className="nb-drawer nb-animate-in absolute right-0 top-0 flex h-full w-full max-w-[27rem] flex-col overflow-hidden"
            >
              <div className="flex items-center gap-2 border-b-[3px] border-line bg-surface-2 px-4 py-3">
                <div className="min-w-0 flex-1">{renderTabStrip(true)}</div>
                <button
                  type="button"
                  onClick={() => setActivePanel(null)}
                  className="nb-btn nb-btn-icon nb-btn-sm shrink-0"
                  aria-label="Close panel"
                >
                  <FaTimes />
                </button>
              </div>

              <div className="flex-1 space-y-4 overflow-y-auto p-4">
                {activePanel === "history" && (
          <section className="nb-card overflow-hidden">
            <div className="flex items-center gap-3 border-b-[3px] border-line bg-surface-2 px-5 py-4">
              <span className="nb-tile nb-tile-secondary h-9 w-9 text-sm">
                <FaHistory />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="nb-h3 text-[16px]">Chat history</h2>
                <p className="text-[12px] text-muted">
                  {conversations.length} of {historyLimits.maxConversations} saved chats
                </p>
              </div>
              <button
                type="button"
                onClick={handleNewChat}
                disabled={sending}
                className="nb-btn nb-btn-primary nb-btn-sm"
              >
                <FaPlus className="h-3 w-3" /> New
              </button>
            </div>

            <div className="space-y-2.5 p-4">
              {conversationError && (
                <div className="nb-alert nb-alert-error">
                  <FaExclamationTriangle className="shrink-0" />
                  <span>{conversationError}</span>
                </div>
              )}

              {loadingConversations && (
                <p className="flex items-center gap-2 text-[12px] font-bold text-muted">
                  <FaSpinner className="animate-spin" /> Loading chats…
                </p>
              )}

              {!loadingConversations && conversations.length === 0 && (
                <p className="text-[12px] text-muted">
                  No saved chats yet. Ask a question and it will appear here.
                </p>
              )}

              {!loadingConversations && conversations.length > 0 && (
                <ul className="space-y-2.5 pr-1">
                  {conversations.map((conversation) => {
                    const isActive = activeConversationId === conversation._id;
                    const isRenaming = renamingConversationId === conversation._id;
                    const isBusy = conversationBusyId === conversation._id;
                    const isOpening = openingConversationId === conversation._id;

                    return (
                      <li
                        key={conversation._id}
                        className={`rounded-brutal border-[3px] border-line bg-card p-2.5 ${
                          isActive ? "!bg-primary shadow-brutal-sm" : ""
                        }`}
                      >
                        {isRenaming ? (
                          <form
                            onSubmit={(e) => handleRenameConversation(e, conversation._id)}
                            className="flex items-center gap-1.5"
                          >
                            <label htmlFor={`rename-${conversation._id}`} className="sr-only">
                              Chat title
                            </label>
                            <input
                              id={`rename-${conversation._id}`}
                              value={renameDraft}
                              onChange={(e) => setRenameDraft(e.target.value)}
                              maxLength={80}
                              autoFocus
                              className="nb-input !h-8 min-w-0 flex-1 !py-1 text-[12px]"
                            />
                            <button
                              type="submit"
                              disabled={isBusy || !renameDraft.trim()}
                              className="nb-btn nb-btn-ink nb-btn-sm"
                              aria-label="Save title"
                            >
                              {isBusy ? (
                                <FaSpinner className="animate-spin" />
                              ) : (
                                <FaCheck />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setRenamingConversationId(null);
                                setRenameDraft("");
                              }}
                              disabled={isBusy}
                              className="nb-btn nb-btn-sm"
                              aria-label="Cancel rename"
                            >
                              <FaTimes />
                            </button>
                          </form>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => handleOpenConversation(conversation)}
                              disabled={sending || isOpening}
                              className="block w-full text-left"
                              title={conversation.title}
                            >
                              <span
                                className={`block truncate text-[12px] font-extrabold ${
                                  isActive ? "text-on-primary" : "text-ink"
                                }`}
                              >
                                {isOpening ? "Opening…" : conversation.title}
                              </span>
                              <span
                                className={`nb-mono mt-0.5 block text-[10px] font-medium uppercase tracking-wide ${
                                  isActive ? "text-on-primary" : "text-muted"
                                }`}
                              >
                                {formatConversationDate(conversation.updatedAt)} ·{" "}
                                {conversation.messageCount} message
                                {conversation.messageCount === 1 ? "" : "s"}
                              </span>
                            </button>

                            <div className="mt-2 flex flex-wrap items-center gap-1.5">
                              {confirmDeleteConversationId === conversation._id ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteConversation(conversation._id)}
                                    disabled={isBusy}
                                    className="nb-btn nb-btn-danger nb-btn-sm"
                                  >
                                    {isBusy ? (
                                      <FaSpinner className="animate-spin" />
                                    ) : (
                                      <FaTrash className="h-3 w-3" />
                                    )}
                                    Confirm delete
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteConversationId(null)}
                                    disabled={isBusy}
                                    className="nb-btn nb-btn-sm"
                                  >
                                    Cancel
                                  </button>
                                </>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => startRenameConversation(conversation)}
                                    disabled={sending}
                                    className="nb-btn nb-btn-sm"
                                    aria-label={`Rename ${conversation.title}`}
                                  >
                                    <FaPen className="h-2.5 w-2.5" /> Rename
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setConfirmDeleteConversationId(conversation._id)
                                    }
                                    disabled={sending}
                                    className="nb-btn nb-btn-delete nb-btn-sm"
                                    aria-label={`Delete ${conversation.title}`}
                                  >
                                    <FaTrash className="h-2.5 w-2.5" /> Delete
                                  </button>
                                </>
                              )}
                            </div>
                          </>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </section>
                )}

                {activePanel === "upload" && (
          <section className="nb-card overflow-hidden">
            <div className="flex items-center gap-3 border-b-[3px] border-line bg-surface-2 px-5 py-4">
              <span className="nb-tile nb-tile-primary h-9 w-9 text-sm">
                <FaFileUpload />
              </span>
              <div>
                <h2 className="nb-h3 text-[16px]">Add material</h2>
                <p className="text-[12px] text-muted">
                  PDF, TXT or Markdown · up to {limits.maxUploadMb || 25} MB
                </p>
              </div>
            </div>

            <form onSubmit={handleUpload} className="space-y-4 p-5">
              {uploadError && (
                <div className="nb-alert nb-alert-error">
                  <FaExclamationTriangle className="shrink-0" />
                  <span>{uploadError}</span>
                </div>
              )}

              {canUploadGlobal && (
                <div>
                  <span className="nb-label mb-1.5">Visibility</span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setUpload((current) => ({ ...current, scope: "user" }))}
                      aria-pressed={upload.scope === "user"}
                      className={`nb-choice px-3 py-2 text-left text-[12px] font-bold ${
                        upload.scope === "user" ? "is-active" : ""
                      }`}
                    >
                      <FaUser className="mr-1.5 inline h-3 w-3" />
                      Just me
                    </button>
                    <button
                      type="button"
                      onClick={() => setUpload((current) => ({ ...current, scope: "global" }))}
                      aria-pressed={upload.scope === "global"}
                      className={`nb-choice px-3 py-2 text-left text-[12px] font-bold ${
                        upload.scope === "global" ? "is-active" : ""
                      }`}
                    >
                      <FaGlobe className="mr-1.5 inline h-3 w-3" />
                      Textbook
                    </button>
                  </div>
                  {upload.scope === "global" && (
                    <p className="mt-1.5 text-[11px] text-muted">
                      Shared textbooks are searchable by every student.
                    </p>
                  )}
                </div>
              )}

              <label
                htmlFor="tutor-file"
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                className={`nb-dropzone flex cursor-pointer flex-col items-center justify-center gap-1.5 px-4 py-6 text-center ${
                  dragActive ? "is-active" : ""
                }`}
              >
                <FaFileUpload className="h-5 w-5" />
                <span className="nb-dropzone-title text-[13px] font-extrabold text-ink">
                  {upload.file ? upload.file.name : "Drop a file or click to browse"}
                </span>
                <span className="nb-dropzone-copy text-[11px] text-muted">
                  {upload.file
                    ? `${(upload.file.size / (1024 * 1024)).toFixed(2)} MB`
                    : "PDF, TXT, MD"}
                </span>
                <input
                  id="tutor-file"
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.txt,.md,application/pdf,text/plain,text/markdown"
                  className="sr-only"
                  onChange={(e) => {
                    pickFile(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </label>

              <div>
                <label htmlFor="tutor-title" className="nb-label mb-1.5">
                  Title (optional)
                </label>
                <input
                  id="tutor-title"
                  value={upload.title}
                  onChange={(e) =>
                    setUpload((current) => ({ ...current, title: e.target.value }))
                  }
                  placeholder="e.g. Physics Chapter 3 Notes"
                  maxLength={200}
                  className="nb-input"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="tutor-subject" className="nb-label mb-1.5">
                    Subject / Category
                  </label>
                  <select
                    id="tutor-subject"
                    value={upload.target}
                    onChange={(e) =>
                      setUpload((current) => ({
                        ...current,
                        target: e.target.value,
                        chapterIndex: "",
                        newCategoryName:
                          e.target.value === "__new__" ? current.newCategoryName : "",
                      }))
                    }
                    className="nb-input"
                  >
                    <option value="">Not specific</option>
                    <optgroup label="Subjects">
                      {SUBJECTS.map((subject) => (
                        <option key={subject.id} value={`subject:${subject.id}`}>
                          {subject.name}
                        </option>
                      ))}
                    </optgroup>
                    {categories.length > 0 && (
                      <optgroup label="Categories">
                        {categories.map((category) => (
                          <option
                            key={category._id}
                            value={`category:${category._id}`}
                          >
                            {category.name}
                          </option>
                        ))}
                      </optgroup>
                    )}
                    {canUploadGlobal && (
                      <option value="__new__">+ New category…</option>
                    )}
                  </select>
                </div>
                <div>
                  <label htmlFor="tutor-chapter" className="nb-label mb-1.5">
                    Chapter
                  </label>
                  <select
                    id="tutor-chapter"
                    value={upload.chapterIndex}
                    disabled={!selectedSubject}
                    onChange={(e) =>
                      setUpload((current) => ({
                        ...current,
                        chapterIndex: e.target.value,
                      }))
                    }
                    className="nb-input disabled:opacity-60"
                  >
                    <option value="">
                      {selectedSubject ? "Whole book" : "Not applicable"}
                    </option>
                    {(selectedSubject?.chapters || []).map((chapter, index) => (
                      <option key={chapter} value={index}>
                        {index + 1}. {chapter.length > 26 ? `${chapter.slice(0, 26)}…` : chapter}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {upload.target === "__new__" && (
                <div>
                  <label htmlFor="tutor-new-category" className="nb-label mb-1.5">
                    New category name
                  </label>
                  <input
                    id="tutor-new-category"
                    value={upload.newCategoryName}
                    onChange={(e) =>
                      setUpload((current) => ({
                        ...current,
                        newCategoryName: e.target.value,
                      }))
                    }
                    placeholder="e.g. Research Papers"
                    maxLength={40}
                    className="nb-input"
                  />
                  <p className="mt-1.5 text-[11px] text-muted">
                    Created for everyone and added as a search filter. Only admins
                    can add categories.
                  </p>
                </div>
              )}

              <button
                type="submit"
                disabled={uploading}
                className="nb-btn nb-btn-primary nb-btn-block"
              >
                {uploading ? (
                  <>
                    <FaSpinner className="animate-spin" /> Uploading…
                  </>
                ) : (
                  <>
                    <FaFileUpload className="h-3.5 w-3.5" /> Upload &amp; ingest
                  </>
                )}
              </button>

              <p className="text-[11px] leading-relaxed text-muted">
                Text is extracted and indexed for search. Scanned PDFs without
                selectable text aren't supported yet.
              </p>
            </form>
          </section>
                )}

                {activePanel === "categories" && canUploadGlobal && (
            <section className="nb-card overflow-hidden">
              <div className="flex items-center gap-3 border-b-[3px] border-line bg-surface-2 px-5 py-4">
                <span className="nb-tile nb-tile-warning h-9 w-9 text-sm">
                  <FaTags />
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="nb-h3 text-[16px]">Categories</h2>
                  <p className="text-[12px] text-muted">
                    Custom search filters for documents
                  </p>
                </div>
                <span className="nb-badge">{categories.length}</span>
              </div>

              <div className="space-y-3 p-5">
                {categoryError && (
                  <div className="nb-alert nb-alert-error">
                    <FaExclamationTriangle className="shrink-0" />
                    <span>{categoryError}</span>
                  </div>
                )}

                <form onSubmit={handleAddCategory} className="flex items-center gap-2">
                  <label htmlFor="tutor-category-name" className="sr-only">
                    New category name
                  </label>
                  <input
                    id="tutor-category-name"
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    placeholder="e.g. Research Papers"
                    maxLength={40}
                    className="nb-input flex-1"
                  />
                  <button
                    type="submit"
                    disabled={addingCategory || !newCategoryName.trim()}
                    className="nb-btn nb-btn-primary shrink-0"
                  >
                    {addingCategory ? (
                      <FaSpinner className="animate-spin" />
                    ) : (
                      <FaPlus className="h-3 w-3" />
                    )}
                    Add
                  </button>
                </form>

                {categories.length === 0 ? (
                  <p className="text-[11px] text-muted">
                    No custom categories yet. Add one to file documents like
                    research papers separately from subjects.
                  </p>
                ) : (
                  <ul className="flex flex-wrap gap-2">
                    {categories.map((category) => (
                      <li
                        key={category._id}
                        className="inline-flex items-center gap-2 rounded-brutal-sm border-2 border-line bg-card px-2 py-1"
                      >
                        <span className="text-[12px] font-bold text-ink">
                          {category.name}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteCategory(category)}
                          disabled={deletingCategoryId === category._id}
                          aria-label={`Delete category ${category.name}`}
                          title="Delete category"
                          className="inline-flex h-4 w-4 items-center justify-center rounded-brutal-sm border-2 border-line text-[9px] text-ink"
                        >
                          {deletingCategoryId === category._id ? (
                            <FaSpinner className="animate-spin" />
                          ) : (
                            <FaTimes />
                          )}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          )}

                {activePanel === "library" && (
          <section className="nb-card overflow-hidden">
            <div className="flex items-center gap-3 border-b-[3px] border-line bg-surface-2 px-5 py-4">
              <span className="nb-tile nb-tile-secondary h-9 w-9 text-sm">
                <FaBook />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="nb-h3 text-[16px]">Library</h2>
                <p className="text-[12px] text-muted">Sources the tutor can search</p>
              </div>
              <span className="nb-badge">{documents.length}</span>
            </div>

            <div className="space-y-4 p-5">
              {docError && (
                <div className="nb-alert nb-alert-error">
                  <FaExclamationTriangle className="shrink-0" />
                  <span>{docError}</span>
                </div>
              )}
              {actionError && (
                <div className="nb-alert nb-alert-error">
                  <FaExclamationTriangle className="shrink-0" />
                  <span>{actionError}</span>
                </div>
              )}

              {loadingDocs && (
                <p className="flex items-center gap-2 text-[13px] font-bold text-muted">
                  <FaSpinner className="animate-spin" /> Loading library…
                </p>
              )}

              {!loadingDocs && documents.length === 0 && (
                <div className="nb-note">
                  <FaInfoCircle className="mt-0.5 shrink-0 text-secondary" />
                  <span>
                    No documents yet. Upload a chapter or your notes to start
                    asking questions.
                  </span>
                </div>
              )}

              {!loadingDocs && textbooks.length > 0 && (
                <div>
                  <p className="nb-kicker mb-2">Admin uploaded</p>
                  <ul className="space-y-2.5">{textbooks.map(renderDocument)}</ul>
                </div>
              )}

              {!loadingDocs && myDocuments.length > 0 && (
                <div>
                  <p className="nb-kicker mb-2">User uploaded</p>
                  <ul className="space-y-2.5">{myDocuments.map(renderDocument)}</ul>
                </div>
              )}

              {!loadingDocs && myDocuments.length > 0 && (
                <p className="text-[11px] text-muted">
                  {myDocuments.length} of {limits.maxUserDocs} uploads used.
                </p>
              )}
            </div>
          </section>
                )}
              </div>
            </aside>
          </div>,
          document.body
        )}

      <section className="nb-card flex h-[calc(100dvh-10rem)] min-h-[42rem] flex-col overflow-hidden">
          <div className="flex flex-wrap items-center gap-3 border-b-[3px] border-line bg-surface-2 px-5 py-4">
            <span className="nb-tile nb-tile-secondary h-9 w-9 text-sm">
              <FaGraduationCap />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="nb-h3 text-[16px]">Ask the tutor</h2>
              <p className="truncate text-[12px] text-muted">
                {activeConversation ? activeConversation.title : "New chat"} ·
                grounded in your library
              </p>
            </div>
            <div className="flex items-center gap-2">
              <label
                htmlFor="tutor-chat-filter"
                className="nb-mono text-[10px] font-bold uppercase tracking-wide text-muted"
              >
                Filter
              </label>
              <select
                id="tutor-chat-filter"
                value={chatFilter}
                onChange={(e) => setChatFilter(e.target.value)}
                className="nb-input !h-9 !w-auto !py-1 text-[12px]"
              >
                <option value="">All sources</option>
                <option value="none">Not specific</option>
                <optgroup label="Subjects">
                  {SUBJECTS.map((subject) => (
                    <option key={subject.id} value={`subject:${subject.id}`}>
                      {subject.name}
                    </option>
                  ))}
                </optgroup>
                {categories.length > 0 && (
                  <optgroup label="Categories">
                    {categories.map((category) => (
                      <option
                        key={category._id}
                        value={`category:${category._id}`}
                      >
                        {category.name}
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
            </div>
          </div>

          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
            {messages.length === 0 && (
              <div className="space-y-4">
                <div className="nb-note">
                  <FaRobot className="mt-0.5 shrink-0 text-secondary" />
                  <span>
                    {readyCount > 0
                      ? "Ask about anything covered in your textbooks and documents. The tutor answers only from those sources and shows which passages it used."
                      : "Your library has no ready documents yet. Use the Add material tab above to upload a PDF, TXT or Markdown file, then ask a question."}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {STARTERS.map((starter) => (
                    <button
                      key={starter}
                      type="button"
                      onClick={() => sendMessage(starter)}
                      disabled={sending}
                      className="nb-choice px-3 py-2 text-left text-[12px] font-semibold"
                    >
                      {starter}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${
                  message.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[92%] rounded-brutal border-[3px] border-line px-4 py-3 shadow-brutal-sm sm:max-w-[85%] ${
                    message.role === "user"
                      ? "bg-primary text-on-primary"
                      : "bg-card text-ink"
                  }`}
                >
                  {message.role === "assistant" &&
                    message.pending &&
                    !message.content && (
                      <p className="flex items-center gap-2 text-[13px] font-bold text-muted">
                        <FaSpinner className="animate-spin" /> Thinking…
                      </p>
                    )}

                  {message.content &&
                    (message.role === "assistant" ? (
                      <div className="nb-markdown">
                        <ReactMarkdown remarkPlugins={REMARK_PLUGINS}>
                          {message.content}
                        </ReactMarkdown>
                      </div>
                    ) : (
                      <p className="whitespace-pre-wrap break-words text-[13px] leading-relaxed">
                        {message.content}
                      </p>
                    ))}

                  {message.role === "assistant" &&
                    message.sources?.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5 border-t-2 border-line pt-2.5">
                        {message.sources.map((source) => (
                          <span
                            key={`${message.id}-${source.index}`}
                            className="nb-badge nb-badge-secondary max-w-full !normal-case"
                            title={`${source.title}${
                              source.page ? `, page ${source.page}` : ""
                            }`}
                          >
                            [{source.index}] {source.title}
                            {source.page ? ` · p. ${source.page}` : ""}
                          </span>
                        ))}
                      </div>
                    )}

                  {message.error && (
                    <p className="nb-text-danger mt-2 flex items-center gap-1.5 text-[11px] font-bold">
                      <FaExclamationTriangle /> Answer incomplete
                    </p>
                  )}
                </div>
              </div>
            ))}

            <div ref={messagesEndRef} />
          </div>

          <form onSubmit={handleSubmit} className="border-t-[3px] border-line bg-card p-4">
            <div className="flex items-center gap-2">
              <label htmlFor="tutor-question" className="sr-only">
                Your question
              </label>
              <input
                id="tutor-question"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={
                  sending
                    ? "Waiting for the tutor…"
                    : "Ask about your uploaded material…"
                }
                disabled={sending}
                maxLength={2000}
                className="nb-input flex-1"
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                className="nb-btn nb-btn-primary shrink-0"
              >
                {sending ? (
                  <FaSpinner className="animate-spin" />
                ) : (
                  <FaPaperPlane className="h-3.5 w-3.5" />
                )}
                <span className="hidden sm:inline">Ask</span>
              </button>
            </div>
            <p className="mt-2 text-[11px] text-muted">
              Answers come from uploaded material only. Double-check important
              details against your textbook. {limits.dailyChats} questions per day.
            </p>
          </form>
      </section>
    </div>
  );
};

export default Tutor;
