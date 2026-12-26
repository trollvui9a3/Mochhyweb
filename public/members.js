const filesEl = document.querySelector("#member-files");
const searchEl = document.querySelector("#search");
const countEl = document.querySelector("#count");

const loginEl = document.querySelector("#member-login");
const dashboardEl = document.querySelector("#member-dashboard");
const formEl = document.querySelector("#member-form");
const codeEl = document.querySelector("#member-code");
const messageEl = document.querySelector("#member-message");
const submitEl = document.querySelector("#member-submit");

const logoutButtons = [
document.querySelector("#member-logout"),
document.querySelector("#member-logout-login")
];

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

return "${n.toFixed(i ? 1 : 0)} ${units[i]}";
}

function escapeHtml(value = "") {
return String(value).replace(/[&<>"']/g, c => ({
"&": "&",
"<": "<",
">": ">",
'"': """,
"'": "'"
}[c]));
}

async function api(url, options = {}) {
const response = await fetch(url, {
credentials: "same-origin",
...options,
headers: {
"Content-Type": "application/json",
...options.headers
}
});

const data = await response.json().catch(() => ({}));

if (!response.ok) {
throw new Error(data.error || data.message || "Có lỗi xảy ra.");
}

return data;
}

function showLogin() {
loginEl.hidden = false;
dashboardEl.hidden = true;
allFiles = [];
filesEl.innerHTML = "";
}

function showDashboard() {
loginEl.hidden = true;
dashboardEl.hidden = false;
}

function setMessage(text, error = true) {
messageEl.textContent = text;
messageEl.style.color = error ? "#a34b3d" : "#43845c";
}

function render() {
const term = searchEl.value.trim().toLocaleLowerCase("vi");

const shown = allFiles.filter(file => {
const matchesCategory =
activeCategory === "all" ||
file.category === activeCategory;

const text = `${file.title} ${file.description} ${file.category} ${file.originalName}`
  .toLocaleLowerCase("vi");

return matchesCategory && text.includes(term);

});

countEl.textContent = "${shown.length} files";

if (!shown.length) {
filesEl.innerHTML = " <div class="empty-state"> <span>☁</span> <h3>Không tìm thấy file</h3> <p>Thử từ khóa hoặc danh mục khác nhé.</p> </div>";
return;
}

filesEl.innerHTML = shown.map(file => `
<article class="file-card">
<div class="file-icon" aria-hidden="true">${
file.category === "Game" ? "♟" :
file.category === "Tài liệu" ? "▤" :
file.category === "Ứng dụng" ? "✿" : "▧"
}</div>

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
const response = await api("/api/member/files");

allFiles = Array.isArray(response)
  ? response
  : response.files || [];

render();

} catch (error) {
filesEl.innerHTML = " <div class="empty-state"> <h3>Chưa kết nối được máy chủ</h3> <p>${escapeHtml(error.message)}</p> </div>";
}
}

formEl.addEventListener("submit", async event => {
event.preventDefault();

const code = codeEl.value.trim();
if (!code) return;

submitEl.disabled = true;
submitEl.textContent = "Đang đăng nhập...";
setMessage("");

try {
await api("/api/member/login", {
method: "POST",
body: JSON.stringify({ code })
});

codeEl.value = "";
searchEl.value = "";
activeCategory = "all";

document.querySelectorAll(".chip").forEach(button => {
  button.classList.toggle(
    "active",
    button.dataset.category === "all"
  );
});

showDashboard();
await loadFiles();

} catch (error) {
setMessage(error.message);
} finally {
submitEl.disabled = false;
submitEl.textContent = "Đăng nhập";
}
});

async function logout() {
logoutButtons.forEach(button => {
if (button) button.disabled = true;
});

try {
await api("/api/member/logout", {
method: "POST",
body: JSON.stringify({})
});

showLogin();
setMessage("Đã đăng xuất.", false);

} catch (error) {
setMessage(error.message);
} finally {
logoutButtons.forEach(button => {
if (button) button.disabled = false;
});
}
}

logoutButtons.forEach(button => {
button?.addEventListener("click", logout);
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
if (event.key === "/" && document.activeElement !== searchEl) {
event.preventDefault();
searchEl.focus();
}
});

async function checkSession() {
try {
await api("/api/member/me");
showDashboard();
await loadFiles();
} catch {
showLogin();
}
}

checkSession();
