
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

export * from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
export * from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

// UNIMESH Firebase Configuration
const firebaseConfig = {
  apiKey: "AIzaSyCaIsEdajM-nAp2-DUsQ1N3AoXaoUBi89s",
  authDomain: "unimesh-50d17.firebaseapp.com",
  projectId: "unimesh-50d17",
  storageBucket: "unimesh-50d17.firebasestorage.app",
  messagingSenderId: "235261155998",
  appId: "1:235261155998:web:3c852852bc62be0eac9f98f",
  measurementId: "G-2668QLSHTN"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Authentication and Firestore
export const auth = getAuth(app);
export const db = getFirestore(app);
