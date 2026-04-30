import mongoose from "mongoose";

const buildMongoUriFromEnv = () => {
  const user = process.env.MONGO_USER || "";
  const password = process.env.MONGO_PASSWORD || "";
  const host = process.env.MONGO_HOST || "";
  const dbName = process.env.MONGO_DB_NAME || "";
  const options = process.env.MONGO_URI_OPTIONS || "retryWrites=true&w=majority";

  if (!user || !password || !host || !dbName) {
    return "";
  }

  return `mongodb+srv://${encodeURIComponent(user)}:${encodeURIComponent(password)}@${host}/${dbName}?${options}`;
};

const looksLikeUnencodedPassword = (mongoUri) => {
  const match = mongoUri.match(/^mongodb\+srv:\/\/([^:]+):([^@]+)@/);
  if (!match) return false;
  const rawPassword = match[2];

  // MongoDB docs require encoding these reserved URI characters in passwords.
  return /[$:/?#\[\]@]/.test(rawPassword);
};

const connectDB = async () => {
  try {
    const mongoUri = (process.env.MONGO_URI || buildMongoUriFromEnv() || "").trim();

    if (!mongoUri || mongoUri.includes("<db_password>")) {
      throw new Error("MongoDB connection details are incomplete. Set MONGO_URI or set MONGO_USER, MONGO_PASSWORD, MONGO_HOST, and MONGO_DB_NAME in server/.env.");
    }

    if (looksLikeUnencodedPassword(mongoUri)) {
      throw new Error("MONGO_URI password appears to include unencoded special characters. URL-encode the password before using it in the connection string.");
    }

    const connectOptions = {
      // Some Windows/VPN networks fail TLS negotiation on IPv6 paths.
      family: 4,
      tls: true,
      serverSelectionTimeoutMS: 10000,
    };

    const conn = await mongoose.connect(mongoUri, connectOptions);
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    const msg = error?.message || String(error);
    const mongoUri = process.env.MONGO_URI || buildMongoUriFromEnv() || "";
    let targetUser = "unknown";
    let targetDb = "unknown";

    try {
      if (mongoUri) {
        const parsed = new URL(mongoUri);
        targetUser = decodeURIComponent(parsed.username || "") || "unknown";
        targetDb = parsed.pathname?.replace(/^\//, "") || "unknown";
      }
    } catch {
      // ignore URI parsing errors for logging
    }

    if (/authentication failed|bad auth/i.test(msg)) {
      console.error(`Error: MongoDB authentication failed for Atlas user "${targetUser}" on database "${targetDb}". Verify Atlas DB username/password and URL-encode any special chars in the password.`);
    } else if (/could not connect to any servers in your mongodb atlas cluster/i.test(msg)) {
      console.error("Error: Atlas cluster unreachable. Add your current public IP in Atlas Network Access (or temporarily allow 0.0.0.0/0 for testing).");
    } else {
      console.error(`Error: ${msg}`);
    }

    process.exit(1);
  }
};

export default connectDB;
