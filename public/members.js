
const login = document.querySelector("#member-login");
const dashboard = document.querySelector("#member-dashboard");
const form = document.querySelector("#member-form");
const codeInput = document.querySelector("#member-code");
const message = document.querySelector("#member-message");
const filesEl = document.querySelector("#member-files");
const searchEl = document.querySelector("#search");
const countEl = document.querySelector("#count");

let allFiles = [];
let activeCategory = "all";

function formatSize(bytes) {
  if (!bytes) return "";
  const units = ["B", "KB", "MB", "GB"];
  let n = bytes, i = 0;
  while (n >= 1024 && i < units.length - 1) {
    n /= 1024;
    i++;
  }
  return `${n.toFixed(i ? 1 : 0)} ${units[i]}`;
}

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;",
    '"': "&quot;", "'": "&#39;"
  }[c]));
}

function render() {
  const term = searchEl.value.trim().toLocaleLowerCase("vi");

  const shown = allFiles.filter(file => {
    const matchesCategory =
      activeCategory === "all" || file.category === activeCategory;

    const text = `${file.title} ${file.description} ${file.category} ${file.originalName}`
      .toLocaleLowerCase("vi");

    return matchesCategory && text.includes(term);
  });

  countEl.textContent = `${shown.length} files`;

  if (!shown.length) {
    filesEl.innerHTML = `
      <div class="empty-state">
        <span>☁</span>
        <h3>Không tìm thấy file</h3>
        <p>Thử từ khóa hoặc danh mục khác nhé.</p>
      </div>`;
    return;
  }

  filesEl.innerHTML = shown.map(file => `
    <article class="file-card">
      <div class="file-icon" aria-hidden="true">
        ${file.category === "Game" ? "♟" :
          file.category === "Tài liệu" ? "▤" :
          file.category === "Ứng dụng" ? "✿" : "▧"}
      </div>
      <h3>${escapeHtml(file.title)}</h3>
      <p>${escapeHtml(file.description || file.originalName)}</p>
      <div class="file-meta">
        <span>${escapeHtml(file.category || "Khác")}</span>
        <span>${formatSize(file.size)}</span>
      </div>
      <div class="card-actions">
        <a class="download-btn"
          href="/member-download/${encodeURIComponent(file.id)}">
          ↓ Tải file
        </a>
      </div>
    </article>
  `).join("");
}

async function loadFiles() {
  try {
    const response = await fetch("/api/member/files");
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Không tải được danh sách file.");
    }

    allFiles = data.files || [];
    render();
  } catch (error) {
    filesEl.innerHTML = `
      <div class="empty-state">
        <h3>Không tải được dữ liệu</h3>
        <p>${escapeHtml(error.message)}</p>
      </div>`;
  }
}

async function checkSession() {
  try {
    const response = await fetch("/api/member/me");

    if (response.ok) {
      login.hidden = true;
      dashboard.hidden = false;
      await loadFiles();
    } else {
      login.hidden = false;
      dashboard.hidden = true;
    }
  } catch {
    message.textContent = "Không thể kết nối máy chủ.";
  }
}

form.addEventListener("submit", async event => {
  event.preventDefault();
  message.textContent = "Đang kiểm tra...";

  try {
    const response = await fetch("/api/member/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: codeInput.value })
    });

    const data = await response.json();

    if (!response.ok) {
      message.textContent = data.error || "Mã không chính xác.";
      return;
    }

    codeInput.value = "";
    message.textContent = "";
    login.hidden = true;
    dashboard.hidden = false;
    await loadFiles();
  } catch {
    message.textContent = "Không thể kết nối máy chủ.";
  }
});

searchEl.addEventListener("input", render);

document.querySelectorAll(".chip").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelector(".chip.active")?.classList.remove("active");
    button.classList.add("active");
    activeCategory = button.dataset.category;
    render();
  });
});

document.addEventListener("keydown", event => {
  if (event.key === "/" && !dashboard.hidden &&
      document.activeElement !== searchEl) {
    event.preventDefault();
    searchEl.focus();
  }
});

document.querySelector("#member-logout").addEventListener("click", async () => {
  await fetch("/api/member/logout", { method: "POST" });
  allFiles = [];
  filesEl.innerHTML = "";
  dashboard.hidden = true;
  login.hidden = false;
});

checkSession();
