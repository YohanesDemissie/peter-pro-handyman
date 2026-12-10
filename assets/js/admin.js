import {
  FIREBASE_CONFIGURED, auth, db, storage, onAuthStateChanged,
  signInWithEmailAndPassword, sendEmailVerification, reload, signOut, collection, doc, getDoc, getDocs, setDoc,
  addDoc, updateDoc, deleteDoc, serverTimestamp, writeBatch,
  ref, uploadBytes, getDownloadURL, deleteObject
} from "./firebase-client.js";

const OWNER_EMAIL = "peterprohandyman@gmail.com";
const COLLECTIONS = ["services", "reviews"];
const signinPanel = document.querySelector("#signin-panel");
const dashboardPanel = document.querySelector("#dashboard-panel");
const signinStatus = document.querySelector("#signin-status");
const verificationControls = document.querySelector("#verification-controls");
const signinFormElement = document.querySelector("#email-signin-form");
const dashboardStatus = document.querySelector("#dashboard-status");
let authNotice = "";

const starterServices = [
  { id: "remodel-carpentry", title: "Remodeling & carpentry", description: "Interior and exterior finish work, repairs, and custom details.", bullets: ["Trim, molding, baseboards, shelving, and built-ins", "Doors, windows, weatherstripping, and hardware", "Decks, railings, and fences: repair, construction, sanding, staining", "Drywall patching, taping, texturing, and wall restoration"] },
  { id: "electrical-panels", title: "Electrical & panels", description: "Residential electrical troubleshooting, upgrades, and installations.", bullets: ["Service panel upgrades and replacements", "New circuits, dedicated appliance lines, and wiring for remodels or additions", "Lighting, fixtures, ceiling and exhaust fans", "GFCI/AFCI outlets, switches, dimmers, and electrical diagnostics", "Level 2 EV chargers, smart panels, thermostats, doorbells, and controls"] },
  { id: "home-repairs", title: "Home repairs & upkeep", description: "Practical maintenance and multi-item to-do lists handled efficiently.", bullets: ["Plumbing leaks, faucets, sinks, and disposals", "Caulking, thresholds, and weatherproofing", "Drywall patches, outlet swaps, and TV mounting", "Ceiling fans, fixtures, heavy appliances, and household hardware", "Maintenance planning and preventative property checks"] },
  { id: "mechanical-diagnostics", title: "Diagnostics & mechanical", description: "Mobile vehicle diagnostics and mechanical repairs, along with complex equipment fixes and assembly.", bullets: ["Mobile car diagnostics and mechanical repairs", "Root-cause troubleshooting for home and equipment issues", "Complex mechanical fixes and equipment assembly", "No automotive AC service"] },
  { id: "custom-installations", title: "Custom installations", description: "Careful planning and execution for installations that call for a little more problem-solving.", bullets: ["Heavy-duty TV and shelving mounts", "Custom home installations and finish carpentry", "Appliance installation and minor mechanical adjustments", "Fixture tightening and household hardware service"] },
  { id: "project-coordination", title: "Project planning & coordination", description: "Support for renovation scopes, maintenance plans, and projects that need trusted trade partners.", bullets: ["Professional evaluation of repair needs", "Maintenance planning and preventative checks", "Coordination with trusted pros for heavy or structural work", "Follow-through to bring the project to completion"] }
];

const starterAbout = {
  id: "peter-profile",
  title: "Care isn't an extra. It's the whole point.",
  description: "With over a decade of hands-on repair experience, I help homeowners and renters across San Diego take on repairs, maintenance, and residential remodeling.\n\nAs an Eagle Scout and self-employed contractor, I have a strong foundation in trade work, mechanical repair, and construction. I bring practical know-how, structural framing insight shared with family in the trade, and meticulous attention to detail to each project—from custom installations and finish carpentry to urgent home repairs. I treat every property with the same care and respect as my own, with clear communication, transparent pricing, and work made to last.",
  bullets: [],
  imagePath: "assets/images/peter-plumbing.jpg",
  imageAlt: "Peter working on plumbing under a kitchen sink"
};

function setStatus(element, message, isError = false) {
  element.textContent = message;
  element.classList.toggle("is-error", isError);
}

function configureMessage() {
  return "Firebase is not connected yet. Add the Web app settings to assets/js/firebase-config.js, then enable Email/Password sign-in in Firebase Console.";
}

function setSignedOut(message = "Sign in with the email account authorized for this site.") {
  dashboardPanel.hidden = true;
  signinPanel.hidden = false;
  signinFormElement.hidden = false;
  verificationControls.hidden = true;
  setStatus(signinStatus, message);
}

function pageSort(records) {
  return records.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
}

function reviewSort(records) {
  return records.sort((a, b) => (b.updatedAt?.seconds ?? 0) - (a.updatedAt?.seconds ?? 0));
}

async function migrateStarterAboutImage() {
  const aboutRef = doc(db, "about", starterAbout.id);
  const snapshot = await getDoc(aboutRef);
  if (!snapshot.exists()) return;

  const data = snapshot.data();
  if (data.imagePath === starterAbout.imagePath && data.imageAlt === starterAbout.imageAlt) return;

  await updateDoc(aboutRef, {
    imagePath: starterAbout.imagePath,
    imageAlt: starterAbout.imageAlt,
    updatedAt: serverTimestamp()
  });
}

async function seedInitialContent() {
  const seedRef = doc(db, "settings", "seed-v1");
  if ((await getDoc(seedRef)).exists()) return;

  const [aboutSnapshot, servicesSnapshot] = await Promise.all([
    getDocs(collection(db, "about")),
    getDocs(collection(db, "services"))
  ]);
  const batch = writeBatch(db);
  const now = serverTimestamp();

  if (aboutSnapshot.empty) {
    const { id, ...data } = starterAbout;
    batch.set(doc(db, "about", id), { ...data, sortOrder: 0, createdAt: now, updatedAt: now });
  }
  if (servicesSnapshot.empty) {
    starterServices.forEach((service, index) => {
      const { id, ...data } = service;
      batch.set(doc(db, "services", id), {
        ...data, imagePath: "", imageAlt: "", sortOrder: index,
        createdAt: now, updatedAt: now
      });
    });
  }
  batch.set(seedRef, { completedAt: now });
  batch.set(doc(db, "settings", "publicContent"), { initialized: true, updatedAt: now });
  await batch.commit();
}

function textElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  element.textContent = text || "";
  return element;
}

async function getImageSource(imagePath) {
  if (!imagePath) return "";
  if (imagePath.startsWith("assets/images/")) return imagePath;
  return getDownloadURL(ref(storage, imagePath));
}

function emptyMessage(type) {
  return type === "reviews" ? "No website reviews have been added yet." : `No ${type} content yet.`;
}

async function renderRecord(type, id, data) {
  const card = document.createElement("article");
  card.className = "content-item";
  const copy = document.createElement("div");
  copy.className = "content-item__copy";

  if (type === "reviews") {
    copy.append(textElement("h4", "", data.reviewer));
    copy.append(textElement("p", "content-item__meta", `${"★".repeat(data.rating || 0)}${data.project ? ` · ${data.project}` : ""}`));
    copy.append(textElement("p", "", data.quote));
  } else {
    copy.append(textElement("h4", "", data.title));
    copy.append(textElement("p", "", data.description));
    if (data.bullets?.length) {
      const bullets = document.createElement("ul");
      data.bullets.forEach((bullet) => bullets.append(textElement("li", "", bullet)));
      copy.append(bullets);
    }
  }

  if (data.imagePath) {
    try {
      const image = document.createElement("img");
      image.className = "content-item__image";
      image.src = await getImageSource(data.imagePath);
      image.alt = data.imageAlt || "";
      copy.prepend(image);
    } catch {
      copy.append(textElement("p", "admin-status is-error", "The saved image could not be loaded."));
    }
  }

  const actions = document.createElement("div");
  actions.className = "content-item__actions";
  const editButton = textElement("button", "button button--small button--nav", "Edit");
  editButton.type = "button";
  editButton.addEventListener("click", () => beginEdit(type, id, data));
  const deleteButton = textElement("button", "button button--small button--danger", "Delete");
  deleteButton.type = "button";
  deleteButton.addEventListener("click", () => removeRecord(type, id, data));
  actions.append(editButton, deleteButton);
  card.append(copy, actions);
  return card;
}

async function loadRecords(type) {
  const list = document.querySelector(`[data-list="${type}"]`);
  list.replaceChildren(textElement("p", "empty-state", "Loading content…"));
  const snapshot = await getDocs(collection(db, type));
  const records = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
  (type === "reviews" ? reviewSort(records) : pageSort(records));
  list.replaceChildren();
  if (!records.length) {
    list.append(textElement("p", "empty-state", emptyMessage(type)));
    return;
  }
  for (const record of records) {
    list.append(await renderRecord(type, record.id, record));
  }
}

async function refreshAll() {
  await Promise.all(COLLECTIONS.map(loadRecords));
}

function resetForm(type) {
  const form = document.querySelector(`[data-form="${type}"]`);
  form.reset();
  delete form.dataset.editId;
  delete form.dataset.imagePath;
  const file = form.elements.namedItem("image");
  if (file) file.value = "";
  const title = form.querySelector(".editor-form__title");
  const submit = form.querySelector('button[type="submit"]');
  const cancel = document.querySelector(`[data-cancel="${type}"]`);
  title.textContent = type === "reviews" ? "Add a customer review" : `Add ${type === "about" ? "an About section" : "a service"}`;
  submit.textContent = type === "reviews" ? "Save review" : type === "about" ? "Save About content" : "Save service";
  cancel.hidden = true;
  const preview = document.querySelector(`[data-preview="${type}"]`);
  if (preview) { preview.replaceChildren(); preview.hidden = true; }
  setStatus(document.querySelector(`[data-form-status="${type}"]`), "");
}

function fillForm(form, type, data) {
  if (type === "reviews") {
    form.elements.namedItem("reviewer").value = data.reviewer || "";
    form.elements.namedItem("project").value = data.project || "";
    form.elements.namedItem("rating").value = String(data.rating || 5);
    form.elements.namedItem("quote").value = data.quote || "";
  } else {
    form.elements.namedItem("title").value = data.title || "";
    form.elements.namedItem("description").value = data.description || "";
    form.elements.namedItem("bullets").value = (data.bullets || []).join("\n");
    form.elements.namedItem("imageAlt").value = data.imageAlt || "";
    form.dataset.imagePath = data.imagePath || "";
    showPreview(type, data.imagePath, data.imageAlt || "");
  }
}

function showPreview(type, imagePath, alt = "") {
  const preview = document.querySelector(`[data-preview="${type}"]`);
  if (!preview) return;
  preview.replaceChildren();
  if (!imagePath) { preview.hidden = true; return; }
  preview.hidden = false;
  const label = textElement("span", "", "Current photo");
  preview.append(label);
  getImageSource(imagePath).then((src) => {
    const image = document.createElement("img");
    image.src = src;
    image.alt = alt;
    preview.append(image);
  }).catch(() => preview.append(textElement("span", "is-error", "Could not load this photo.")));
}

function beginEdit(type, id, data) {
  const form = document.querySelector(`[data-form="${type}"]`);
  form.dataset.editId = id;
  fillForm(form, type, data);
  form.querySelector(".editor-form__title").textContent = type === "reviews" ? "Edit customer review" : `Edit ${type === "about" ? "About section" : "service"}`;
  form.querySelector('button[type="submit"]').textContent = "Save changes";
  document.querySelector(`[data-cancel="${type}"]`).hidden = false;
  form.scrollIntoView({ behavior: "smooth", block: "start" });
}

async function uploadImage(type, id, file) {
  if (!file) return "";
  const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
  if (!allowedTypes.includes(file.type)) throw new Error("Choose a JPG, PNG, or WebP image.");
  if (file.size >= 5 * 1024 * 1024) throw new Error("Images must be smaller than 5 MB.");
  const extension = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const path = `content/${type}/${id}/${crypto.randomUUID()}.${extension}`;
  await uploadBytes(ref(storage, path), file, { contentType: file.type });
  return path;
}

async function safeDeleteImage(path) {
  if (!path || path.startsWith("assets/images/")) return;
  try { await deleteObject(ref(storage, path)); } catch (error) {
    if (error.code !== "storage/object-not-found") console.warn("Could not remove the old image", error);
  }
}

function pagePayload(form) {
  return {
    title: form.elements.namedItem("title").value.trim(),
    description: form.elements.namedItem("description").value.trim(),
    bullets: form.elements.namedItem("bullets").value.split("\n").map((item) => item.trim()).filter(Boolean),
    imageAlt: form.elements.namedItem("imageAlt").value.trim()
  };
}

async function saveRecord(type, form) {
  const status = document.querySelector(`[data-form-status="${type}"]`);
  const submit = form.querySelector('button[type="submit"]');
  submit.disabled = true;
  setStatus(status, "Saving…");
  let uploadedPath = "";
  let saved = false;
  try {
    const id = form.dataset.editId || crypto.randomUUID();
    const oldImagePath = form.dataset.imagePath || "";
    let data;
    if (type === "reviews") {
      data = {
        reviewer: form.elements.namedItem("reviewer").value.trim(),
        project: form.elements.namedItem("project").value.trim(),
        rating: Number(form.elements.namedItem("rating").value),
        quote: form.elements.namedItem("quote").value.trim()
      };
    } else {
      const file = form.elements.namedItem("image").files[0];
      data = pagePayload(form);
      uploadedPath = await uploadImage(type, id, file);
      data.imagePath = uploadedPath || oldImagePath;
    }

    const existing = Boolean(form.dataset.editId);
    const refDoc = doc(db, type, id);
    if (existing) {
      await updateDoc(refDoc, { ...data, updatedAt: serverTimestamp() });
    } else {
      const creationFields = type === "reviews" ? {} : { sortOrder: Date.now() };
      await setDoc(refDoc, {
        ...data,
        ...creationFields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    }
    saved = true;
    if (uploadedPath && oldImagePath) await safeDeleteImage(oldImagePath);
    resetForm(type);
    setStatus(status, type === "reviews" ? "Review saved. It is now on the Reviews page." : "Content saved. It is now on the public page.");
    await loadRecords(type);
  } catch (error) {
    if (uploadedPath && !saved) await safeDeleteImage(uploadedPath);
    console.error(error);
    setStatus(status, friendlyError(error), true);
  } finally {
    submit.disabled = false;
  }
}

function friendlyError(error) {
  if (error.code === "permission-denied") return "Firebase denied this change. Sign out and back in to refresh your verified owner session; if it continues, check the deployed Firestore rules.";
  if (["storage/bucket-not-found", "storage/no-default-bucket", "storage/project-not-found"].includes(error.code)) {
    return "Firebase Storage is not initialized for this project. Create the default bucket in Firebase Console, then deploy the Storage rules.";
  }
  if (error.code === "storage/quota-exceeded") return "Firebase Storage is unavailable on the current plan or has exceeded its quota. Check the project’s billing plan and Storage usage.";
  if (error.code === "storage/unauthorized") return "Firebase Storage denied this upload. Sign out and back in to refresh Peter’s verified session; if it continues, check the deployed Storage rules and selected account.";
  if (error.code === "storage/unknown") {
    const serverResponse = error.customData?.serverResponse;
    if (serverResponse) console.error("Firebase Storage server response:", serverResponse);
    return "Firebase Storage returned an unknown error. Confirm the default bucket is initialized and the Storage rules are deployed; the server response is in the browser console.";
  }
  if (["auth/invalid-credential", "auth/wrong-password", "auth/user-not-found"].includes(error.code)) return "That email and password combination was not accepted.";
  if (error.code === "auth/too-many-requests") return "Too many sign-in attempts. Wait a while, then try again.";
  if (error.code === "auth/unauthorized-domain") return "Add this website domain to Firebase Authentication's authorized domains.";
  return error.message || "Something went wrong. Please try again.";
}

async function removeRecord(type, id, data) {
  if (!window.confirm("Delete this item from the public website? This cannot be undone.")) return;
  setStatus(dashboardStatus, "Deleting…");
  try {
    await deleteDoc(doc(db, type, id));
    if (data.imagePath) await safeDeleteImage(data.imagePath);
    await loadRecords(type);
    setStatus(dashboardStatus, "Item deleted from the public page.");
  } catch (error) {
    setStatus(dashboardStatus, friendlyError(error), true);
  }
}

function setupTabs() {
  const links = [...document.querySelectorAll("[data-tab]")];
  const activate = (link) => {
    links.forEach((item) => {
      if (item === link) item.setAttribute("aria-current", "page");
      else item.removeAttribute("aria-current");
    });
    document.querySelectorAll("[data-panel]").forEach((panel) => {
      panel.hidden = panel.dataset.panel !== link.dataset.tab;
    });
  };
  links.forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      activate(link);
      history.replaceState(null, "", link.hash);
    });
  });
  const initialLink = links.find((link) => link.hash === window.location.hash) || links[0];
  if (initialLink) activate(initialLink);
}

function setupForms() {
  COLLECTIONS.forEach((type) => {
    const form = document.querySelector(`[data-form="${type}"]`);
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      saveRecord(type, form);
    });
    document.querySelector(`[data-cancel="${type}"]`).addEventListener("click", () => resetForm(type));
    const file = form.elements.namedItem("image");
    if (file) file.addEventListener("change", () => {
      const selected = file.files[0];
      if (!selected) return;
      const preview = document.querySelector(`[data-preview="${type}"]`);
      preview.replaceChildren();
      preview.hidden = false;
      const image = document.createElement("img");
      image.alt = "Selected photo preview";
      image.src = URL.createObjectURL(selected);
      preview.append(textElement("span", "", "New photo preview"), image);
    });
  });
}

setupTabs();
setupForms();

if (!FIREBASE_CONFIGURED) {
  setStatus(signinStatus, configureMessage(), true);
} else {
  const signinForm = signinFormElement;
  const signinButton = document.querySelector("#email-signin");
  signinButton.disabled = false;
  signinForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    signinButton.disabled = true;
    const email = signinForm.elements.namedItem("email").value.trim();
    const passwordField = signinForm.elements.namedItem("password");
    const password = passwordField.value;
    setStatus(signinStatus, "Signing in…");
    try { await signInWithEmailAndPassword(auth, email, password); }
    catch (error) { setStatus(signinStatus, friendlyError(error), true); }
    finally { passwordField.value = ""; signinButton.disabled = false; }
  });
  document.querySelector("#signout").addEventListener("click", () => signOut(auth));
  document.querySelector("#verification-signout").addEventListener("click", () => signOut(auth));
  document.querySelector("#resend-verification").addEventListener("click", async (event) => {
    const button = event.currentTarget;
    const user = auth.currentUser;
    if (!user) { setSignedOut(); return; }
    button.disabled = true;
    setStatus(signinStatus, "Sending a verification email…");
    try {
      await sendEmailVerification(user);
      setStatus(signinStatus, `Verification email sent to ${user.email}. Check your inbox and spam folder.`);
    } catch (error) {
      setStatus(signinStatus, friendlyError(error), true);
    } finally {
      button.disabled = false;
    }
  });
  document.querySelector("#check-verification").addEventListener("click", async () => {
    const user = auth.currentUser;
    if (!user) { setSignedOut(); return; }
    setStatus(signinStatus, "Checking your email verification…");
    try {
      await reload(user);
      if (!auth.currentUser?.emailVerified) {
        setStatus(signinStatus, "Firebase still shows this email as unverified. Open the verification link first, then try again.", true);
        return;
      }
      await auth.currentUser.getIdToken(true);
      window.location.reload();
    } catch (error) {
      setStatus(signinStatus, friendlyError(error), true);
    }
  });
  onAuthStateChanged(auth, async (user) => {
    if (!user) {
      setSignedOut(authNotice || "Sign in with the email account authorized for this site.");
      authNotice = "";
      return;
    }
    if (user.email?.toLowerCase() !== OWNER_EMAIL) {
      authNotice = `This editor is restricted to ${OWNER_EMAIL}. Sign in with that email account.`;
      await signOut(auth);
      return;
    }
    if (!user.emailVerified) {
      dashboardPanel.hidden = true;
      signinPanel.hidden = false;
      signinFormElement.hidden = true;
      verificationControls.hidden = false;
      setStatus(signinStatus, "This account is signed in, but its email is not verified yet.", true);
      return;
    }
    try {
      // Refresh claims so Firestore and Storage rules see the latest email_verified state.
      await user.getIdToken(true);
    } catch (error) {
      setStatus(signinStatus, friendlyError(error), true);
      return;
    }
    signinFormElement.hidden = false;
    verificationControls.hidden = true;
    signinPanel.hidden = true;
    dashboardPanel.hidden = false;
    document.querySelector("#admin-email").textContent = user.email;
    setStatus(dashboardStatus, "Loading your content…");
    try {
      await seedInitialContent();
      await migrateStarterAboutImage();
      await refreshAll();
      setStatus(dashboardStatus, "Your content is up to date.");
    } catch (error) {
      console.error(error);
      setStatus(dashboardStatus, friendlyError(error), true);
    }
  });
}
