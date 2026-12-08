import {
  FIREBASE_CONFIGURED, db, storage, collection, doc, getDoc, getDocs, getDownloadURL, ref
} from "./firebase-client.js";

function make(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
}

function sortByOrder(records) {
  return records.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
}

const serviceIcons = ["⌂", "✳", "⚒", "⌕", "＋", "↗"];

async function imageSource(path) {
  if (!path) return "";
  if (path.startsWith("assets/images/")) return path;
  return getDownloadURL(ref(storage, path));
}

function addBullets(container, bullets) {
  if (!Array.isArray(bullets) || !bullets.length) return;
  const list = make("ul");
  bullets.forEach((bullet) => list.append(make("li", "", bullet)));
  container.append(list);
}

async function renderServices() {
  const grid = document.querySelector("#service-list");
  if (!grid) return;
  const snapshot = await getDocs(collection(db, "services"));
  const records = sortByOrder(snapshot.docs.map((item) => ({ id: item.id, ...item.data() })));
  // Keep the service grid mounted; it also contains the static fallback cards.
  grid.replaceChildren();
  if (!records.length) {
    grid.append(make("p", "content-empty", "Service details are being updated. Please check back soon."));
    return;
  }

  for (const [index, record] of records.entries()) {
    const featured = index % 3 === 1;
    const cardClasses = `service-card service-card--cms${featured ? " service-card--featured" : ""}`;
    const card = make("article", cardClasses);
    if (record.imagePath) {
      try {
        const image = make("img");
        image.src = await imageSource(record.imagePath);
        image.alt = record.imageAlt || "";
        image.loading = "lazy";
        const media = make("div", "service-card__media");
        media.append(image);
        card.append(media);
      } catch { /* Keep the text visible if an uploaded image is unavailable. */ }
    }
    card.append(make("span", "service-card__number", String(index + 1).padStart(2, "0")));
    card.append(make("span", "service-card__icon", serviceIcons[index % serviceIcons.length]));
    card.append(make("h3", "", record.title));
    card.append(make("p", "", record.description));
    addBullets(card, record.bullets);
    grid.append(card);
  }
}

async function renderAbout() {
  const section = document.querySelector("#about-content-section");
  const list = document.querySelector("#about-content-list");
  if (!section || !list) return;
  const snapshot = await getDocs(collection(db, "about"));
  const records = sortByOrder(snapshot.docs.map((item) => ({ id: item.id, ...item.data() })));
  document.querySelector("[data-about-fallback]")?.remove();
  section.hidden = false;
  list.replaceChildren();
  if (!records.length) {
    list.append(make("p", "content-empty", "About information is being updated. Please check back soon."));
    return;
  }

  for (const record of records) {
    const entry = make("article", "about-entry");
    const copy = make("div", "about-entry__copy");
    copy.append(make("h2", "", record.title));
    (record.description || "").split(/\n\s*\n/).filter(Boolean).forEach((paragraph) => {
      copy.append(make("p", "", paragraph));
    });
    addBullets(copy, record.bullets);
    entry.append(copy);
    if (record.imagePath) {
      try {
        const image = make("img");
        image.src = await imageSource(record.imagePath);
        image.alt = record.imageAlt || "";
        image.loading = "lazy";
        const media = make("div", "about-entry__media");
        media.append(image);
        entry.append(media);
      } catch { /* Keep the About copy visible if an image cannot be loaded. */ }
    }
    list.append(entry);
  }
}

async function renderReviews() {
  const list = document.querySelector("#public-reviews");
  if (!list) return;
  const snapshot = await getDocs(collection(db, "reviews"));
  const records = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }))
    .sort((a, b) => (b.updatedAt?.seconds ?? 0) - (a.updatedAt?.seconds ?? 0));
  list.replaceChildren();
  if (!records.length) return;

  for (const record of records) {
    const card = make("article", "review-card");
    const stars = make("span", "review-stars", "★".repeat(record.rating || 0));
    stars.setAttribute("aria-label", `${record.rating || 0} out of 5 stars`);
    card.append(stars, make("blockquote", "", `“${record.quote}”`));
    const byline = [record.reviewer, record.project].filter(Boolean).join(" · ");
    card.append(make("p", "", byline));
    list.append(card);
  }
  const section = document.querySelector("#site-reviews");
  if (section) section.hidden = false;
}

async function start() {
  if (!FIREBASE_CONFIGURED) return;
  try {
    const contentState = await getDoc(doc(db, "settings", "publicContent"));
    if (contentState.exists() && contentState.data().initialized === true) {
      await Promise.all([renderAbout(), renderServices()]);
    }
    await renderReviews();
  } catch (error) {
    // Keep the original static page content visible if Firebase is not configured yet.
    console.warn("Site content could not be loaded from Firebase.", error);
  }
}

start();
