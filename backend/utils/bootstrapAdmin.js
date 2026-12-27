const User = require("../models/User");

// ADMIN_USERNAME in the environment is promoted to the admin role on boot.
const bootstrapAdmin = async () => {
  const username = (process.env.ADMIN_USERNAME || "").trim();
  if (!username) return;

  try {
    const result = await User.updateOne({ username }, { $set: { role: "admin" } });

    if (result.matchedCount > 0) {
      console.log(`[tutor] Admin role ensured for "${username}"`);
    } else {
      console.warn(
        `[tutor] ADMIN_USERNAME "${username}" does not match a registered user yet.`
      );
    }
  } catch (err) {
    console.error("[tutor] Failed to promote admin:", err.message);
  }
};

module.exports = bootstrapAdmin;
