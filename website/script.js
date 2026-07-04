// ----------------------
// Page navigation
// ----------------------
const pages = document.querySelectorAll('.page');
const initialPage = 'home';

function showPage(pageId) {
  pages.forEach(page => {
    if (page.id === pageId) {
      page.classList.add('active');
    } else {
      page.classList.remove('active');
    }
  });
  window.scrollTo(0, 0);

  if (pageId === 'tracking') {
    setTimeout(() => {
      map.invalidateSize(); // Fix Leaflet resize issue
    }, 200);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  showPage(initialPage);
});

// ----------------------
// Map initialization
// ----------------------
const map = L.map('map').setView([9.9312, 76.2673], 8);

L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 19,
}).addTo(map);

// ----------------------
// Global storage
// ----------------------
window.markers = [];
window.paths = [];

// ----------------------
// Clear map function
// ----------------------
function clearMap() {
  window.markers.forEach(m => map.removeLayer(m));
  window.paths.forEach(p => map.removeLayer(p));
  window.markers = [];
  window.paths = [];
  console.log("🧹 Map cleared (2-minute reset)");
}

// ----------------------
// Fetch & plot detections
// ----------------------
async function loadEvents() {
  try {
    const res = await fetch('/api/events');
    const events = await res.json();

    // Clear current markers & paths before redraw
    window.markers.forEach(m => map.removeLayer(m));
    window.paths.forEach(p => map.removeLayer(p));
    window.markers = [];
    window.paths = [];

    // ---- Group detections by elephant name ----
    const grouped = {};
    events.forEach(ev => {
      if (!grouped[ev.elephant_id]) {
        grouped[ev.elephant_id] = [];
      }
      grouped[ev.elephant_id].push(ev);
    });

    // ---- Add markers and red paths ----
    Object.keys(grouped).forEach(elephant => {
      const detections = grouped[elephant];

      // Sort by timestamp for correct path order
      detections.sort(
        (a, b) => new Date(a.timestamp) - new Date(b.timestamp)
      );

      // Add markers
      detections.forEach(ev => {
        const marker = L.marker([ev.lat, ev.lon]).addTo(map);
        marker.bindPopup(`
          <b>${ev.elephant_id}</b><br>
          Device: ${ev.device_id}<br>
          Time: ${ev.timestamp}
        `);
        window.markers.push(marker);
      });

      // 🔴 Draw red line ONLY if same elephant detected more than once
      if (detections.length >= 2) {
        const coords = detections.map(ev => [ev.lat, ev.lon]);
        const polyline = L.polyline(coords, {
          color: 'red',
          weight: 3,
          opacity: 0.8
        }).addTo(map);
        window.paths.push(polyline);
      }
    });

  } catch (err) {
    console.error("Error loading events:", err);
  }
}

// ----------------------
// Timers
// ----------------------
loadEvents();                 // Initial load
setInterval(loadEvents, 5000); // Refresh every 5 seconds
setInterval(clearMap, 120000); // Clear map every 5 minutes
