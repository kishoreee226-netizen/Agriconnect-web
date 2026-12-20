// firebase-config.js - Secure Firebase Initialization & Offline-Ready Central Store

// 1. Config Object Freeze (కీస్ మార్చకుండా ఫ్రీజ్ చేయడం)
if (!window.__AGRI_FIREBASE_CONFIG__) {
  window.__AGRI_FIREBASE_CONFIG__ = Object.freeze({
    apiKey: "AIzaSyAkvZonftsuoC7t0RYjAUNH5MEjt1lCRzM",
    authDomain: "agriconnect-5fc39.firebaseapp.com",
    projectId: "agriconnect-5fc39",
    storageBucket: "agriconnect-5fc39.firebasestorage.app",
    messagingSenderId: "491716802186",
    appId: "1:491716802186:web:087ee5f6c30ec75ce75f73"
  });
}

// 2. Firebase App Initialization
let firestoreInstance = null;

function applyFirestoreSettings(db) {
  if (!db || window.__AGRI_FIRESTORE_SETTINGS_APPLIED__) return;
  try {
    db.settings({
      experimentalForceLongPolling: true,
      useFetchStreams: false
    });
    window.__AGRI_FIRESTORE_SETTINGS_APPLIED__ = true;
  } catch (err) {
    console.warn("Firestore settings notice:", err);
  }
}

if (typeof firebase !== "undefined" && typeof firebase.apps !== "undefined") {
  if (!firebase.apps.length) {
    firebase.initializeApp(window.__AGRI_FIREBASE_CONFIG__);
  }

  // 3. Firestore Transport + Offline Persistence
  try {
    if (typeof firebase.firestore === "function") {
      firestoreInstance = firebase.firestore();
      applyFirestoreSettings(firestoreInstance);

      firestoreInstance.enablePersistence({ synchronizeTabs: true }).catch((err) => {
        if (err && err.code === "failed-precondition") {
          console.warn("Firestore persistence notice: Multiple tabs open.");
        } else if (err && err.code === "unimplemented") {
          console.warn("Firestore persistence notice: Browser not supported.");
        }
      });
    }
  } catch (err) {
    console.warn("Firestore init notice:", err);
  }
} else {
  console.error("❌ Firebase SDK లోడ్ కాలేదు. దయచేసి HTML లో Firebase స్క్రిప్ట్‌లు సరిగ్గా ఉన్నాయో లేదో తనిఖీ చేయండి.");
}

// 4. Global window.db Tamper-Proof & Freeze Lock
if (!Object.getOwnPropertyDescriptor(window, "db")) {
  try {
    Object.defineProperty(window, "db", {
      get: function () {
        if (firestoreInstance) return firestoreInstance;
        if (
          typeof firebase !== "undefined" &&
          firebase.apps &&
          firebase.apps.length > 0 &&
          typeof firebase.firestore === "function"
        ) {
          firestoreInstance = firebase.firestore();
          applyFirestoreSettings(firestoreInstance);
          return firestoreInstance;
        }
        return null;
      },
      set: function () {
        console.warn("⚠️ భద్రత దృష్ట్యా window.db ని మార్చడం నిషేధించబడింది!");
      },
      configurable: false
    });
  } catch (e) {
    console.error("Freeze lock init error:", e);
  }
}

console.log("🔒 Firebase initialized with Offline Cache & Tamper-Proof Protection!");
