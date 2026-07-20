// ===============================
// CONFIG
// ===============================
const API_URL = "https://civicir-backend.onrender.com";

// ===============================
// GLOBAL STATE
// ===============================
let complaints = [];
let statusChartInstance = null;
let issueChartInstance = null;

// ===============================
// GET TOKEN
// ===============================
function getToken() {
  return sessionStorage.getItem("token");
}

// ===============================
// PROTECT PAGE
// ===============================
function checkAdminAccess() {
  const token = sessionStorage.getItem("token");
  const role = sessionStorage.getItem("role");

  if (!token || role !== "admin") {
    window.location.href = "login.html";
    return false;
  }

  const username = sessionStorage.getItem("username");
  const welcomeEl = document.getElementById("adminWelcome");
  if (welcomeEl) {
    welcomeEl.textContent = `Welcome, ${username}`;
  }

  return true;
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
// SANITIZE — prevents XSS
// ===============================
function sanitize(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;");
}

// ===============================
// FETCH ALL ISSUES FROM API
// ===============================
async function fetchIssues() {
  const token = getToken();
  if (!token) {
    window.location.href = "login.html";
    return;
  }

  try {
    const res = await fetch(`${API_URL}/api/issues`, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    if (res.status === 403) {
      alert("Admin access only.");
      window.location.href = "login.html";
      return;
    }

    if (!res.ok) {
      alert("Failed to load issues.");
      return;
    }

    complaints = await res.json();

    updateAdminStats();
    applyFilters();
    renderCharts();

  } catch (err) {
    console.error("Fetch issues error:", err.message);
    alert("Network error. Is the server running?");
  }
}

// ===============================
// UPDATE STATS
// ===============================
function updateAdminStats() {
  const total = complaints.length;
  const pending = complaints.filter(c => c.status === "Pending").length;
  const resolved = complaints.filter(c => c.status === "Resolved").length;

  document.getElementById("adminTotal").innerText = total;
  document.getElementById("adminPending").innerText = pending;
  document.getElementById("adminResolved").innerText = resolved;
}

function updateAdminStatsFiltered(filtered) {
  const total = filtered.length;
  const pending = filtered.filter(c => c.status === "Pending").length;
  const resolved = filtered.filter(c => c.status === "Resolved").length;

  document.getElementById("adminTotal").innerText = total;
  document.getElementById("adminPending").innerText = pending;
  document.getElementById("adminResolved").innerText = resolved;
}

// ===============================
// RENDER TABLE — Feature 1
// Description column added
// ===============================
function renderTable(filteredComplaints) {
  const tbody = document.querySelector("#adminTable tbody");
  tbody.innerHTML = "";

  if (filteredComplaints.length === 0) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 7;
    cell.textContent = "No complaints found.";
    cell.style.textAlign = "center";
    cell.style.padding = "20px";
    row.appendChild(cell);
    tbody.appendChild(row);
    return;
  }

  filteredComplaints.forEach((complaint) => {
    const row = document.createElement("tr");

    // ID
    const tdId = document.createElement("td");
    tdId.textContent = sanitize(complaint._id.slice(-8).toUpperCase());

    // Issue Type
    const tdType = document.createElement("td");
    tdType.textContent = sanitize(complaint.type);

    // Description — Feature 1
    const tdDesc = document.createElement("td");
    tdDesc.textContent = sanitize(complaint.description);
    tdDesc.style.maxWidth = "200px";
    tdDesc.style.whiteSpace = "nowrap";
    tdDesc.style.overflow = "hidden";
    tdDesc.style.textOverflow = "ellipsis";
    tdDesc.title = sanitize(complaint.description); // show full on hover

    // Location
    const tdLocation = document.createElement("td");
    tdLocation.textContent = sanitize(complaint.state) + ", " + sanitize(complaint.city);

    // Status
    const tdStatus = document.createElement("td");
    const statusBadge = document.createElement("span");
    statusBadge.textContent = sanitize(complaint.status);
    statusBadge.style.padding = "4px 10px";
    statusBadge.style.borderRadius = "20px";
    statusBadge.style.fontSize = "11px";
    statusBadge.style.fontWeight = "600";
    statusBadge.style.background = complaint.status === "Resolved" ? "#e8f5e9" : "#fff3e0";
    statusBadge.style.color = complaint.status === "Resolved" ? "#2e7d32" : "#e65100";
    tdStatus.appendChild(statusBadge);

    // Photo
    const tdPhoto = document.createElement("td");
    if (complaint.image) {
      const btn = document.createElement("button");
      btn.textContent = "View";
      btn.onclick = () => viewPhoto(complaint.image);
      tdPhoto.appendChild(btn);
    } else {
      tdPhoto.textContent = "No Photo";
    }

    // Action
    const tdAction = document.createElement("td");
    if (complaint.status === "Pending") {
      const resolveBtn = document.createElement("button");
      resolveBtn.textContent = "Resolve";
      resolveBtn.onclick = () => markResolved(complaint._id);
      tdAction.appendChild(resolveBtn);
    } else {
      tdAction.textContent = "✓ Done";
      tdAction.style.color = "#2e7d32";
      tdAction.style.fontWeight = "600";
    }

    row.appendChild(tdId);
    row.appendChild(tdType);
    row.appendChild(tdDesc);
    row.appendChild(tdLocation);
    row.appendChild(tdStatus);
    row.appendChild(tdPhoto);
    row.appendChild(tdAction);

    tbody.appendChild(row);
  });
}

// ===============================
// MARK RESOLVED
// ===============================
async function markResolved(id) {
  const token = getToken();

  try {
    const res = await fetch(`${API_URL}/api/issues/${id}/status`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ status: "Resolved" })
    });

    if (!res.ok) {
      alert("Failed to update status.");
      return;
    }

    const index = complaints.findIndex(c => c._id === id);
    if (index !== -1) {
      complaints[index].status = "Resolved";
    }

    updateAdminStats();
    applyFilters();
    renderCharts();

  } catch (err) {
    console.error("Resolve error:", err.message);
    alert("Network error.");
  }
}

// ===============================
// APPLY FILTERS
// ===============================
function applyFilters() {
  const searchValue = document.getElementById("searchInput").value.toLowerCase();
  const statusValue = document.getElementById("statusFilter").value;
  const fromDateValue = document.getElementById("fromDate").value;
  const toDateValue = document.getElementById("toDate").value;

  let filtered = complaints;

  if (searchValue) {
    filtered = filtered.filter(c =>
      c._id.slice(-8).toLowerCase().includes(searchValue) ||
      c.type.toLowerCase().includes(searchValue) ||
      c.description.toLowerCase().includes(searchValue)
    );
  }

  if (statusValue !== "All") {
    filtered = filtered.filter(c => c.status === statusValue);
  }

  if (fromDateValue) {
    filtered = filtered.filter(c =>
      new Date(c.date) >= new Date(fromDateValue)
    );
  }

  if (toDateValue) {
    const toDate = new Date(toDateValue);
    toDate.setHours(23, 59, 59, 999);
    filtered = filtered.filter(c =>
      new Date(c.date) <= toDate
    );
  }

  renderTable(filtered);
  updateAdminStatsFiltered(filtered);
  renderChartsFiltered(filtered);
}

// ===============================
// EVENT LISTENERS
// ===============================
document.getElementById("searchInput").addEventListener("input", applyFilters);
document.getElementById("statusFilter").addEventListener("change", applyFilters);
document.getElementById("fromDate").addEventListener("change", applyFilters);
document.getElementById("toDate").addEventListener("change", applyFilters);

// ===============================
// CHARTS
// ===============================
function renderCharts() {
  renderChartsFiltered(complaints);
}

function renderChartsFiltered(filtered) {
  const pending = filtered.filter(c => c.status === "Pending").length;
  const resolved = filtered.filter(c => c.status === "Resolved").length;

  if (statusChartInstance) statusChartInstance.destroy();
  statusChartInstance = new Chart(
    document.getElementById("statusChart"), {
      type: "doughnut",
      data: {
        labels: ["Pending", "Resolved"],
        datasets: [{
          data: [pending, resolved],
          backgroundColor: ["orange", "green"]
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false
      }
    }
  );

  const issueCounts = {};
  filtered.forEach(c => {
    issueCounts[c.type] = (issueCounts[c.type] || 0) + 1;
  });

  if (issueChartInstance) issueChartInstance.destroy();
  issueChartInstance = new Chart(
    document.getElementById("issueChart"), {
      type: "bar",
      data: {
        labels: Object.keys(issueCounts),
        datasets: [{
          label: "Complaints",
          data: Object.values(issueCounts),
          backgroundColor: "#007bff"
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false
      }
    }
  );
}

// ===============================
// PHOTO MODAL
// ===============================
function viewPhoto(imageSrc) {
  document.getElementById("modalImage").src = imageSrc;
  document.getElementById("photoModal").style.display = "flex";
}

function closePhoto() {
  document.getElementById("photoModal").style.display = "none";
}

// ===============================
// INIT
// ===============================
if (checkAdminAccess()) {
  fetchIssues();
}