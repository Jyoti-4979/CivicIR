// ===============================
// CONFIG
// ===============================
const API_URL = "https://civicir-backend.onrender.com";

// ===============================
// GLOBAL STATE
// ===============================
let tempComplaint = null;
let selectedIssue = "";

// ===============================
// GET TOKEN
// ===============================
function getToken() {
  return sessionStorage.getItem("token");
}

// ===============================
// ISSUE CARD SELECTION
// ===============================
function selectIssue(element, issueName) {
  document.querySelectorAll(".issue-card").forEach(card =>
    card.classList.remove("selected")
  );
  element.classList.add("selected");
  selectedIssue = issueName;
  document.getElementById("issueType").value = issueName;
}

// ===============================
// UPDATE STATS FROM API
// ===============================
async function updateStats() {
  const token = getToken();
  if (!token) return;

  try {
    const res = await fetch(`${API_URL}/api/issues/my`, {
      headers: { Authorization: `Bearer ${token}` }
    });

    if (!res.ok) return;

    const issues = await res.json();

    const total = issues.length;
    const pending = issues.filter(i => i.status === "Pending").length;
    const resolved = issues.filter(i => i.status === "Resolved").length;

    const totalEl = document.getElementById("totalCount");
    const pendingEl = document.getElementById("pendingCount");
    const resolvedEl = document.getElementById("resolvedCount");

    if (totalEl) totalEl.innerText = total;
    if (pendingEl) pendingEl.innerText = pending;
    if (resolvedEl) resolvedEl.innerText = resolved;

    // Feature 3 — render complaint history
    renderMyComplaints(issues);

  } catch (err) {
    console.error("Failed to fetch stats:", err.message);
  }
}

// ===============================
// Feature 3 — RENDER USER COMPLAINTS
// ===============================
function renderMyComplaints(issues) {
  const section = document.getElementById("myComplaintsSection");
  const tbody = document.getElementById("myComplaintsBody");

  if (!section || !tbody) return;

  if (issues.length === 0) {
    section.style.display = "none";
    return;
  }

  section.style.display = "block";
  tbody.innerHTML = "";

  issues.forEach(issue => {
    const row = document.createElement("tr");

    // ID
    const tdId = document.createElement("td");
    tdId.textContent = issue._id.slice(-8).toUpperCase();

    // Type
    const tdType = document.createElement("td");
    tdType.textContent = issue.type;

    // Description
    const tdDesc = document.createElement("td");
    tdDesc.textContent = issue.description;
    tdDesc.style.maxWidth = "200px";
    tdDesc.style.whiteSpace = "nowrap";
    tdDesc.style.overflow = "hidden";
    tdDesc.style.textOverflow = "ellipsis";
    tdDesc.title = issue.description;

    // Location
    const tdLocation = document.createElement("td");
    tdLocation.textContent = issue.city + ", " + issue.state;

    // Date
    const tdDate = document.createElement("td");
    tdDate.textContent = new Date(issue.date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric"
    });

    // Status badge
    const tdStatus = document.createElement("td");
    const badge = document.createElement("span");
    badge.textContent = issue.status;
    badge.className = issue.status === "Resolved"
      ? "badge badge-resolved"
      : "badge badge-pending";
    tdStatus.appendChild(badge);

    row.appendChild(tdId);
    row.appendChild(tdType);
    row.appendChild(tdDesc);
    row.appendChild(tdLocation);
    row.appendChild(tdDate);
    row.appendChild(tdStatus);

    tbody.appendChild(row);
  });
}

// ===============================
// SHOW PREVIEW MODAL
// ===============================
function showPreview() {
  document.getElementById("previewIssue").innerText = tempComplaint.issueType;
  document.getElementById("previewDesc").innerText = tempComplaint.description;
  document.getElementById("previewAddress").innerText =
    tempComplaint.state + ", " +
    tempComplaint.city + ", " +
    tempComplaint.address;
  document.getElementById("previewModal").style.display = "flex";
}

// ===============================
// CLOSE SUCCESS MODAL
// ===============================
function closeSuccessModal() {
  document.getElementById("successModal").style.display = "none";
}

// ===============================
// LOGOUT
// ===============================
function logout() {
  sessionStorage.removeItem("token");
  sessionStorage.removeItem("username");
  sessionStorage.removeItem("role");
  window.location.href = "login.html";
}

// ===============================
// Feature 2 — CHECK LOGIN + SHOW ADMIN BUTTON
// ===============================
function checkLoginStatus() {
  const token = getToken();
  const username = sessionStorage.getItem("username");
  const role = sessionStorage.getItem("role");
  const authNav = document.getElementById("authNav");

  if (!authNav) return;

  if (token && username) {
    // Feature 2 — show admin portal button if admin
    if (role === "admin") {
      const adminItem = document.createElement("li");
      adminItem.innerHTML = `
        <a href="admin.html" style="
          background:#d1495b;
          color:white;
          padding:8px 16px;
          border-radius:8px;
          font-size:13px;
          font-weight:500;
          text-decoration:none;
        ">
          <i class="fa-solid fa-gauge"></i> Admin Portal
        </a>`;
      authNav.appendChild(adminItem);
    }

    const userItem = document.createElement("li");
    userItem.innerHTML = `
      <span class="username-tag">
        Hi, ${username}
      </span>`;
    authNav.appendChild(userItem);

    const logoutItem = document.createElement("li");
    logoutItem.innerHTML = `
      <a href="#" onclick="logout()" class="logout-link">
        Logout
      </a>`;
    authNav.appendChild(logoutItem);

  } else {
    const loginItem = document.createElement("li");
    loginItem.innerHTML = `<a href="login.html">Login / Register</a>`;
    authNav.appendChild(loginItem);
  }
}

// ===============================
// DOM READY
// ===============================
document.addEventListener("DOMContentLoaded", function () {

  checkLoginStatus();
  updateStats();

  const form = document.getElementById("issueForm");
  const confirmBtn = document.getElementById("confirmSubmit");
  const cancelBtn = document.getElementById("cancelPreview");

  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();

      if (!selectedIssue) {
        alert("Please select an issue type.");
        return;
      }

      if (!getToken()) {
        alert("Please login first to submit a complaint.");
        window.location.href = "login.html";
        return;
      }

      const description = document.getElementById("description").value.trim();
      const state = document.getElementById("state").value.trim();
      const city = document.getElementById("city").value.trim();
      const address = document.getElementById("address").value.trim();
      const imageFile = document.getElementById("image").files[0];

      if (!description || !state || !city || !address) {
        alert("Please fill in all fields.");
        return;
      }

      if (imageFile) {
        const reader = new FileReader();
        reader.onload = function (e) {
          tempComplaint = {
            issueType: selectedIssue,
            description,
            state,
            city,
            address,
            image: e.target.result
          };
          showPreview();
        };
        reader.readAsDataURL(imageFile);
      } else {
        tempComplaint = {
          issueType: selectedIssue,
          description,
          state,
          city,
          address,
          image: null
        };
        showPreview();
      }
    });
  }

  if (confirmBtn) {
    confirmBtn.addEventListener("click", async function () {
      if (!tempComplaint) return;

      const token = getToken();
      if (!token) {
        alert("Session expired. Please login again.");
        window.location.href = "login.html";
        return;
      }

      try {
        confirmBtn.disabled = true;
        confirmBtn.innerText = "Submitting...";

        const res = await fetch(`${API_URL}/api/issues`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            type: tempComplaint.issueType,
            description: tempComplaint.description,
            state: tempComplaint.state,
            city: tempComplaint.city,
            address: tempComplaint.address,
            image: tempComplaint.image
          })
        });

        const data = await res.json();

        if (!res.ok) {
          alert(data.message || "Failed to submit complaint.");
          return;
        }

        document.getElementById("successTracking").innerText =
          data._id.slice(-8).toUpperCase();

        document.getElementById("previewModal").style.display = "none";
        document.getElementById("successModal").style.display = "flex";

        document.getElementById("issueForm").reset();
        selectedIssue = "";
        document.getElementById("issueType").value = "";
        document.querySelectorAll(".issue-card").forEach(card =>
          card.classList.remove("selected")
        );

        tempComplaint = null;
        updateStats();

      } catch (err) {
        alert("Network error. Please check your connection.");
        console.error("Submit error:", err.message);
      } finally {
        confirmBtn.disabled = false;
        confirmBtn.innerText = "Confirm & Submit";
      }
    });
  }

  if (cancelBtn) {
    cancelBtn.addEventListener("click", function () {
      document.getElementById("previewModal").style.display = "none";
    });
  }
});