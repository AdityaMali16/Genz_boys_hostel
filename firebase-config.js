// firebase-config.js
// Central Firebase init — imported by app.js (public site) and admin.js (admin panel).
// Using the modular v10 SDK via CDN so no npm/build step is needed.

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js";
import { getAnalytics, isSupported } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-analytics.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyAhL9vIrDpNSIa0Xfc4aAyrjaIGVy8RVro",
  authDomain: "genz-boys-hostel.firebaseapp.com",
  projectId: "genz-boys-hostel",
  storageBucket: "genz-boys-hostel.firebasestorage.app",
  messagingSenderId: "825877825273",
  appId: "1:825877825273:web:66bf12b47c7aa8fb570428",
  measurementId: "G-81BBW2DC4L"
};

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);

// Analytics only works in a real browser (not file://) and only if supported —
// guard it so it never breaks the rest of the site.
isSupported().then((ok) => {
  if (ok) getAnalytics(app);
});
