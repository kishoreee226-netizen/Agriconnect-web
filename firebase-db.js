// firebase-db.js - Universal Central Agri Database Service (Single Engine for All Modules)

window.AgriDB = {
  // 1. UNIVERSAL SAVE / ADD / UPDATE
  async saveRecord(collectionName, data, customDocId = null) {
    if (!window.db) throw new Error("Firebase DB సిద్ధంగా లేదు!");
    if (!collectionName || !data) return null;

    const payload = {
      ...data,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    };

    if (customDocId) {
      await window.db.collection(collectionName).doc(customDocId).set(payload, { merge: true });
      return customDocId;
    } else {
      payload.createdAt = firebase.firestore.FieldValue.serverTimestamp();
      const docRef = await window.db.collection(collectionName).add(payload);
      return docRef.id;
    }
  },

  // 2. UNIVERSAL DELETE
  async deleteRecord(collectionName, docId, fallbackQuery = null) {
    if (!window.db) throw new Error("Firebase DB సిద్ధంగా లేదు!");
    if (!collectionName) return false;

    if (docId && typeof docId === 'string' && docId.trim().length > 0 && !docId.startsWith("idx_")) {
      try {
        await window.db.collection(collectionName).doc(docId).delete();
        return true;
      } catch (e) {
        console.warn(`Direct delete failed for ${collectionName}/${docId}:`, e);
      }
    }

    if (fallbackQuery && fallbackQuery.phone && fallbackQuery.field && fallbackQuery.value) {
      try {
        const snap = await window.db.collection(collectionName)
          .where('phone', '==', fallbackQuery.phone)
          .where(fallbackQuery.field, '==', fallbackQuery.value)
          .get();

        const batch = window.db.batch();
        snap.forEach(doc => batch.delete(doc.ref));
        await batch.commit();
        return true;
      } catch (err) {
        console.warn(`Query batch delete error in ${collectionName}:`, err);
      }
    }
    return false;
  },

  // 3. UNIVERSAL LIVE SYNC (Realtime Listener)
  listenCollection(collectionName, options = {}, callback) {
    if (!window.db || !collectionName || typeof callback !== 'function') return null;

    let query = window.db.collection(collectionName);

    if (options.where && Array.isArray(options.where)) {
      query = query.where(options.where[0], options.where[1], options.where[2]);
    }

    if (options.orderBy) {
      query = query.orderBy(options.orderBy, options.orderDirection || 'desc');
    }

    return query.onSnapshot(snapshot => {
      const records = [];
      snapshot.forEach(doc => {
        records.push({ firestoreDocId: doc.id, id: doc.id, ...doc.data() });
      });
      callback(records);
    }, error => {
      console.error(`Live sync error on [${collectionName}]:`, error);
    });
  },

  // 4. UNIVERSAL ONE-TIME GET
  async getRecords(collectionName, options = {}) {
    if (!window.db || !collectionName) return [];

    let query = window.db.collection(collectionName);
    if (options.where && Array.isArray(options.where)) {
      query = query.where(options.where[0], options.where[1], options.where[2]);
    }
    if (options.orderBy) {
      query = query.orderBy(options.orderBy, options.orderDirection || 'desc');
    }

    const snap = await query.get();
    const records = [];
    snap.forEach(doc => records.push({ firestoreDocId: doc.id, id: doc.id, ...doc.data() }));
    return records;
  }
};

Object.freeze(window.AgriDB);
console.log("⚡ Central AgriDB Universal CRUD Engine Initialized!");

// 5. REMOTE ADMIN VERSION UPDATE & CACHE BUSTER LISTENER
(function () {
  let _updateListenerStarted = false;

  function startRemoteUpdateListener() {
    if (_updateListenerStarted) return;
    const db = (window.db && typeof window.db.collection === "function")
      ? window.db
      : (typeof firebase !== "undefined" && firebase.firestore ? firebase.firestore() : null);

    if (!db) {
      setTimeout(startRemoteUpdateListener, 1000);
      return;
    }

    _updateListenerStarted = true;

    db.collection("app_controls").doc("global").onSnapshot(async (doc) => {
      if (!doc.exists) return;
      const cfg = doc.data() || {};
      const remoteVer = String(cfg.appVersion || "").trim();
      if (!remoteVer) return;

      const localVer = localStorage.getItem("agri_applied_app_version");

      if (!localVer) {
        localStorage.setItem("agri_applied_app_version", remoteVer);
        return;
      }

      if (localVer !== remoteVer) {
        localStorage.setItem("agri_applied_app_version", remoteVer);

        try {
          if ("caches" in window) {
            const keys = await caches.keys();
            await Promise.all(keys.map((k) => caches.delete(k)));
          }
          if ("serviceWorker" in navigator) {
            const regs = await navigator.serviceWorker.getRegistrations();
            for (const reg of regs) {
              await reg.update();
            }
          }
        } catch (e) {
          console.warn("Cache cleanup warning:", e);
        }

        alert(`🚀 AgriConnect కొత్త అప్‌డేట్ (${remoteVer}) అందుబాటులోకి వచ్చింది! యాప్ ఇప్పుడే రీఫ్రెష్ అవుతుంది.`);
        window.location.reload();
      }
    }, (err) => console.warn("Remote update listener error:", err));
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startRemoteUpdateListener);
  } else {
    startRemoteUpdateListener();
  }
})();
