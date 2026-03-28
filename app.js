// State
let watchId = null;
let currentLink = "";
let isTracking = false;
let contacts = JSON.parse(localStorage.getItem("ssn_contacts") || "[]");

// Init
renderContacts();

function toggleTracking() {
    if (!isTracking) startTracking();
    else stopTracking();
}

function startTracking() {
    if (!navigator.geolocation) {
        showToast("⚠️ Geolocation not supported on this device");
        return;
    }
    watchId = navigator.geolocation.watchPosition(onPosition, onError, {
        enableHighAccuracy: true,
        maximumAge: 5000,
        timeout: 15000
    });
    isTracking = true;
    document.getElementById("sosBtn").textContent = "⛔  STOP TRACKING";
    document.getElementById("sosBtn").className = "btn-sos btn-sos-stop";
    document.getElementById("logoRing").classList.add("active");
    document.getElementById("statusCard").classList.add("tracking");
    showToast("🚨 SOS tracking started");
}

function stopTracking() {
    navigator.geolocation.clearWatch(watchId);
    watchId = null;
    isTracking = false;
    currentLink = "";

    document.getElementById("sosBtn").innerHTML = `
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
      </svg>
      START SOS TRACKING`;
    document.getElementById("sosBtn").className = "btn-sos btn-sos-start";
    document.getElementById("logoRing").classList.remove("active");
    document.getElementById("statusCard").classList.remove("tracking");
    document.getElementById("locationData").classList.remove("visible");
    document.getElementById("idleMsg").style.display = "flex";
    setShareButtons(false);
    showToast("⛔ Tracking stopped");
}

function onPosition(pos) {
    const { latitude: lat, longitude: lon, accuracy } = pos.coords;
    const link = `https://maps.google.com/?q=${lat},${lon}`;
    currentLink = link;

    document.getElementById("latVal").textContent = lat.toFixed(6);
    document.getElementById("lonVal").textContent = lon.toFixed(6);
    document.getElementById("mapLink").href = link;

    // Accuracy badge
    const accBadge = document.getElementById("accBadge");
    accBadge.textContent = `± ${Math.round(accuracy)} m`;
    accBadge.className = "badge " + (accuracy < 50 ? "badge-green" : accuracy < 150 ? "badge-amber" : "badge-red");

    // Time badge
    const now = new Date();
    document.getElementById("timeBadge").textContent = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });

    document.getElementById("locationData").classList.add("visible");
    document.getElementById("idleMsg").style.display = "none";

    setShareButtons(true);
}

function onError(err) {
    showToast("⚠️ " + err.message);
}

function setShareButtons(enabled) {
    document.getElementById("smsBtn").disabled = !enabled;
    document.getElementById("waBtn").disabled = !enabled;
}

function getEmergencyMessage() {
    return `🚨 EMERGENCY! I need help! My live location: ${currentLink}`;
}

function getPrimaryNumber() {
    if (contacts.length === 0) return null;
    return contacts[0].number;
}

function sendSMS() {
    if (!currentLink) { showToast("📍 Location not ready yet"); return; }
    const num = getPrimaryNumber();
    if (!num) { showToast("Add an emergency contact first"); return; }
    const url = `sms:${num}?body=${encodeURIComponent(getEmergencyMessage())}`;
    window.open(url);
    showToast("📩 Opening SMS...");
}

function sendWhatsApp() {
    if (!currentLink) { showToast("📍 Location not ready yet"); return; }
    const num = getPrimaryNumber();
    if (!num) { showToast("Add an emergency contact first"); return; }
    // WhatsApp needs country code, strip leading 0 if present
    const cleaned = num.replace(/\D/g, "").replace(/^0+/, "");
    const url = `https://wa.me/${cleaned}?text=${encodeURIComponent(getEmergencyMessage())}`;
    window.open(url);
    showToast("📲 Opening WhatsApp...");
}

// Contacts
function addContact() {
    const name = document.getElementById("cName").value.trim();
    const number = document.getElementById("cNum").value.trim().replace(/\s/g, "");
    if (!name || !number) { showToast("Enter both name and number"); return; }
    if (!/^\+?\d{7,15}$/.test(number)) { showToast("Invalid phone number"); return; }
    contacts.push({ name, number });
    saveContacts();
    renderContacts();
    document.getElementById("cName").value = "";
    document.getElementById("cNum").value = "";
    showToast(`✅ ${name} added`);
}

function removeContact(i) {
    contacts.splice(i, 1);
    saveContacts();
    renderContacts();
    showToast("Contact removed");
}

function saveContacts() {
    localStorage.setItem("ssn_contacts", JSON.stringify(contacts));
}

function renderContacts() {
    const list = document.getElementById("contactsList");
    list.innerHTML = "";
    if (contacts.length === 0) {
        list.innerHTML = `<div style="color:var(--muted);font-size:0.82rem;padding:0.5rem 0;">No contacts added yet.</div>`;
        return;
    }
    contacts.forEach((c, i) => {
        const initials = c.name.split(" ").map(w => w[0]).join("").toUpperCase().slice(0, 2);
        const el = document.createElement("div");
        el.className = "contact-item";
        el.innerHTML = `
        <div class="contact-avatar">${initials}</div>
        <div class="contact-info">
          <div class="contact-name">${c.name}${i === 0 ? ' <span style="font-size:0.65rem;color:var(--muted);font-weight:400;">(primary)</span>' : ''}</div>
          <div class="contact-num">${c.number}</div>
        </div>
        <button class="contact-del" onclick="removeContact(${i})" title="Remove">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/>
          </svg>
        </button>`;
        list.appendChild(el);
    });
}

// Toast
let toastTimer;
function showToast(msg) {
    const t = document.getElementById("toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 2800);
}