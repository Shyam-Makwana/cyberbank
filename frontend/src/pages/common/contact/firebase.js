import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyAgO_Jmo_8ZRKQwi0KOiom2EXmK1dvFGR4",
  authDomain: "cyberbank-22cd8.firebaseapp.com",
  databaseURL: "https://cyberbank-22cd8-default-rtdb.firebaseio.com",
  projectId: "cyberbank-22cd8",
  storageBucket: "cyberbank-22cd8.appspot.com",
  messagingSenderId: "480457598737",
  appId: "1:480457598737:web:71c8c1b41dd5ba7c5a8eb0",
};


// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firestore
const db = getFirestore(app);

export { db };
