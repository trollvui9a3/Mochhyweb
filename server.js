require("dotenv").config();

const express = require("express");
const session = require("express-session");
const helmet = require("helmet");
const multer = require("multer");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = Number(process.env.PORT || 3000);
const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, "data");
const DB_FILE = path.join(DATA_DIR, "files.json");
const PUBLIC_UPLOADS = path.join(DATA_DIR, "uploads", "public");
const INTERNAL_UPLOADS = path.join(DATA_DIR, "uploads", "internal");

for (const dir of [DATA_DIR, PUBLIC_UPLOADS, INTERNAL_UPLOADS]) {
  fs.mkdirSync(dir, { recursive: true });
}
if (!fs.existsSync(DB_FILE)) fs.writeFileSync(DB_FILE, "[]", "utf8");

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:"],
      connectSrc: ["'self'"]
    }
  }
}));
app.use(express.json({ limit: "32kb" }));
app.use(express.urlencoded({ extended: false }));
app.use(session({
  name: "mochy.sid",
  secret: process.env.SESSION_SECRET || "development-only-change-this-secret",
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 8 *  60 *  60 * 1000
  }
}));

app.use(express.static(path.join(ROOT, "public")));
app.use("/assets", express.static(path.join(ROOT, "public", "assets")));

function readFiles() {
  try { return JSON.parse(fs.readFileSync(DB_FILE, "utf8")); }
  catch { return []; }
}
function writeFiles(items) {
  fs.writeFileSync(DB_FILE, JSON.stringify(items, null, 2), "utf8");
}
function safeEqual(a, b) {
  const left = Buffer.from(String(a || ""));
  const right = Buffer.from(String(b || ""));
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}
function requireAdmin(req, res, next) {
  if (req.session && req.session.isAdmin) return next();
  return res.status(401).json({ error: "Bạn cần đăng nhập Internal." });
}
function cleanName(name) {
  return path.basename(String(name || "file")).replace(/[^\p{L}\p{N}._ -]/gu, "_").slice(0, 120) || "file";
}
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, req.body.visibility === "internal" ? INTERNAL_UPLOADS : PUBLIC_UPLOADS);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(cleanName(file.originalname)).slice(0, 16);
    cb(null, crypto.randomUUID() + ext);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 250 * 1024 * 1024, files: 1 }
});

app.get("/api/files", (req, res) => {
  const items = readFiles()
    .filter(item => item.visibility === "public")
    .map(({ id, title, description, category, originalName, size, createdAt, externalUrl }) => ({
      id, title, description, category, originalName, size, createdAt, externalUrl
    }));
  res.json(items);
});

app.post("/api/login", (req, res) => {
  const expected = process.env.MOCHY_ADMIN_TOKEN;
  if (!expected || expected.length < 24) {
    return res.status(503).json({ error: "Chủ web chưa cấu hình token an toàn trong file .env." });
  }
  if (!safeEqual(req.body.token, expected)) {
    return res.status(401).json({ error: "Token không đúng." });
  }
  req.session.isAdmin = true;
  res.json({ ok: true });
});

app.post("/api/logout", (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});
app.get("/api/me", (req, res) => res.json({ isAdmin: Boolean(req.session && req.session.isAdmin) }));

app.get("/api/admin/files", requireAdmin, (req, res) => {
  res.json(readFiles());
});

app.post("/api/admin/files", requireAdmin, upload.single("file"), (req, res) => {
  if (!req.file) return res.status(400).json({ error: "Chưa chọn file." });
  const visibility = req.body.visibility === "internal" ? "internal" : "public";
  const title = String(req.body.title || req.file.originalname).trim().slice(0, 100);
  const category = String(req.body.category || "Khác").trim().slice(0, 40);
  const description = String(req.body.description || "").trim().slice(0, 300);
  const externalUrl = String(req.body.externalUrl || "").trim();
  if (externalUrl && !/^https?:\/\//i.test(externalUrl)) {
    fs.unlinkSync(req.file.path);
    return res.status(400).json({ error: "Link ngoài phải bắt đầu bằng http:// hoặc https://." });
  }
  const item = {
    id: crypto.randomUUID(),
    title,
    category,
    description,
    visibility,
    originalName: cleanName(req.file.originalname),
    storedName: req.file.filename,
    size: req.file.size,
    externalUrl,
    createdAt: new Date().toISOString()
  };
  const items = readFiles();
  items.unshift(item);
  writeFiles(items);
  res.json({ ok: true, item });
});

app.delete("/api/admin/files/:id", requireAdmin, (req, res) => {
  const items = readFiles();
  const item = items.find(entry => entry.id === req.params.id);
  if (!item) return res.status(404).json({ error: "Không tìm thấy file." });
  const folder = item.visibility === "internal" ? INTERNAL_UPLOADS : PUBLIC_UPLOADS;
  const target = path.join(folder, path.basename(item.storedName));
  if (fs.existsSync(target)) fs.unlinkSync(target);
  writeFiles(items.filter(entry => entry.id !== item.id));
  res.json({ ok: true });
});

app.get("/download/:id", (req, res) => {
  const item = readFiles().find(entry => entry.id === req.params.id);
  if (!item || item.visibility !== "public") return res.status(404).send("Không tìm thấy file.");
  const target = path.join(PUBLIC_UPLOADS, path.basename(item.storedName));
  if (!fs.existsSync(target)) return res.status(404).send("File không còn tồn tại.");
  res.download(target, item.originalName);
});

app.get("/internal", (req, res) => res.sendFile(path.join(ROOT, "public", "internal.html")));
app.get("/api/internal/files", requireAdmin, (req, res) => {
  const items = readFiles().filter(item => item.visibility === "internal");
  res.json(items);
});
app.get("/internal-download/:id", requireAdmin, (req, res) => {
  const item = readFiles().find(entry => entry.id === req.params.id && entry.visibility === "internal");
  if (!item) return res.status(404).send("Không tìm thấy file.");
  const target = path.join(INTERNAL_UPLOADS, path.basename(item.storedName));
  if (!fs.existsSync(target)) return res.status(404).send("File không còn tồn tại.");
  res.download(target, item.originalName);
});

// External redirect can be used for an existing link-monetization provider.
// Mochy itself does not generate ad revenue or guarantee earnings.
app.get("/go/:id", (req, res) => {
  const item = readFiles().find(entry => entry.id === req.params.id && entry.visibility === "public");
  if (!item || !item.externalUrl) return res.status(404).send("Chưa có link ngoài cho file này.");
  res.redirect(item.externalUrl);
});

app.use((err, req, res, next) => {
  console.error(err);
  if (err instanceof multer.MulterError && err.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({ error: "File vượt quá giới hạn 250 MB." });
  }
  res.status(500).json({ error: "Có lỗi máy chủ. Kiểm tra terminal để biết thêm." });
});

app.listen(PORT, () => {
  console.log(`Mochy is running at http://localhost:${PORT}`);
});
