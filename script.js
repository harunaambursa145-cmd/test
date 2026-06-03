// =============================================
//  Firebase Setup (An dawo da su sama don su yi aiki)
// =============================================
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { getFirestore, collection, addDoc, getDocs, query, orderBy, limit } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCtm4pqTcTFMeU9Fnq-EOG5ohGli0T4UYc",
  authDomain: "weatherapp-757de.firebaseapp.com",
  projectId: "weatherapp-757de",
  storageBucket: "weatherapp-757de.firebasestorage.app",
  messagingSenderId: "372725766375",
  appId: "1:372725766375:web:784cd43730ca812831ea42",
  measurementId: "G-W0STV7YXCB"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// =============================================
//  WeatherWave — script.js (Full Version)
// =============================================

const API_KEY = "08457619f7981ab754aa0bd77dcf75cf";
const API_URL      = "https://api.openweathermap.org/data/2.5/weather";
const FORECAST_URL = "https://api.openweathermap.org/data/2.5/forecast";

const quickCities = ["New York", "London", "Tokyo", "Dubai", "Moscow", "Mumbai", "Paris", "Sydney"];

function mapCondition(id) {
  if (id >= 200 && id < 300) return "thunderstorm";
  if (id >= 300 && id < 600) return "rainy";
  if (id >= 600 && id < 700) return "snowy";
  if (id >= 700 && id < 800) return "foggy";
  if (id === 800)             return "sunny";
  return "cloudy";
}

const conditionMeta = {
  sunny:        { theme: "theme-sunny",   pillIcon: "☀️", forecastIcon: "☀️" },
  clear:        { theme: "theme-clear",   pillIcon: "🌤️", forecastIcon: "🌤️" },
  rainy:        { theme: "theme-rainy",   pillIcon: "🌧️", forecastIcon: "🌧️" },
  cloudy:       { theme: "theme-cloudy",  pillIcon: "☁️", forecastIcon: "☁️" },
  snowy:        { theme: "theme-snowy",   pillIcon: "❄️", forecastIcon: "❄️" },
  thunderstorm: { theme: "theme-thunder", pillIcon: "⛈️", forecastIcon: "⛈️" },
  foggy:        { theme: "theme-foggy",   pillIcon: "🌫️", forecastIcon: "🌫️" },
};

let currentUnit = "C";
let currentData = null;
let clockInterval = null;

const loadingScreen   = document.getElementById("loadingScreen");
const mainContent     = document.getElementById("mainContent");
const searchInput     = document.getElementById("searchInput");
const searchBtn       = document.getElementById("searchBtn");
const searchError     = document.getElementById("searchError");
const cityName        = document.getElementById("cityName");
const countryBadge    = document.getElementById("countryBadge");
const weatherDesc     = document.getElementById("weatherDesc");
const datetimeEl      = document.getElementById("datetime");
const tempValue       = document.getElementById("tempValue");
const feelsLikeEl     = document.getElementById("feelsLike");
const humidityEl      = document.getElementById("humidity");
const windSpeedEl     = document.getElementById("windSpeed");
const visibilityEl    = document.getElementById("visibility");
const weatherIconDisp = document.getElementById("weatherIconDisplay");
const cityPills       = document.getElementById("cityPills");
const btnC            = document.getElementById("btnC");
const btnF            = document.getElementById("btnF");
const historyList     = document.getElementById("historyList");
const favList         = document.getElementById("favList");
const forecastGrid    = document.getElementById("forecastGrid");

// =============================================
//  PARTICLES
// =============================================
function createParticles() {
  let container = document.getElementById("particles-container");
  if (!container) {
    container = document.createElement("div");
    container.id = "particles-container";
    document.body.prepend(container);
  }
  container.innerHTML = "";
  for (let i = 0; i < 18; i++) {
    const p = document.createElement("div");
    p.className = "particle";
    const size = Math.random() * 12 + 4;
    p.style.cssText = `
      width: ${size}px;
      height: ${size}px;
      left: ${Math.random() * 100}%;
      animation-duration: ${Math.random() * 12 + 8}s;
      animation-delay: ${Math.random() * 8}s;
      opacity: ${Math.random() * 0.4 + 0.1};
    `;
    container.appendChild(p);
  }
}

// =============================================
//  CLOCK
// =============================================
function startClock() {
  if (clockInterval) clearInterval(clockInterval);
  updateClock();
  clockInterval = setInterval(updateClock, 1000);
}
function updateClock() {
  const now  = new Date();
  const date = now.toLocaleDateString(undefined, { weekday:"long", year:"numeric", month:"short", day:"numeric" });
  const time = now.toLocaleTimeString(undefined, { hour:"2-digit", minute:"2-digit" });
  datetimeEl.textContent = `${date} · ${time}`;
}

// =============================================
//  TEMPERATURE
// =============================================
function toF(c) { return Math.round(c * 9/5 + 32); }
function displayTemp(c) { return currentUnit === "C" ? Math.round(c) : toF(c); }
function unitLabel()    { return currentUnit === "C" ? "°C" : "°F"; }

window.setUnit = function(unit) {
  if (unit === currentUnit || !currentData) return;
  currentUnit = unit;
  btnC.classList.toggle("active", unit === "C");
  btnF.classList.toggle("active", unit === "F");
  renderTemperatures();
};

function renderTemperatures() {
  if (!currentData) return;
  tempValue.textContent   = displayTemp(currentData.temperature);
  feelsLikeEl.textContent = `${displayTemp(currentData.feelsLike)}${unitLabel()}`;
}

// =============================================
//  WEATHER ICONS
// =============================================
function buildIcon(condition) {
  const c = condition.toLowerCase();
  if (c === "sunny" || c === "clear") return `<div class="icon-sun"></div>`;
  if (c === "cloudy") return `<div class="icon-cloud-wrap"><div class="icon-cloud"></div></div>`;
  if (c === "rainy")  return `<div class="icon-rain-wrap"><div class="icon-rain-cloud"></div><div class="rain-drops"><div class="rain-drop"></div><div class="rain-drop"></div><div class="rain-drop"></div><div class="rain-drop"></div><div class="rain-drop"></div></div></div>`;
  if (c === "snowy")  return `<div class="icon-snow-wrap"><div class="icon-snow-cloud"></div><div class="snowflakes"><div class="snowflake">❄</div><div class="snowflake">❄</div><div class="snowflake">❄</div><div class="snowflake">❄</div></div></div>`;
  if (c === "thunderstorm") return `<div class="icon-thunder-wrap"><div class="icon-thunder-cloud"></div><div class="lightning">⚡</div></div>`;
  if (c === "foggy")  return `<div class="icon-fog-wrap"><div class="fog-line"></div><div class="fog-line"></div><div class="fog-line"></div></div>`;
  return `<i class="fa-solid fa-cloud" style="font-size:3rem"></i>`;
}

// =============================================
//  FORECAST
// =============================================
async function fetchForecast(city) {
  try {
    const res  = await fetch(`${FORECAST_URL}?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric`);
    const json = await res.json();
    if (json.cod !== "200") return;

    const days = {};
    json.list.forEach(item => {
      const date = new Date(item.dt * 1000);
      const day  = date.toLocaleDateString("en", { weekday: "short" });
      if (!days[day] && date.getHours() >= 11 && date.getHours() <= 14) {
        days[day] = item;
      }
    });

    if (Object.keys(days).length < 3) {
      json.list.forEach(item => {
        const date = new Date(item.dt * 1000);
        const day  = date.toLocaleDateString("en", { weekday: "short" });
        if (!days[day]) days[day] = item;
      });
    }

    const entries = Object.entries(days).slice(0, 5);
    forecastGrid.innerHTML = "";

    entries.forEach(([day, item]) => {
      const condition = mapCondition(item.weather[0].id);
      const icon = conditionMeta[condition]?.forecastIcon || "🌍";
      const high = Math.round(item.main.temp_max);
      const low  = Math.round(item.main.temp_min);
      const desc = item.weather[0].description.replace(/\b\w/g, l => l.toUpperCase());

      const card = document.createElement("div");
      card.className = "forecast-card";
      card.innerHTML = `
        <span class="forecast-day">${day}</span>
        <span class="forecast-icon">${icon}</span>
        <span class="forecast-temp-high">${high}°</span>
        <span class="forecast-temp-low">${low}°</span>
        <span class="forecast-desc">${desc}</span>
      `;
      forecastGrid.appendChild(card);
    });

  } catch(e) { console.error("Forecast error:", e); }
}

// =============================================
//  BACKEND — SEARCH HISTORY (Firebase Firestore)
// =============================================
async function saveSearchHistory(city, condition, temp) {
  try {
    // An gyara zuwa "search history" tare da tazara kamar yadda yake a Firebase dinka
    await addDoc(collection(db, "search history"), {
      city: city,
      condition: condition,
      temp: temp,
      timestamp: new Date().toISOString()
    });
    loadHistory();
  } catch (e) {
    console.error("Kuskure wajen ajiye history: ", e);
  }
}

async function loadHistory() {
  historyList.innerHTML = "";
  try {
    // An gyara zuwa "search history" a nan ma
    const q = query(collection(db, "search history"), orderBy("timestamp", "desc"), limit(5));
    const querySnapshot = await getDocs(q);
    
    if (querySnapshot.empty) {
      historyList.innerHTML = `<p class="empty-msg">No history yet...</p>`;
      return;
    }
    
    querySnapshot.forEach((doc) => {
      const h = doc.data();
      if (h.city) {
        const item = document.createElement("div");
        item.className = "history-item";
        item.innerHTML = `
          <span>${conditionMeta[h.condition]?.pillIcon || "🌍"} ${h.city}</span>
          <span class="hist-temp">${h.temp ? Math.round(h.temp) + "°C" : "--"}</span>`;
        item.onclick = () => fetchWeather(h.city);
        historyList.appendChild(item);
      }
    });
  } catch (e) {
    console.error("Kuskure wajen dauko history: ", e);
  }
}

// =============================================
//  BACKEND — FAVOURITES (localStorage)
// =============================================
function saveFavourite(city, condition) {
  let favs = JSON.parse(localStorage.getItem("weatherFavs") || "[]");
  if (favs.some(f => f.city.toLowerCase() === city.toLowerCase())) {
    alert(`${city} is already in favourites!`);
    return;
  }
  favs.push({ city, condition, savedAt: new Date().toISOString() });
  localStorage.setItem("weatherFavs", JSON.stringify(favs));
  loadFavourites();
}

function loadFavourites() {
  const favs = JSON.parse(localStorage.getItem("weatherFavs") || "[]");
  favList.innerHTML = "";
  if (favs.length === 0) {
    favList.innerHTML = `<p class="empty-msg">No favourites yet...</p>`;
    return;
  }
  favs.forEach((f, index) => {
    const item = document.createElement("div");
    item.className = "fav-item";
    item.innerHTML = `
      <span onclick="fetchWeather('${f.city}')">${conditionMeta[f.condition]?.pillIcon || "🌍"} ${f.city}</span>
      <button class="fav-remove" onclick="removeFavourite(${index})">✕</button>`;
    favList.appendChild(item);
  });
}

window.removeFavourite = function(index) {
  let favs = JSON.parse(localStorage.getItem("weatherFavs") || "[]");
  favs.splice(index, 1);
  localStorage.setItem("weatherFavs", JSON.stringify(favs));
  loadFavourites();
};

// =============================================
//  DISPLAY WEATHER
// =============================================
function displayWeather(data) {
  currentData = data;
  const allThemes = Object.values(conditionMeta).map(m => m.theme);
  document.body.classList.remove(...allThemes);
  const meta = conditionMeta[data.condition] || { theme: "theme-cloudy" };
  document.body.classList.add(meta.theme);

  cityName.textContent     = data.city;
  countryBadge.textContent = data.country;
  weatherDesc.textContent  = data.description;
  humidityEl.textContent   = `${data.humidity}%`;
  windSpeedEl.textContent  = `${data.windSpeed} km/h`;
  visibilityEl.textContent = `${(data.visibility / 1000).toFixed(1)} km`;
  weatherIconDisp.innerHTML = buildIcon(data.condition);
  renderTemperatures();
  createParticles();

  document.querySelectorAll(".city-pill").forEach(p => {
    p.classList.toggle("active", p.dataset.key === data.city.toLowerCase());
  });

  document.getElementById("favBtn").onclick = () => saveFavourite(data.city, data.condition);
}

// =============================================
//  FETCH WEATHER
// =============================================
async function fetchWeather(city) {
  searchError.classList.remove("visible");
  mainContent.style.display = "none";
  loadingScreen.classList.add("active");

  try {
    const res  = await fetch(`${API_URL}?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric`);
    const json = await res.json();

    loadingScreen.classList.remove("active");
    mainContent.style.display = "flex";

    if (json.cod !== 200) { searchError.classList.add("visible"); return; }

    const condition = mapCondition(json.weather[0].id);
    const data = {
      city:        json.name,
      country:     json.sys.country,
      temperature: json.main.temp,
      feelsLike:   json.main.feels_like,
      humidity:    json.main.humidity,
      windSpeed:   Math.round(json.wind.speed * 3.6),
      visibility:  json.visibility,
      description: json.weather[0].description.replace(/\b\w/g, l => l.toUpperCase()),
      condition,
    };

    displayWeather(data);
    saveSearchHistory(data.city, condition, data.temperature);
    fetchForecast(data.city);
    searchInput.value = "";
    mainContent.style.animation = "none";
    requestAnimationFrame(() => { mainContent.style.animation = "fadeUp 0.5s ease both"; });

  } catch(err) {
    loadingScreen.classList.remove("active");
    mainContent.style.display = "flex";
    searchError.classList.add("visible");
  }
}

window.fetchWeather = fetchWeather;

// Search
function triggerSearch() {
  const q = searchInput.value.trim();
  if (!q) return;
  fetchWeather(q);
}
searchBtn.addEventListener("click", triggerSearch);
searchInput.addEventListener("keydown", e => { if (e.key === "Enter") triggerSearch(); });
searchInput.addEventListener("input", () => searchError.classList.remove("visible"));

// Pills
function buildPills() {
  cityPills.innerHTML = "";
  quickCities.forEach(city => {
    const pill = document.createElement("button");
    pill.className   = "city-pill";
    pill.dataset.key = city.toLowerCase();
    pill.innerHTML   = `<span class="pill-icon">🌍</span>${city}`;
    pill.addEventListener("click", () => fetchWeather(city));
    cityPills.appendChild(pill);
  });
}

// Init
function init() {
  buildPills();
  startClock();
  loadHistory();
  loadFavourites();
  createParticles();
  fetchWeather("Kuala Lumpur");
}

init();