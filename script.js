const THEME_STORAGE = "weatherTheme";
const DEFAULT_CITY = "London";

const elements = {
  searchForm: document.querySelector("#search-form"),
  cityInput: document.querySelector("#city-input"),
  searchButton: document.querySelector(".search-button"),
  statusMessage: document.querySelector("#status-message"),
  currentCard: document.querySelector("#current-card"),
  metricsGrid: document.querySelector("#metrics-grid"),
  forecastCard: document.querySelector("#forecast-card"),
  themeToggle: document.querySelector("#theme-toggle"),
};

function showStatus(message, isError = false) {
  elements.statusMessage.textContent = message;
  elements.statusMessage.dataset.error = String(isError);
}

function formatDay(dateString, options) {
  const [year, month, day] = dateString.split("-").map(Number);
  return new Intl.DateTimeFormat(undefined, options).format(
    new Date(Date.UTC(year, month - 1, day, 12)),
  );
}

function weatherEmoji(conditionText, isDay = true) {
  const condition = conditionText.toLowerCase();

  if (/thunder|lightning/.test(condition)) return "⛈️";
  if (/snow|sleet|blizzard|ice/.test(condition)) return "❄️";
  if (/rain|drizzle|shower/.test(condition)) return "🌧️";
  if (/fog|mist/.test(condition)) return "🌫️";
  if (/overcast/.test(condition)) return "☁️";
  if (/cloud/.test(condition)) return isDay ? "🌤️" : "☁️";
  return isDay ? "☀️" : "🌙";
}

function renderCurrentWeather(data) {
  const { location, current, forecast } = data;
  const localDate = location.localtime.split(" ")[0];

  document.querySelector("#current-symbol").textContent = weatherEmoji(
    current.condition.text,
    current.is_day === 1,
  );
  document.querySelector("#current-date").textContent = formatDay(localDate, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
  document.querySelector("#condition-text").textContent = current.condition.text;
  document.querySelector("#location-name").textContent =
    `${location.name}, ${location.region ? `${location.region}, ` : ""}${location.country}`;
  document.querySelector("#temperature").textContent = Math.round(current.temp_c);
  document.querySelector("#feels-like").textContent = Math.round(current.feelslike_c);
  document.querySelector("#humidity").textContent = current.humidity;
  document.querySelector("#wind").textContent = Math.round(current.wind_kph);
  document.querySelector("#uv").textContent = current.uv;
  document.querySelector("#visibility").textContent = current.vis_km;
  document.querySelector("#forecast-location").textContent = location.localtime.split(" ")[1];

  renderForecast(forecast.forecastday);
  elements.currentCard.hidden = false;
  elements.metricsGrid.hidden = false;
  elements.forecastCard.hidden = false;
}

function renderForecast(days) {
  const forecastList = document.querySelector("#forecast-list");
  forecastList.replaceChildren();

  days.forEach((day, index) => {
    const item = document.createElement("article");
    item.className = "forecast-day";
    item.setAttribute("aria-label", `${formatDay(day.date, { weekday: "long" })}: ${day.day.condition.text}`);

    const dayName = document.createElement("span");
    dayName.className = "forecast-day-name";
    dayName.textContent = index === 0 ? "Today" : formatDay(day.date, { weekday: "short" });

    const icon = document.createElement("span");
    icon.className = "forecast-symbol";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = weatherEmoji(day.day.condition.text);

    const temperatures = document.createElement("span");
    temperatures.className = "forecast-temps";
    temperatures.append(
      document.createTextNode(`${Math.round(day.day.maxtemp_c)}°`),
    );
    const low = document.createElement("span");
    low.textContent = `${Math.round(day.day.mintemp_c)}°`;
    temperatures.append(low);

    item.append(dayName, icon, temperatures);
    forecastList.append(item);
  });
}

async function searchWeather(city) {
  elements.searchButton.disabled = true;
  showStatus(`Checking the weather in ${city}...`);

  try {
    const response = await fetch(`/api/weather?city=${encodeURIComponent(city)}`);
    const contentType = response.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) {
      throw new Error(
        "The local API server did not return JSON. Run `node server.js` and open http://127.0.0.1:3000.",
      );
    }

    const data = await response.json();

    if (!response.ok) {
      const message = typeof data.error === "string" ? data.error : data.error?.message;
      throw new Error(message || "Weather data could not be loaded.");
    }

    renderCurrentWeather(data);
    showStatus(`Weather updated for ${data.location.name}.`);
  } catch (error) {
    showStatus(error instanceof Error ? error.message : "Something went wrong while loading weather.", true);
  } finally {
    elements.searchButton.disabled = false;
  }
}

elements.searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const city = elements.cityInput.value.trim();
  if (city) searchWeather(city);
});

elements.themeToggle.addEventListener("click", () => {
  const isDark = document.body.classList.toggle("dark");
  localStorage.setItem(THEME_STORAGE, isDark ? "dark" : "light");
  elements.themeToggle.setAttribute("aria-label", `Switch to ${isDark ? "light" : "dark"} mode`);
});

if (localStorage.getItem(THEME_STORAGE) === "dark") {
  document.body.classList.add("dark");
  elements.themeToggle.setAttribute("aria-label", "Switch to light mode");
}

elements.cityInput.value = DEFAULT_CITY;
searchWeather(DEFAULT_CITY);
