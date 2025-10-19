// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyBxjbiJvd0u-a60268qDLa7fwyzd53iwUA",
  authDomain: "utwash-1c43f.firebaseapp.com",
  projectId: "utwash-1c43f",
  storageBucket: "utwash-1c43f.firebasestorage.app",
  messagingSenderId: "333408331985",
  appId: "1:333408331985:web:56a6f0c0bf8bf0c91fbdf0"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Cloud Firestore and get a reference to the service
export const db = getFirestore(app);

// Initialize Firebase Authentication and get a reference to the service
export const auth = getAuth(app);

export default app;