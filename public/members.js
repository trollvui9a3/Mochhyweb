const loginSection = document.getElementById("member-login");
const dashboard = document.getElementById("member-dashboard");

const form = document.getElementById("member-form");
const codeInput = document.getElementById("member-code");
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
  const number = Number(size);

  if (!number || number <= 0) return "";

  if (number < 1024) return number + " B";
  if (number < 1024 ** 2) return (number / 1024).toFixed(1) + " KB";
  if (number < 1024 ** 3) return (number / 1024 ** 2).toFixed(1) + " MB";

  return (number / 1024 ** 3).toFixed(2) + " GB";
}

function showLogin() {
  loginSection.hidden = false;
  dashboard.hidden = true;
  files = [];
  filesContainer.innerHTML = "";
  countElement.textContent = "0 tệp";
}

function showDashboard() {
  loginSection.hidden = true;
  dashboard.hidden = false;
}

function setMessage(text, isError = true) {
  message.textContent = text;
  message.style.color = isError ? "#a34b3d" : "#43845c";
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

  let data = {};

  try {
    data = await response.json();
  } catch {
    data = {};
  }

  if (!response.ok) {
    throw new Error(data.error || data.message || "Có lỗi xảy ra.");
  }

  return data;
}

async function loadFiles() {
  countElement.textContent = "Đang tải...";

  try {
    const data = await api("/api/member/files");

    files = Array.isArray(data) ? data : data.files || [];

    renderFiles();
  } catch (error) {
    countElement.textContent = "Không thể tải danh sách tệp.";
    filesContainer.innerHTML = `
      <p>${escapeHtml(error.message)}</p>
    `;
  }
}

function renderFiles() {
  const filtered = files.filter(file => {
    const category = file.category || "Khác";

    const matchCategory =
      currentCategory === "all" || category === currentCategory;

    const text = [
      file.name,
      file.description,
      file.category
    ].join(" ").toLowerCase();

    const matchKeyword = text.includes(keyword);

    return matchCategory && matchKeyword;
  });

  countElement.textContent = `${filtered.length} tệp`;

  if (!filtered.length) {
    filesContainer.innerHTML = `
      <p>Không tìm thấy tệp phù hợp.</p>
    `;
    return;
  }

  filesContainer.innerHTML = filtered.map(file => {
    const name = escapeHtml(file.name || "Tệp không tên");
    const category = escapeHtml(file.category || "Khác");
    const size = formatSize(file.size);
    const description = escapeHtml(file.description || "");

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

async function checkSession() {
  try {
    await api("/api/member/me");
    showDashboard();
    await loadFiles();
  } catch {
    showLogin();
  }
}

form.addEventListener("submit", async event => {
  event.preventDefault();

  const code = codeInput.value.trim();

  if (!code) {
    setMessage("Vui lòng nhập mã thành viên.");
    return;
  }

  const submitButton = form.querySelector(".member-submit");

  submitButton.disabled = true;
  submitButton.textContent = "Đang đăng nhập...";
  setMessage("");

  try {
    await api("/api/member/login", {
      method: "POST",
      body: JSON.stringify({ code })
    });

    codeInput.value = "";
    currentCategory = "all";
    keyword = "";
    searchInput.value = "";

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
  } catch (error) {
    setMessage(error.message);
  } finally {
    logoutButtons.forEach(button => {
      if (button) button.disabled = false;
    });

    showLogin();
    setMessage("Đã đăng xuất.", false);
  }
}

logoutButtons.forEach(button => {
  if (button) {
    button.addEventListener("click", logout);
  }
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

checkSession();
