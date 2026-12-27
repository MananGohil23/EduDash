import axios from "axios";
import { API_ROOT, authHeaders } from "./apiConfig";

const API = `${API_ROOT}/tutor`;

export const getTutorDocuments = async () => {
  const response = await axios.get(`${API}/documents`, {
    headers: authHeaders(),
  });
  return response.data;
};

export const uploadTutorDocument = async ({
  file,
  title,
  subjectId,
  chapterIndex,
  categoryId,
  categoryName,
  scope,
}) => {
  const form = new FormData();
  form.append("file", file);

  if (title) form.append("title", title);

  if (categoryId) {
    form.append("categoryId", categoryId);
  } else if (categoryName) {
    form.append("categoryName", categoryName);
  } else {
    if (subjectId !== "" && subjectId !== null && subjectId !== undefined) {
      form.append("subjectId", subjectId);
    }
    if (chapterIndex !== "" && chapterIndex !== null && chapterIndex !== undefined) {
      form.append("chapterIndex", chapterIndex);
    }
  }

  if (scope) form.append("scope", scope);

  const response = await axios.post(`${API}/documents`, form, {
    headers: authHeaders(),
    timeout: 180000,
  });

  return response.data;
};

export const getTutorConversations = async () => {
  const response = await axios.get(`${API}/conversations`, {
    headers: authHeaders(),
  });
  return response.data;
};

export const getTutorConversation = async (id) => {
  const response = await axios.get(`${API}/conversations/${id}`, {
    headers: authHeaders(),
  });
  return response.data;
};

export const renameTutorConversation = async (id, title) => {
  const response = await axios.patch(
    `${API}/conversations/${id}`,
    { title },
    { headers: authHeaders() }
  );
  return response.data;
};

export const deleteTutorConversation = async (id) => {
  const response = await axios.delete(`${API}/conversations/${id}`, {
    headers: authHeaders(),
  });
  return response.data;
};

export const getTutorCategories = async () => {
  const response = await axios.get(`${API}/categories`, {
    headers: authHeaders(),
  });
  return response.data;
};

export const createTutorCategory = async (name) => {
  const response = await axios.post(
    `${API}/categories`,
    { name },
    { headers: authHeaders() }
  );
  return response.data;
};

export const deleteTutorCategory = async (id) => {
  const response = await axios.delete(`${API}/categories/${id}`, {
    headers: authHeaders(),
  });
  return response.data;
};

export const deleteTutorDocument = async (id) => {
  const response = await axios.delete(`${API}/documents/${id}`, {
    headers: authHeaders(),
  });
  return response.data;
};

export const reprocessTutorDocument = async (id) => {
  const response = await axios.post(
    `${API}/documents/${id}/reprocess`,
    {},
    { headers: authHeaders() }
  );
  return response.data;
};

// Streams an answer over SSE. Calls onSources once with the retrieved chunks
// and onDelta for every text fragment. Throws an Error with a user-facing
// message on failure.
export const streamTutorChat = async ({
  message,
  subjectId,
  categoryId,
  conversationId,
  history,
  signal,
  onConversation,
  onSources,
  onDelta,
}) => {
  const response = await fetch(`${API}/chat`, {
    method: "POST",
    headers: {
      ...authHeaders(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      message,
      subjectId: subjectId || undefined,
      categoryId: categoryId || undefined,
      conversationId: conversationId || undefined,
      history,
    }),
    signal,
  });

  if (!response.ok) {
    let detail = "The tutor could not answer right now. Please try again.";
    try {
      const data = await response.json();
      if (data?.message) detail = data.message;
    } catch {
      // keep the default message
    }
    throw new Error(detail);
  }

  if (!response.body) {
    throw new Error("Streaming isn't supported in this browser.");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let streamError = "";

  const handleLine = (rawLine) => {
    const line = rawLine.trim();
    if (!line.startsWith("data:")) return;

    const payload = line.slice(5).trim();
    if (!payload) return;

    try {
      const event = JSON.parse(payload);
      if (event.type === "conversation") {
        onConversation?.(event);
      } else if (event.type === "sources") {
        onSources?.(event.sources || []);
      } else if (event.type === "delta" && event.text) {
        onDelta?.(event.text);
      } else if (event.type === "error") {
        streamError = event.message || "The answer was interrupted.";
      }
    } catch {
      // ignore malformed event lines
    }
  };

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });

    let newlineIndex;
    while ((newlineIndex = buffer.indexOf("\n")) !== -1) {
      handleLine(buffer.slice(0, newlineIndex));
      buffer = buffer.slice(newlineIndex + 1);
    }
  }

  if (buffer.trim()) handleLine(buffer);
  if (streamError) throw new Error(streamError);
};
