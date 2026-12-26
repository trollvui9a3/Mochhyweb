const loginSection = document.getElementById("member-login");
const dashboard = document.getElementById("member-dashboard");

const form = document.getElementById("member-form");
const codeInput = document.getElementById("member-code");
const submitButton = document.getElementById("member-submit");
const message = document.getElementById("member-message");

const filesContainer = document.getElementById("member-files");
const searchInput = document.getElementById("search");
const countElement = document.getElementById("count");

const logoutButtons = [
  document.getElementById("member-logout"),
  document.getElementById("member-logout-login")
];

let files = [];
let currentCategory = "all";
let keyword = "";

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

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function formatSize(size) {
  const n = Number(size);

  if (!n || n <= 0) return "";
  if (n < 1024) return n + " B";
  if (n < 1024 ** 2) return (n / 1024).toFixed(1) + " KB";
  if (n < 1024 ** 3) return (n / 1024 ** 2).toFixed(1) + " MB";

  return (n / 1024 ** 3).toFixed(2) + " GB";
}

function showLogin() {
  loginSection.hidden = false;
  dashboard.hidden = true;
  files = [];
  filesContainer.innerHTML = "";
}

function showDashboard() {
  loginSection.hidden = true;
  dashboard.hidden = false;
}

function setMessage(text, error = true) {
  message.textContent = text;
  message.style.color = error ? "#a34b3d" : "#43845c";
}

async function loadFiles() {
  countElement.textContent = "Đang tải...";

  try {
    const data = await api("/api/member/files");

    files = Array.isArray(data) ? data : data.files || [];

    renderFiles();
  } catch (error) {
    countElement.textContent = "Không tải được tệp";
    filesContainer.textContent = error.message;
  }
}

function renderFiles() {
  const filtered = files.filter(file => {
    const category = file.category || "Khác";

    const matchCategory =
      currentCategory === "all" ||
      category === currentCategory;

    const text = [
      file.name,
      file.description,
      file.category
    ].join(" ").toLowerCase();

    return matchCategory && text.includes(keyword);
  });

  countElement.textContent = `${filtered.length} tệp`;

  if (!filtered.length) {
    filesContainer.innerHTML = "<p>Không tìm thấy tệp phù hợp.</p>";
    return;
  }

  filesContainer.innerHTML = filtered.map(file => {
    const name = escapeHtml(file.name || "Tệp không tên");
    const category = escapeHtml(file.category || "Khác");
    const description = escapeHtml(file.description || "");
    const size = formatSize(file.size);

    return `
      <article class="file-card">
        <div class="file-icon">✦</div>

        <div class="file-meta">
          <h3>${name}</h3>
          <p>${category}${size ? " · " + escapeHtml(size) : ""}</p>
          ${description ? `<p>${description}</p>` : ""}
        </div>

        <div class="card-actions">
          <a
            class="download-btn"
            href="/member-download/${encodeURIComponent(file.id)}"
          >
            Tải xuống
          </a>
        </div>
      </article>
    `;
  }).join("");
}

form.addEventListener("submit", async event => {
  event.preventDefault();

  const code = codeInput.value.trim();

  if (!code) return;

  submitButton.disabled = true;
  submitButton.textContent = "Đang đăng nhập...";
  setMessage("");

  try {
    await api("/api/member/login", {
      method: "POST",
      body: JSON.stringify({ code })
    });

    codeInput.value = "";
    keyword = "";
    currentCategory = "all";
    searchInput.value = "";

    document.querySelectorAll(".chip").forEach(chip => {
      chip.classList.toggle(
        "active",
        chip.dataset.category === "all"
      );
    });

    showDashboard();
    await loadFiles();

  } catch (error) {
    setMessage(error.message);
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = "Đăng nhập";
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

searchInput.addEventListener("input", event => {
  keyword = event.target.value.trim().toLowerCase();
  renderFiles();
});

document.querySelectorAll(".chip").forEach(button => {
  button.addEventListener("click", () => {
    currentCategory = button.dataset.category;

    document.querySelectorAll(".chip").forEach(chip => {
      chip.classList.toggle("active", chip === button);
    });

    renderFiles();
  });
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
