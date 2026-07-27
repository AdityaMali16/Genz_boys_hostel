// admin.js — admin panel: login, notice board editor, resident CRUD
import { auth, db } from "./firebase-config.js";
import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js";
import {
  doc,
  getDoc,
  setDoc,
  deleteDoc,
  collection,
  getDocs
} from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js";

/* ---------------- Elements ---------------- */
const loginView = document.getElementById("login-view");
const dashboardView = document.getElementById("dashboard-view");
const logoutBtn = document.getElementById("logout-btn");

const loginForm = document.getElementById("login-form");
const loginMsg = document.getElementById("login-msg");

const boardForm = document.getElementById("board-form");
const boardMsg = document.getElementById("board-msg");

const residentForm = document.getElementById("resident-form");
const residentMsg = document.getElementById("resident-msg");
const paymentsEditor = document.getElementById("payments-editor");
const addPaymentLineBtn = document.getElementById("add-payment-line");
const clearFormBtn = document.getElementById("clear-form-btn");
const residentListEl = document.getElementById("resident-list-items");

/* ---------------- Auth ---------------- */

onAuthStateChanged(auth, (user) => {
  if (user) {
    loginView.style.display = "none";
    dashboardView.style.display = "block";
    logoutBtn.style.display = "inline-block";
    loadBoardIntoForm();
    loadResidentList();
  } else {
    loginView.style.display = "block";
    dashboardView.style.display = "none";
    logoutBtn.style.display = "none";
  }
});

loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  loginMsg.textContent = "";
  const email = document.getElementById("login-email").value.trim();
  const password = document.getElementById("login-password").value;
  try {
    await signInWithEmailAndPassword(auth, email, password);
  } catch (err) {
    loginMsg.textContent = "Login failed — check email/password.";
  }
});

logoutBtn.addEventListener("click", () => signOut(auth));

/* ---------------- Notice board editor ---------------- */

async function loadBoardIntoForm() {
  try {
    const snap = await getDoc(doc(db, "settings", "noticeBoard"));
    const data = snap.exists() ? snap.data() : {};
    document.getElementById("b-rooms").value = data.roomsLeft || "";
    document.getElementById("b-wifi").value = data.wifiSpeed || "";
    document.getElementById("b-mess").value = data.messTiming || "";
    document.getElementById("b-curfew").value = data.curfew || "";
  } catch (err) {
    boardMsg.textContent = "Couldn't load board settings.";
    boardMsg.className = "msg err";
  }
}

boardForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  boardMsg.textContent = "Saving…";
  boardMsg.className = "msg";
  try {
    await setDoc(doc(db, "settings", "noticeBoard"), {
      roomsLeft: document.getElementById("b-rooms").value.trim(),
      wifiSpeed: document.getElementById("b-wifi").value.trim(),
      messTiming: document.getElementById("b-mess").value.trim(),
      curfew: document.getElementById("b-curfew").value.trim()
    });
    boardMsg.textContent = "Saved — homepage board updated.";
    boardMsg.className = "msg ok";
  } catch (err) {
    boardMsg.textContent = "Save failed: " + err.message;
    boardMsg.className = "msg err";
  }
});

/* ---------------- Payment line editor ---------------- */

function addPaymentLine(date = "", amount = "", mode = "") {
  const line = document.createElement("div");
  line.className = "payment-line";
  line.innerHTML = `
    <input type="date" class="p-date" value="${date}">
    <input type="number" class="p-amount" placeholder="Amount" value="${amount}">
    <input type="text" class="p-mode" placeholder="Mode (UPI/Cash)" value="${mode}">
    <button type="button" title="Remove">✕</button>
  `;
  line.querySelector("button").addEventListener("click", () => line.remove());
  paymentsEditor.appendChild(line);
}

addPaymentLineBtn.addEventListener("click", () => addPaymentLine());

function readPaymentLines() {
  return Array.from(paymentsEditor.querySelectorAll(".payment-line"))
    .map((line) => ({
      date: line.querySelector(".p-date").value,
      amount: Number(line.querySelector(".p-amount").value) || 0,
      mode: line.querySelector(".p-mode").value.trim()
    }))
    .filter((p) => p.date || p.amount || p.mode);
}

function clearResidentForm() {
  residentForm.reset();
  paymentsEditor.innerHTML = "";
  addPaymentLine();
  residentMsg.textContent = "";
}
clearFormBtn.addEventListener("click", clearResidentForm);
clearResidentForm(); // start with one blank payment line

/* ---------------- Resident CRUD ---------------- */

residentForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const id = document.getElementById("r-id").value.trim().toUpperCase();
  if (!id) return;

  residentMsg.textContent = "Saving…";
  residentMsg.className = "msg";

  const data = {
    name: document.getElementById("r-name").value.trim(),
    roomNo: document.getElementById("r-room").value.trim(),
    rent: Number(document.getElementById("r-rent").value) || 0,
    phone: document.getElementById("r-phone").value.trim(),
    depositStatus: document.getElementById("r-deposit").value,
    joinDate: document.getElementById("r-join").value,
    payments: readPaymentLines()
  };

  try {
    await setDoc(doc(db, "residents", id), data);
    residentMsg.textContent = `Saved resident GZ/${id}.`;
    residentMsg.className = "msg ok";
    loadResidentList();
  } catch (err) {
    residentMsg.textContent = "Save failed: " + err.message;
    residentMsg.className = "msg err";
  }
});

async function loadResidentList() {
  residentListEl.innerHTML = `<p class="msg">Loading…</p>`;
  try {
    const snap = await getDocs(collection(db, "residents"));
    if (snap.empty) {
      residentListEl.innerHTML = `<p class="msg">No residents added yet.</p>`;
      return;
    }
    residentListEl.innerHTML = "";
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      const row = document.createElement("div");
      row.className = "resident-row";
      const isPending = (d.depositStatus || "pending").toLowerCase() !== "paid";
      const whatsappBtn =
        isPending && d.phone
          ? `<button data-action="whatsapp" style="border-color:var(--ok); color:var(--ok);">Send Reminder ↗</button>`
          : "";
      row.innerHTML = `
        <div>
          <strong>${d.name || "Unnamed"}</strong>
          <div class="meta">GZ/${docSnap.id} · Room ${d.roomNo || "—"} · ${d.depositStatus || "pending"}</div>
        </div>
        <div class="actions">
          ${whatsappBtn}
          <button data-action="edit">Edit</button>
          <button data-action="delete">Delete</button>
        </div>
      `;
      row.querySelector('[data-action="edit"]').addEventListener("click", () => editResident(docSnap.id, d));
      row.querySelector('[data-action="delete"]').addEventListener("click", () => removeResident(docSnap.id));
      const waBtn = row.querySelector('[data-action="whatsapp"]');
      if (waBtn) waBtn.addEventListener("click", () => sendWhatsAppReminder(d));
      residentListEl.appendChild(row);
    });
  } catch (err) {
    residentListEl.innerHTML = `<p class="msg err">Couldn't load residents: ${err.message}</p>`;
  }
}

function editResident(id, d) {
  document.getElementById("r-id").value = id;
  document.getElementById("r-name").value = d.name || "";
  document.getElementById("r-room").value = d.roomNo || "";
  document.getElementById("r-rent").value = d.rent || "";
  document.getElementById("r-phone").value = d.phone || "";
  document.getElementById("r-deposit").value = d.depositStatus || "pending";
  document.getElementById("r-join").value = d.joinDate || "";
  paymentsEditor.innerHTML = "";
  const payments = Array.isArray(d.payments) ? d.payments : [];
  if (payments.length) {
    payments.forEach((p) => addPaymentLine(p.date, p.amount, p.mode));
  } else {
    addPaymentLine();
  }
  window.scrollTo({ top: residentForm.offsetTop - 100, behavior: "smooth" });
}

function sendWhatsAppReminder(resident) {
  const phone = (resident.phone || "").replace(/\D/g, "");
  if (!phone || phone.length !== 10) {
    alert("Valid 10-digit WhatsApp number nahi mila is resident ke liye. Pehle Edit karke number add karo.");
    return;
  }
  const rentText = resident.rent ? `₹${Number(resident.rent).toLocaleString("en-IN")}` : "your rent";
  const message =
    `Hi ${resident.name || "there"}, this is a reminder from GenZ Boys Hostel — ` +
    `your fees (${rentText}) is currently pending. Please clear it at your earliest convenience. Thank you!`;
  const url = `https://wa.me/91${phone}?text=${encodeURIComponent(message)}`;
  window.open(url, "_blank");
}

async function removeResident(id) {
  if (!confirm(`Delete resident GZ/${id}? This can't be undone.`)) return;
  try {
    await deleteDoc(doc(db, "residents", id));
    loadResidentList();
  } catch (err) {
    alert("Delete failed: " + err.message);
  }
}
