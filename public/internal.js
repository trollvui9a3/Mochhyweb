const loginCard = document.querySelector("#login-card");
const dashboard = document.querySelector("#dashboard");
const loginForm = document.querySelector("#login-form");
const loginMessage = document.querySelector("#login-message");
const uploadForm = document.querySelector("#upload-form");
const uploadMessage = document.querySelector("#upload-message");
const adminFiles = document.querySelector("#admin-files");
const adminCount = document.querySelector("#admin-count");

function esc(value = "") {
  return String(value).replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
}
function showDashboard() {
  loginCard.classList.add("hidden");
  dashboard.classList.remove("hidden");
  loadAdminFiles();
}
async function checkSession() {
  const response = await fetch("/api/me");
  const data = await response.json();
  if (data.admin) showDashboard();
}
loginForm.addEventListener("submit", async event => {
  event.preventDefault();
  loginMessage.textContent = "Đang kiểm tra...";
  const token = document.querySelector("#token").value;
  const response = await fetch("/api/login", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token })
  });
  const data = await response.json();
  if (!response.ok) { loginMessage.textContent = data.error || "Không đăng nhập được."; return; }
  document.querySelector("#token").value = "";
  loginMessage.textContent = "";
  showDashboard();
});
uploadForm.addEventListener("submit", async event => {
  event.preventDefault();
  uploadMessage.textContent = "Đang thêm liên kết...";
  const response = await fetch("/api/admin/files", { method: "POST", body: new FormData(uploadForm) });
  const data = await response.json();
  if (!response.ok) { uploadMessage.textContent = data.error || "Tải lên thất bại."; return; }
  uploadForm.reset();
  uploadMessage.textContent = "Đã thêm file vào Mochy.";
  loadAdminFiles();
});
async function loadAdminFiles() {
  const response = await fetch("/api/admin/files");
  if (!response.ok) { location.reload(); return; }
  const files = await response.json();
  adminCount.textContent = `${files.length} files`;
  if (!files.length) {
    adminFiles.innerHTML = `<div class="empty-state"><h3>Chưa có file nào</h3><p>Thêm file đầu tiên ở phía trên.</p></div>`;
    return;
  }
  adminFiles.innerHTML = files.map(file => `
    <article class="admin-file">
      <div class="admin-file-info"><b>${esc(file.title)}</b><small>${esc(file.originalName)} · ${esc(file.category)}</small></div>
      <span class="visibility ${file.visibility !== "public" ? "private" : ""}">
  ${file.visibility === "internal" ? "Internal" : file.visibility === "members" ? "Members" : "Public"}
</span>
      <button class="delete-btn" data-delete="${esc(file.id)}">Xóa</button>
    </article>`).join("");
  adminFiles.querySelectorAll("[data-delete]").forEach(button => button.addEventListener("click", async () => {
    if (!confirm("Xóa file này khỏi Mochy?")) return;
    const result = await fetch(`/api/admin/files/${encodeURIComponent(button.dataset.delete)}`, { method: "DELETE" });
    if (result.ok) loadAdminFiles();
  }));
}
document.querySelector("#logout").addEventListener("click", async () => {
  await fetch("/api/logout", { method: "POST" });
  dashboard.classList.add("hidden");
  loginCard.classList.remove("hidden");
});
checkSession();
