
const login = document.getElementById("member-login");
const dashboard = document.getElementById("member-dashboard");
const form = document.getElementById("member-form");
const codeInput = document.getElementById("member-code");
const message = document.getElementById("member-message");
const filesBox = document.getElementById("member-files");
const logoutBtn = document.getElementById("member-logout");
const logoutLoginBtn = document.getElementById("member-logout-login");
const searchInput = document.getElementById("search");
const count = document.getElementById("count");

let files = [];
let category = "all";

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;",
    '"': "&quot;", "'": "&#39;"
  })[c]);
}

function showDashboard() {
  login.hidden = true;
  dashboard.hidden = false;
}

function showLogin() {
  dashboard.hidden = true;
  login.hidden = false;
}

async function loadFiles() {
  filesBox.innerHTML = '<p class="muted">Đang tải...</p>';

  try {
    const response = await fetch("/api/member/files");

    if (!response.ok) throw new Error("Không thể tải danh sách.");

    files = await response.json();
    renderFiles();
  } catch (error) {
    filesBox.innerHTML = `<div class="empty-state">${escapeHtml(error.message)}</div>`;
  }
}

function renderFiles() {
  const keyword = searchInput.value.toLowerCase();

  const filtered = files.filter(file => {
    const matchCategory = category === "all" || file.category === category;
    const matchSearch = `${file.title} ${file.description} ${file.category}`
      .toLowerCase().includes(keyword);

    return matchCategory && matchSearch;
  });

  count.textContent = `${filtered.length} files`;

  filesBox.innerHTML = filtered.length ? filtered.map(file => `
    <article class="file-card">
      <div class="file-card-content">
        <span class="muted">${escapeHtml(file.category || "Tài liệu")}</span>
        <h3>${escapeHtml(file.title)}</h3>
        <p>${escapeHtml(file.description || "")}</p>
      </div>
      <div class="card-actions">
        <a class="download-btn" href="/member-download/${encodeURIComponent(file.id)}">
          Tải xuống
        </a>
      </div>
    </article>
  `).join("") : '<div class="empty-state">Không tìm thấy tệp.</div>';
}

async function logout() {
  await fetch("/api/member/logout", { method: "POST" });
  files = [];
  codeInput.value = "";
  message.textContent = "";
  filesBox.innerHTML = "";
  showLogin();
}

form.addEventListener("submit", async event => {
  event.preventDefault();
  message.textContent = "Đang xác thực...";

  try {
    const response = await fetch("/api/member/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: codeInput.value })
    });

    const data = await response.json();

    if (!response.ok) throw new Error(data.error || "Đăng nhập thất bại.");

    codeInput.value = "";
    message.textContent = "";
    showDashboard();
    await loadFiles();
  } catch (error) {
    message.textContent = error.message;
  }
});

logoutBtn.addEventListener("click", logout);
logoutLoginBtn.addEventListener("click", logout);
searchInput.addEventListener("input", renderFiles);

document.querySelectorAll(".category-row .chip").forEach(button => {
  button.addEventListener("click", () => {
    category = button.dataset.category;
    document.querySelectorAll(".category-row .chip")
      .forEach(item => item.classList.toggle("active", item === button));
    renderFiles();
  });
});

async function checkSession() {
  try {
    const response = await fetch("/api/member/me");
    const data = await response.json();

    if (response.ok && data.member) {
      showDashboard();
      await loadFiles();
    } else {
      showLogin();
    }
  } catch {
    showLogin();
  }
}

checkSession();
