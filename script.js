// Elements
const cityInput = document.getElementById('city-input');
const searchBtn = document.getElementById('search-btn');
const geoBtn = document.getElementById('geo-btn');
const errorMsg = document.getElementById('error-message');
const loadingState = document.getElementById('loading-state');
const appContent = document.getElementById('app-content');

const locNameEl = document.getElementById('location-name');
const currTempEl = document.getElementById('current-temp');
const currIconEl = document.getElementById('current-icon');
const currCondEl = document.getElementById('current-condition');
const currFeelsEl = document.getElementById('current-feels-like');

const hourlyContainer = document.getElementById('hourly-container');
const dailyContainer = document.getElementById('daily-container');

const sunriseVal = document.getElementById('sunrise-val');
const sunsetVal = document.getElementById('sunset-val');
const precipVal = document.getElementById('precip-val');
const windVal = document.getElementById('wind-val');
const windDirVal = document.getElementById('wind-dir-val');
const humidityVal = document.getElementById('humidity-val');
const uvVal = document.getElementById('uv-val');
const uvSub = document.getElementById('uv-sub');
const visVal = document.getElementById('vis-val');

// WMO Weather interpretation
function getWeatherInfo(code) {
  const map = {
    0: { desc: 'Clear sky', icon: '☀️' },
    1: { desc: 'Mainly clear', icon: '🌤️' },
    2: { desc: 'Partly cloudy', icon: '⛅' },
    3: { desc: 'Overcast', icon: '☁️' },
    45: { desc: 'Fog', icon: '🌫️' },
    48: { desc: 'Depositing rime fog', icon: '🌫️' },
    51: { desc: 'Light drizzle', icon: '🌧️' },
    53: { desc: 'Moderate drizzle', icon: '🌧️' },
    55: { desc: 'Dense drizzle', icon: '🌧️' },
    56: { desc: 'Light freezing drizzle', icon: '🌧️' },
    57: { desc: 'Dense freezing drizzle', icon: '🌧️' },
    61: { desc: 'Slight rain', icon: '🌧️' },
    63: { desc: 'Moderate rain', icon: '🌧️' },
    65: { desc: 'Heavy rain', icon: '🌧️' },
    66: { desc: 'Light freezing rain', icon: '🌧️' },
    67: { desc: 'Heavy freezing rain', icon: '🌧️' },
    71: { desc: 'Slight snow fall', icon: '❄️' },
    73: { desc: 'Moderate snow fall', icon: '❄️' },
    75: { desc: 'Heavy snow fall', icon: '❄️' },
    77: { desc: 'Snow grains', icon: '❄️' },
    80: { desc: 'Slight rain showers', icon: '🌦️' },
    81: { desc: 'Moderate rain showers', icon: '🌦️' },
    82: { desc: 'Violent rain showers', icon: '🌦️' },
    85: { desc: 'Slight snow showers', icon: '🌨️' },
    86: { desc: 'Heavy snow showers', icon: '🌨️' },
    95: { desc: 'Thunderstorm', icon: '⛈️' },
    96: { desc: 'Thunderstorm with slight hail', icon: '⛈️' },
    99: { desc: 'Thunderstorm with heavy hail', icon: '⛈️' },
  };
  return map[code] || { desc: 'Unknown', icon: '❓' };
}

function getUVCategory(uvIndex) {
  if (uvIndex < 3) return 'Low';
  if (uvIndex < 6) return 'Moderate';
  if (uvIndex < 8) return 'High';
  if (uvIndex < 11) return 'Very High';
  return 'Extreme';
}

function showError(msg) {
  errorMsg.textContent = msg;
  errorMsg.style.display = 'block';
}

function clearError() {
  errorMsg.style.display = 'none';
  errorMsg.textContent = '';
}

function setLoading(isLoading) {
  if (isLoading) {
    appContent.style.display = 'none';
    loadingState.style.display = 'flex';
  } else {
    loadingState.style.display = 'none';
  }
}

async function fetchWeather(lat, lon, name) {
  clearError();
  setLoading(true);

  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,wind_direction_10m,uv_index,visibility&hourly=temperature_2m,weather_code,precipitation_probability&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max,uv_index_max&wind_speed_unit=kmh&timezone=auto`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Weather API failed.');
    
    const data = await res.json();
    renderWeather(data, name);
  } catch (err) {
    showError('Failed to load weather data. Please try again.');
    setLoading(false);
  }
}

async function searchCity(city) {
  if (!city) return;
  clearError();
  setLoading(true);

  try {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Geocoding API failed.');
    
    const data = await res.json();
    if (!data.results || data.results.length === 0) {
      showError(`City "${city}" not found.`);
      setLoading(false);
      return;
    }

    const location = data.results[0];
    fetchWeather(location.latitude, location.longitude, `${location.name}, ${location.country}`);
  } catch (err) {
    showError('Failed to search city.');
    setLoading(false);
  }
}

function useGeolocation() {
  clearError();
  if (!navigator.geolocation) {
    showError('Geolocation is not supported by your browser.');
    return;
  }
  setLoading(true);
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      fetchWeather(pos.coords.latitude, pos.coords.longitude, "Your Location");
    },
    (err) => {
      showError('Geolocation access denied or failed.');
      setLoading(false);
    }
  );
}

function updateBackground(currentTime, sunrise, sunset) {
  const current = new Date(currentTime).getTime();
  const rise = new Date(sunrise).getTime();
  const set = new Date(sunset).getTime();

  if (current >= rise && current < set) {
    document.body.classList.remove('night-mode');
    document.body.classList.add('day-mode');
  } else {
    document.body.classList.remove('day-mode');
    document.body.classList.add('night-mode');
  }
}

function renderWeather(data, locationName) {
  const current = data.current;
  const daily = data.daily;
  const hourly = data.hourly;

  // Current Time for Background
  const currentTimeObj = new Date(data.current.time + (data.utc_offset_seconds * 1000));
  updateBackground(data.current.time, daily.sunrise[0], daily.sunset[0]);

  // Populating Current Conditions
  locNameEl.textContent = locationName;
  currTempEl.textContent = `${Math.round(current.temperature_2m)}°`;
  
  const wInfo = getWeatherInfo(current.weather_code);
  currIconEl.textContent = wInfo.icon;
  currCondEl.textContent = wInfo.desc;
  currFeelsEl.textContent = `Feels like: ${Math.round(current.apparent_temperature)}°`;

  // Formatter for hours
  const formatTime = (timeStr) => {
    return new Date(timeStr).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  };

  // Details Grid
  sunriseVal.textContent = formatTime(daily.sunrise[0]);
  sunsetVal.textContent = `Sunset at ${formatTime(daily.sunset[0])}`;
  precipVal.textContent = `${daily.precipitation_probability_max[0]}%`;
  windVal.textContent = `${Math.round(current.wind_speed_10m)} km/h`;
  windDirVal.textContent = `Direction: ${current.wind_direction_10m}°`;
  humidityVal.textContent = `${Math.round(current.relative_humidity_2m)}%`;
  uvVal.textContent = current.uv_index.toFixed(1);
  uvSub.textContent = getUVCategory(current.uv_index);
  visVal.textContent = `${(current.visibility / 1000).toFixed(1)} km`;

  // Hourly Forecast (Next 24 hours)
  hourlyContainer.innerHTML = '';
  const currentIdx = hourly.time.findIndex(t => t >= current.time);
  const hoursToDisplay = 24;
  
  for(let i = currentIdx; i < currentIdx + hoursToDisplay && i < hourly.time.length; i++) {
    const timeObj = new Date(hourly.time[i]);
    const hr = document.createElement('div');
    hr.className = 'hour-item';
    hr.innerHTML = `
      <div style="font-size:14px">${i === currentIdx ? 'Now' : timeObj.getHours() + ':00'}</div>
      <div style="font-size:24px">${getWeatherInfo(hourly.weather_code[i]).icon}</div>
      <div style="font-weight:600">${Math.round(hourly.temperature_2m[i])}°</div>
      <div style="font-size:12px; color:#4facfe">${hourly.precipitation_probability[i]}%</div>
    `;
    hourlyContainer.appendChild(hr);
  }

  // 7-Day Forecast
  dailyContainer.innerHTML = '';
  
  // find absolute min and max for the 7 days to scale temp bars
  const minTempAll = Math.min(...daily.temperature_2m_min);
  const maxTempAll = Math.max(...daily.temperature_2m_max);
  const tempRangeSpan = maxTempAll - minTempAll;

  for (let i = 0; i < 7; i++) {
    const dateObj = new Date(daily.time[i]);
    const isToday = i === 0;
    const dayNameText = isToday ? 'Today' : dateObj.toLocaleDateString([], { weekday: 'short' });
    const icon = getWeatherInfo(daily.weather_code[i]).icon;
    
    const minTemp = Math.round(daily.temperature_2m_min[i]);
    const maxTemp = Math.round(daily.temperature_2m_max[i]);

    // Calculate bar geometry
    const leftPercent = ((minTemp - minTempAll) / tempRangeSpan) * 100;
    const widthPercent = ((maxTemp - minTemp) / tempRangeSpan) * 100;

    const drow = document.createElement('div');
    drow.className = 'daily-item';
    drow.innerHTML = `
      <div class="day-name">${dayNameText}</div>
      <div class="day-icon">${icon}</div>
      <div class="temp-range">
        <span class="min-max">${minTemp}°</span>
        <div class="temp-bar">
          <div class="temp-bar-fill" style="left: ${leftPercent}%; width: ${widthPercent}%"></div>
        </div>
        <span class="min-max" style="text-align:left">${maxTemp}°</span>
      </div>
    `;
    dailyContainer.appendChild(drow);
  }

  setLoading(false);
  appContent.style.display = 'flex';
}

// Event Listeners
searchBtn.addEventListener('click', () => searchCity(cityInput.value.trim()));
cityInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') searchCity(cityInput.value.trim());
});
geoBtn.addEventListener('click', useGeolocation);

// Initial Load - default to London
searchCity('London');
