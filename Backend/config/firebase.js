
const path = require("path");

const {
  initializeApp,
  getApps,
  cert,
} = require("firebase-admin/app");

const {
  getAuth,
} = require("firebase-admin/auth");

const {
  getFirestore,
} = require("firebase-admin/firestore");

// Lokasi Service Account Firebase
const serviceAccountPath =
  process.env.FIREBASE_SERVICE_ACCOUNT_PATH ||
  path.join(
    __dirname,
    "../secrets/firebase-service-account.json"
  );

// Membaca kredensial Firebase
const serviceAccount = require(serviceAccountPath);

// Inisialisasi Firebase Admin
const app =
  getApps().length === 0
    ? initializeApp({
        credential: cert(serviceAccount),
      })
    : getApps()[0];

// Firebase Authentication
const firebaseAuth = getAuth(app);

// Firebase Firestore
const firestore = getFirestore(app);

module.exports = {
  app,
  firebaseAuth,
  firestore,
};
