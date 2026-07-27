// app.js — public site behaviour: notice board, nav, resident portal lookup
import { db } from "./firebase-config.js";
import {
  doc,
  getDoc
} from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js";

/* ---------------- Notice board (signature element) ---------------- */
// Falls back to these defaults if Firestore doc settings/noticeBoard doesn't exist yet.
// To make this live, create a document at settings/noticeBoard in Firestore with
// fields: roomsLeft, wifiSpeed, messTiming, curfew (all strings/numbers).

const DEFAULT_BOARD = {
  roomsLeft: "6",
  wifiSpeed: "200 Mbps",
  messTiming: "8–10 / 1–3 / 8–10",
  curfew: "11:30 PM"
};

const boardRowsEl = document.getElementById("board-rows");
const boardClockEl = document.getElementById("board-clock");

function renderBoard(data) {
  const rows = [
    ["Rooms available", data.roomsLeft],
    ["Wi-Fi speed", data.wifiSpeed],
    ["Mess timing", data.messTiming],
    ["Gate closes", data.curfew]
  ];
  boardRowsEl.innerHTML = rows
    .map(
      ([label, value]) => `
      <div class="board-row">
        <span class="label">${label}</span>
        <span class="value"><span class="flip">${value}</span></span>
      </div>`
    )
    .join("");
}

function tickClock() {
  const now = new Date();
  boardClockEl.textContent = now.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit"
  });
}
tickClock();
setInterval(tickClock, 1000 * 30);

async function loadBoard() {
  renderBoard(DEFAULT_BOARD); // show something immediately
  try {
    const snap = await getDoc(doc(db, "settings", "noticeBoard"));
    if (snap.exists()) {
      renderBoard({ ...DEFAULT_BOARD, ...snap.data() });
    }
  } catch (err) {
    // Firestore not reachable / rules not set yet — defaults already shown.
    console.warn("Notice board: using defaults —", err.message);
  }
}
loadBoard();

/* ---------------- Mobile nav toggle ---------------- */

const navToggle = document.querySelector(".nav-toggle");
const navLinks = document.querySelector(".nav-links");
if (navToggle) {
  navToggle.addEventListener("click", () => {
    const showing = navLinks.style.display === "flex";
    navLinks.style.display = showing ? "none" : "flex";
    navLinks.style.cssText += showing
      ? ""
      : "position:absolute; top:72px; left:0; right:0; background:#1c1917; flex-direction:column; padding:20px 24px; gap:16px; border-bottom:1px solid #383330;";
  });
}

/* ---------------- Footer year ---------------- */
document.getElementById("year").textContent = new Date().getFullYear();

/* ---------------- Resident portal lookup ---------------- */

const form = document.getElementById("portal-lookup-form");
const statusEl = document.getElementById("portal-status");
const idInput = document.getElementById("resident-id");

function money(n) {
  return "₹" + Number(n || 0).toLocaleString("en-IN");
}

function renderEmpty() {
  statusEl.innerHTML = `<p class="status-empty">Enter your Resident ID to view your stay details.</p>`;
}

function renderError(message) {
  statusEl.innerHTML = `<p class="status-error">${message}</p>`;
}

function renderLoading() {
  statusEl.innerHTML = `<p class="status-empty">Looking up your details…</p>`;
}

function renderResident(id, data) {
  const deposit = (data.depositStatus || "pending").toLowerCase();
  const badgeClass = deposit === "paid" ? "paid" : "pending";
  const payments = Array.isArray(data.payments) ? data.payments : [];

  const paymentRows = payments.length
    ? payments
        .map(
          (p) => `
          <div class="payment-row">
            <span>${p.date || "—"} · ${p.mode || "—"}</span>
            <span class="amt">${money(p.amount)}</span>
          </div>`
        )
        .join("")
    : `<p class="status-empty" style="font-size:13.5px;">No payment history recorded yet.</p>`;

  statusEl.innerHTML = `
    <div class="status-card">
      <h3>${data.name || "Resident"}</h3>
      <div class="sub">Resident ID: GZ/${id} · Room ${data.roomNo || "—"}</div>
      <span class="status-badge ${badgeClass}">Deposit ${deposit}</span>

      <div class="status-grid">
        <div class="item">
          <div class="label">Monthly rent</div>
          <div class="value">${data.rent ? money(data.rent) : "—"}</div>
        </div>
        <div class="item">
          <div class="label">Joined on</div>
          <div class="value">${data.joinDate || "—"}</div>
        </div>
      </div>

      <div class="payment-history">
        <h4>Payment history</h4>
        ${paymentRows}
      </div>
    </div>
  `;
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const raw = idInput.value.trim();
  if (!raw) return;

  // Accept either "0042" or "GZ0042" typed in — normalise to the stored doc id.
  const id = raw.toUpperCase().replace(/^GZ\/?/, "");

  renderLoading();
  try {
    const snap = await getDoc(doc(db, "residents", id));
    if (!snap.exists()) {
      renderError(
        `No resident found for ID "GZ/${id}". Double-check with hostel management.`
      );
      return;
    }
    renderResident(id, snap.data());
  } catch (err) {
    console.error(err);
    renderError(
      "Couldn't reach the server right now. Please try again in a moment."
    );
  }
});
