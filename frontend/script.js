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
// GET TOKEN FROM SESSION STORAGE
// ===============================
function getToken() {
  return sessionStorage.getItem("token");
}

// ===============================
// ISSUE CARD SELECTION — Fix #6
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
      headers: {
        Authorization: `Bearer ${token}`
      }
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

  } catch (err) {
    console.error("Failed to fetch stats:", err.message);
  }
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
// CHECK LOGIN STATUS ON LOAD
// ===============================
function checkLoginStatus() {
  const token = getToken();
  const username = sessionStorage.getItem("username");
  const navMenu = document.querySelector(".menu");

  if (token && username) {
    // user is logged in — show username and logout
    const logoutItem = document.createElement("li");
    logoutItem.innerHTML = `<span style="color:#d1495b;font-weight:500;">Hi, ${username}</span>`;

    const logoutBtn = document.createElement("li");
    logoutBtn.innerHTML = `<a href="#" onclick="logout()">Logout</a>`;

    navMenu.appendChild(logoutItem);
    navMenu.appendChild(logoutBtn);
  } else {
    // not logged in — show login link
    const loginItem = document.createElement("li");
    loginItem.innerHTML = `<a href="login.html">Login / Register</a>`;
    navMenu.appendChild(loginItem);
  }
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
// DOM READY
// ===============================
document.addEventListener("DOMContentLoaded", function () {

  checkLoginStatus();
  updateStats();

  const form = document.getElementById("issueForm");
  const confirmBtn = document.getElementById("confirmSubmit");
  const cancelBtn = document.getElementById("cancelPreview");

  // ===============================
  // FORM SUBMIT — show preview
  // ===============================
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

  // ===============================
  // CONFIRM SUBMIT — send to API
  // ===============================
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
        // show loading state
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

        // success — show tracking ID from database
        document.getElementById("successTracking").innerText =
          data._id.slice(-8).toUpperCase();

        document.getElementById("previewModal").style.display = "none";
        document.getElementById("successModal").style.display = "flex";

        // reset form
        document.getElementById("issueForm").reset();
        selectedIssue = "";
        document.getElementById("issueType").value = "";
        document.querySelectorAll(".issue-card").forEach(card =>
          card.classList.remove("selected")
        );

        tempComplaint = null;

        // refresh stats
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

  // ===============================
  // CANCEL / EDIT BUTTON
  // ===============================
  if (cancelBtn) {
    cancelBtn.addEventListener("click", function () {
      document.getElementById("previewModal").style.display = "none";
    });
  }
});