const login = document.getElementById("member-login");
const dashboard = document.getElementById("member-dashboard");
const form = document.getElementById("member-form");
const codeInput = document.getElementById("member-code");
const message = document.getElementById("member-message");
const filesBox = document.getElementById("member-files");

function showLogin() {
  login.hidden = false;
  dashboard.hidden = true;
}

function showDashboard() {
  login.hidden = true;
  dashboard.hidden = false;
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

async function loadFiles() {
  const response = await fetch("/api/member/files");
  const data = await response.json();

  if (!response.ok) {
    showLogin();
    return;
  }

  filesBox.innerHTML = "";

  if (!data.files || data.files.length === 0) {
    filesBox.innerHTML = "<p>Chưa có tệp nào.</p>";
    return;
  }

  data.files.forEach(file => {
    const card = document.createElement("article");
    card.className = "file-card";

    card.innerHTML = `
      <h3>${escapeHTML(file.name)}</h3>
      <a href="/member-download/${encodeURIComponent(file.id)}">
        Tải xuống
      </a>
    `;

    filesBox.appendChild(card);
  });
}

async function checkSession() {
  try {
    const response = await fetch("/api/member/me");

    if (response.ok) {
      showDashboard();
      await loadFiles();
    } else {
      showLogin();
    }
  } catch {
    showLogin();
  }
}

form.addEventListener("submit", async event => {
  event.preventDefault();

  message.textContent = "Đang kiểm tra...";

  try {
    const response = await fetch("/api/member/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        code: codeInput.value
      })
    });

    const data = await response.json();

    if (!response.ok) {
      message.textContent = data.error || "Đăng nhập thất bại.";
      return;
    }

    codeInput.value = "";
    message.textContent = "";
    showDashboard();
    await loadFiles();
  } catch {
    message.textContent = "Không thể kết nối máy chủ.";
  }
});

document.getElementById("member-logout").addEventListener("click", async () => {
  await fetch("/api/member/logout", { method: "POST" });
  filesBox.innerHTML = "";
  showLogin();
});

checkSession();
