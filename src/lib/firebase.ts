// This file is kept for backwards compatibility with existing files that may import it.
// New code should use the exports from '@/firebase' instead.
import { initializeApp } from "firebase/app";
import { getDatabase } from "firebase/database";
import { firebaseConfig } from "@/firebase/config";


// Initialize Firebase
const app = initializeApp(firebaseConfig);
const database = getDatabase(app);

export { database };
