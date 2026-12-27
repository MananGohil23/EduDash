const Category = require("../models/Category");

const RESERVED_NAMES = new Set([
  "not specific",
  "all sources",
  "all subjects",
  "uncategorized"
]);

// Validates and canonicalises an admin-supplied category name.
const normalizeCategoryName = (raw) => {
  const name = String(raw ?? "").replace(/\s+/g, " ").trim();

  if (name.length < 2 || name.length > 40) {
    return { error: "Category names must be 2–40 characters long." };
  }

  if (/["<>]|[\u0000-\u001f]/.test(name)) {
    return { error: "Category names cannot contain quotes, angle brackets, or control characters." };
  }

  if (RESERVED_NAMES.has(name.toLowerCase())) {
    return { error: `"${name}" is reserved as a built-in filter name.` };
  }

  return { name, normalizedName: name.toLowerCase() };
};

const badRequest = (message) => {
  const err = new Error(message);
  err.status = 400;
  return err;
};

// Returns the existing category with this name (case-insensitive) or creates it.
const findOrCreateCategory = async (rawName, userId) => {
  const parsed = normalizeCategoryName(rawName);
  if (parsed.error) throw badRequest(parsed.error);

  const existing = await Category.findOne({ normalizedName: parsed.normalizedName });
  if (existing) return existing;

  try {
    return await Category.create({
      name: parsed.name,
      normalizedName: parsed.normalizedName,
      createdBy: userId || null
    });
  } catch (err) {
    // Two requests creating the same category at once: return the winner.
    if (err.code === 11000) {
      const raced = await Category.findOne({ normalizedName: parsed.normalizedName });
      if (raced) return raced;
    }
    throw err;
  }
};

module.exports = { normalizeCategoryName, findOrCreateCategory };
