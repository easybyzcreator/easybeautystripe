// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";
import { getAnalytics } from "firebase/analytics";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyA3jMR0IZM8Mg_7cfWboLkYEY94ToglIsE",
  authDomain: "easy-beauty---stripe.firebaseapp.com",
  projectId: "easy-beauty---stripe",
  storageBucket: "easy-beauty---stripe.firebasestorage.app",
  messagingSenderId: "1016307936249",
  appId: "1:1016307936249:web:fa1d12ce39afdf2d3e2b28",
  measurementId: "G-Q6RRNX1D8Q"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
export const analytics = getAnalytics(app);
