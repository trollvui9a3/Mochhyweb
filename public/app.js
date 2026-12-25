const filesEl = document.querySelector("#files");
const searchEl = document.querySelector("#search");
const countEl = document.querySelector("#count");
let allFiles = [];
let activeCategory = "all";

function formatSize(bytes) {
  if (!bytes) return "";
  const units = ["B", "KB", "MB", "GB"];
  let n = bytes, i = 0;
  while (n >= 1024 && i < units.length - 1) { n /= 1024; i++; }
  return `${n.toFixed(i ? 1 : 0)} ${units[i]}`;
}
function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
}
function render() {
  const term = searchEl.value.trim().toLocaleLowerCase("vi");
  const shown = allFiles.filter(file => {
    const matchesCategory = activeCategory === "all" || file.category === activeCategory;
    const text = `${file.title} ${file.description} ${file.category} ${file.originalName}`.toLocaleLowerCase("vi");
    return matchesCategory && text.includes(term);
  });
  countEl.textContent = `${shown.length} files`;
  if (!shown.length) {
    filesEl.innerHTML = `<div class="empty-state"><span>☁</span><h3>Không tìm thấy file</h3><p>Thử từ khóa hoặc danh mục khác nhé.</p></div>`;
    return;
  }
  filesEl.innerHTML = shown.map(file => `
    <article class="file-card">
      <div class="file-icon" aria-hidden="true">${file.category === "Game" ? "♟" : file.category === "Tài liệu" ? "▤" : file.category === "Ứng dụng" ? "✿" : "▧"}</div>
      <h3>${escapeHtml(file.title)}</h3>
      <p>${escapeHtml(file.description || file.originalName)}</p>
      <div class="file-meta"><span>${escapeHtml(file.category || "Khác")}</span><span>${formatSize(file.size)}</span></div>
      <div class="card-actions">
        <a class="download-btn" href="/download/${encodeURIComponent(file.id)}">↓ Tải file</a>
        ${file.externalUrl ? `<a class="external-btn" href="/go/${encodeURIComponent(file.id)}" target="_blank" rel="noopener noreferrer">Link ngoài ↗</a>` : ""}
      </div>
    </article>`).join("");
}
async function loadFiles() {
  try {
    const response = await fetch("/api/files");
    allFiles = await response.json();
    render();
  } catch {
    filesEl.innerHTML = `<div class="empty-state"><h3>Chưa kết nối được máy chủ</h3><p>Hãy thử tải lại trang sau.</p></div>`;
  }
}
searchEl.addEventListener("input", render);
document.querySelectorAll(".chip").forEach(button => button.addEventListener("click", () => {
  document.querySelector(".chip.active")?.classList.remove("active");
  button.classList.add("active");
  activeCategory = button.dataset.category;
  render();
}));
document.addEventListener("keydown", event => {
  if (event.key === "/" && document.activeElement !== searchEl) {
    event.preventDefault(); searchEl.focus();
  }
});
loadFiles();
