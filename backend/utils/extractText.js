const pdf = require("pdf-parse");

// Same layout heuristic pdf-parse uses by default, wrapped so we can capture
// each page separately and keep page numbers for citations.
const renderPage = async (pageData) => {
  const textContent = await pageData.getTextContent({
    normalizeWhitespace: false,
    disableCombineTextItems: false
  });

  let lastY;
  let text = "";

  for (const item of textContent.items || []) {
    const y = item.transform?.[5];

    if (lastY === y || lastY === undefined) {
      text += item.str || "";
    } else {
      text += `\n${item.str || ""}`;
    }

    lastY = y;
  }

  return text;
};

const badRequest = (message) => {
  const err = new Error(message);
  err.status = 400;
  return err;
};

const extractPdfPages = async (buffer) => {
  const pages = [];

  try {
    await pdf(buffer, {
      pagerender: async (pageData) => {
        const text = await renderPage(pageData);
        pages.push(text);
        return text;
      }
    });
  } catch (err) {
    throw badRequest(
      "Could not read this PDF. It may be corrupted or password-protected."
    );
  }

  return pages.map((text, index) => ({
    page: index + 1,
    text: text.replace(/\r\n?/g, "\n").trim()
  }));
};

const extractTextPages = (buffer) => {
  const text = buffer.toString("utf8").replace(/^\uFEFF/, "");
  return [{ page: 1, text: text.replace(/\r\n?/g, "\n").trim() }];
};

module.exports = { extractPdfPages, extractTextPages };
