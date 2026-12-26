
const COOKIE = "mochy_session";
const MEMBER_COOKIE = "mochy_member_session";
const SESSION_DURATION = 8 * 60 * 60;

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...headers
    }
  });
}

function safeEqual(a, b) {
  a = String(a);
  b = String(b);

  if (a.length !== b.length) return false;

  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }

  return result === 0;
}

async function sign(value, secret) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );

  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(value)
  );

  return btoa(String.fromCharCode(...new Uint8Array(signature)));
}

async function createSession(env, role = "admin") {
  if (!env.SESSION_SECRET) {
    throw new Error("Thiếu SESSION_SECRET.");
  }

  const expires = Math.floor(Date.now() / 1000) + SESSION_DURATION;
  const payload = btoa(JSON.stringify({ role, expires }));
  const signature = await sign(payload, env.SESSION_SECRET);
  const cookieName = role === "admin" ? COOKIE : MEMBER_COOKIE;

  return `${cookieName}=${payload}.${signature}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${SESSION_DURATION}`;
}

async function checkSession(request, env, role) {
  if (!env.SESSION_SECRET) return false;

  const cookieName = role === "admin" ? COOKIE : MEMBER_COOKIE;
  const cookie = request.headers.get("Cookie") || "";
  const match = cookie.match(
    new RegExp(`(?:^|;\\s*)${cookieName}=([^;]+)`)
  );

  if (!match) return false;

  const parts = match[1].split(".");
  if (parts.length !== 2) return false;

  try {
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(env.SESSION_SECRET),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"]
    );

    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      Uint8Array.from(atob(parts[1]), c => c.charCodeAt(0)),
      new TextEncoder().encode(parts[0])
    );

    const data = JSON.parse(atob(parts[0]));

    return valid &&
      data.role === role &&
      data.expires > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}

function clearCookie(name) {
  return `${name}=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0`;
}

async function isAdmin(request, env) {
  return checkSession(request, env, "admin");
}

async function isMember(request, env) {
  return checkSession(request, env, "member");
}

function cleanFile(row) {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    description: row.description,
    visibility: row.visibility,
    originalName: row.originalName,
    size: row.size,
    externalUrl: row.externalUrl,
    createdAt: row.createdAt
  };
}

async function getFile(env, id) {
  return env.DB.prepare("SELECT * FROM files WHERE id = ?")
    .bind(id)
    .first();
}

async function redirectFile(env, id, visibility) {
  const file = await getFile(env, id);

  if (!file || file.visibility !== visibility) {
    return new Response("Không tìm thấy tệp.", { status: 404 });
  }

  if (!file.externalUrl || !/^https?:\/\//i.test(file.externalUrl)) {
    return new Response("Tệp này chưa có liên kết tải.", { status: 404 });
  }

  return Response.redirect(file.externalUrl, 302);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method;

    try {
      // PUBLIC FILES
      if (path === "/api/files" && method === "GET") {
        const result = await env.DB.prepare(
          "SELECT * FROM files WHERE visibility = 'public' ORDER BY createdAt DESC"
        ).all();

        return json(result.results.map(cleanFile));
      }

      // ADMIN LOGIN
      if (path === "/api/login" && method === "POST") {
        const body = await request.json();

        if (
          !env.MOCHY_ADMIN_TOKEN ||
          !safeEqual(String(body.token || ""), env.MOCHY_ADMIN_TOKEN)
        ) {
          return json({ error: "Mật khẩu không đúng." }, 401);
        }

        return json(
          { success: true },
          200,
          { "Set-Cookie": await createSession(env, "admin") }
        );
      }

      if (path === "/api/logout" && method === "POST") {
        return json(
          { success: true },
          200,
          { "Set-Cookie": clearCookie(COOKIE) }
        );
      }

      if (path === "/api/me" && method === "GET") {
        return json({ admin: await isAdmin(request, env) });
      }

      // MEMBER LOGIN
      if (path === "/api/member/login" && method === "POST") {
        const body = await request.json();

        if (
          !env.MOCHY_MEMBER_CODE ||
          !safeEqual(String(body.code || ""), env.MOCHY_MEMBER_CODE)
        ) {
          return json({ error: "Mã mở khóa không đúng." }, 401);
        }

        return json(
          { success: true },
          200,
          { "Set-Cookie": await createSession(env, "member") }
        );
      }

      if (path === "/api/member/logout" && method === "POST") {
        return json(
          { success: true },
          200,
          { "Set-Cookie": clearCookie(MEMBER_COOKIE) }
        );
      }

      if (path === "/api/member/me" && method === "GET") {
        return json({ member: await isMember(request, env) });
      }

      if (path === "/api/member/files" && method === "GET") {
        if (!await isMember(request, env)) {
          return json({ error: "Hãy mở khóa khu Members." }, 401);
        }

        const result = await env.DB.prepare(
          "SELECT * FROM files WHERE visibility = 'members' ORDER BY createdAt DESC"
        ).all();

        return json(result.results.map(cleanFile));
      }

      // ADMIN FILE MANAGEMENT
      if (path === "/api/admin/files" && method === "GET") {
        if (!await isAdmin(request, env)) {
          return json({ error: "Không có quyền." }, 401);
        }

        const result = await env.DB.prepare(
          "SELECT * FROM files ORDER BY createdAt DESC"
        ).all();

        return json(result.results.map(cleanFile));
      }

      if (path === "/api/internal/files" && method === "GET") {
        if (!await isAdmin(request, env)) {
          return json({ error: "Không có quyền." }, 401);
        }

        const result = await env.DB.prepare(
          "SELECT * FROM files WHERE visibility = 'internal' ORDER BY createdAt DESC"
        ).all();

        return json(result.results.map(cleanFile));
      }

      if (path === "/api/admin/files" && method === "POST") {
        if (!await isAdmin(request, env)) {
          return json({ error: "Không có quyền." }, 401);
        }

        const form = await request.formData();
        const title = String(form.get("title") || "").trim();
        const category = String(form.get("category") || "");
        const description = String(form.get("description") || "");
        const visibility = String(form.get("visibility") || "public");
        const externalUrl = String(form.get("externalUrl") || "").trim();

        if (!title) {
          return json({ error: "Thiếu tên tệp." }, 400);
        }

        if (!/^https?:\/\//i.test(externalUrl)) {
          return json({
            error: "Hiện chỉ hỗ trợ thêm tệp bằng liên kết HTTPS/HTTP. Upload trực tiếp chưa được bật."
          }, 400);
        }

        if (!["public", "members", "internal"].includes(visibility)) {
          return json({ error: "Phân loại không hợp lệ." }, 400);
        }

        const id = crypto.randomUUID();
        const createdAt = new Date().toISOString();

        await env.DB.prepare(`
          INSERT INTO files
          (id, title, category, description, visibility,
           originalName, storedName, size, externalUrl, createdAt)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).bind(
          id, title, category, description, visibility,
          title, "external", 0, externalUrl, createdAt
        ).run();

        return json({ success: true, id });
      }

      if (path.startsWith("/api/admin/files/") && method === "DELETE") {
        if (!await isAdmin(request, env)) {
          return json({ error: "Không có quyền." }, 401);
        }

        const id = path.split("/").pop();

        await env.DB.prepare("DELETE FROM files WHERE id = ?")
          .bind(id)
          .run();

        return json({ success: true });
      }

      // PUBLIC DOWNLOAD
      if (path.startsWith("/download/") && method === "GET") {
        return redirectFile(env, path.split("/").pop(), "public");
      }

      if (path.startsWith("/go/") && method === "GET") {
        return redirectFile(env, path.split("/").pop(), "public");
      }

      // MEMBER DOWNLOAD
      if (path.startsWith("/member-download/") && method === "GET") {
        if (!await isMember(request, env)) {
          return new Response("Hãy mở khóa khu Members.", { status: 401 });
        }

        return redirectFile(env, path.split("/").pop(), "members");
      }

      // INTERNAL DOWNLOAD
      if (path.startsWith("/internal-download/") && method === "GET") {
        if (!await isAdmin(request, env)) {
          return new Response("Không có quyền.", { status: 401 });
        }

        return redirectFile(env, path.split("/").pop(), "internal");
      }

      // PAGES
      if (path === "/internal") {
        return env.ASSETS.fetch(
          new Request(new URL("/internal.html", request.url))
        );
      }

      if (path === "/members") {
        return env.ASSETS.fetch(
          new Request(new URL("/members.html", request.url))
        );
      }

      return env.ASSETS.fetch(request);

    } catch (error) {
      return json({
        error: "Lỗi máy chủ.",
        detail: error.message
      }, 500);
    }
  }
};
