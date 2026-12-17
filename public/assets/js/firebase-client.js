import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, sendEmailVerification, reload, signOut } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { app } from "./firebase-core.js";

export * from "./firebase-core.js";
export const auth = app ? getAuth(app) : null;
export { onAuthStateChanged, signInWithEmailAndPassword, sendEmailVerification, reload, signOut };
