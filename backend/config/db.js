const dns = require("dns");
const mongoose = require("mongoose");

// Node's c-ares resolver can be pointed at a loopback DNS server on some
// Windows setups (proxy/VPN/DNS tools), which breaks mongodb+srv lookups with
// "querySrv ECONNREFUSED". Setting DNS_SERVERS=8.8.8.8,1.1.1.1 in .env makes
// Node's SRV/TXT lookups use explicit resolvers instead.
const applyDnsOverride = () => {
  const servers = (process.env.DNS_SERVERS || "")
    .split(",")
    .map((server) => server.trim())
    .filter(Boolean);

  if (!servers.length) return;

  dns.setServers(servers);
  console.log(`Using custom DNS servers for MongoDB lookups: ${servers.join(", ")}`);
};

const connectDB = async () => {
  const uri = process.env.MONGO_URI;

  if (!uri) {
    throw new Error(
      "MONGO_URI is not set. Create a backend/.env file containing MONGO_URI=<your MongoDB connection string>."
    );
  }

  // Node 18+ resolves "localhost" to IPv6 (::1) first, which often cannot
  // reach a MongoDB instance listening on IPv4. Prefer the IPv4 loopback.
  const normalizedUri = uri.replace("://localhost", "://127.0.0.1");

  applyDnsOverride();

  await mongoose.connect(normalizedUri, {
    serverSelectionTimeoutMS: 10000,
  });

  console.log("MongoDB Connected");
};

module.exports = connectDB;
