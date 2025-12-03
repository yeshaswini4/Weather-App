const apiKey = "faca43e5436c7ad11ecec053ee9765a8";

// DOM Elements
const cityInput = document.getElementById("city");
const getWeatherBtn = document.getElementById("getWeather");
const errorElement = document.getElementById("error");
const loadingElement = document.getElementById("loading");
const weatherBox = document.getElementById("weatherBox");
const navTabs = document.getElementById("navTabs");
const recentSearches = document.getElementById("recentSearches");
const searchScreen = document.getElementById("searchScreen");
const weatherDashboard = document.getElementById("weatherDashboard");
const newSearchBtn = document.getElementById("newSearchBtn");

// Global variables
let currentLat, currentLon;
let recentCities = JSON.parse(localStorage.getItem('recentCities')) || [];

// Event Listeners
getWeatherBtn.addEventListener("click", handleWeatherRequest);
newSearchBtn.addEventListener("click", showSearchScreen);
cityInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter") {
        handleWeatherRequest();
    }
});

// Tab navigation
document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
        const tab = e.currentTarget.dataset.tab;
        switchTab(tab);
    });
});

// Map controls
document.querySelectorAll('.map-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
        document.querySelectorAll('.map-btn').forEach(b => b.classList.remove('active'));
        e.currentTarget.classList.add('active');
        updateWeatherMap(e.currentTarget.dataset.layer);
    });
});

// Focus on input when page loads
window.addEventListener("load", () => {
    cityInput.focus();
    displayRecentSearches();
});

function handleWeatherRequest() {
    const city = cityInput.value.trim();
    
    if (city === "") {
        showError("Please enter a city name");
        return;
    }
    
    getWeather(city);
}

async function getWeather(city) {
    try {
        showLoading();
        clearError();
        
        const url = `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${apiKey}&units=metric`;
        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error(response.status === 404 ? "City not found" : "Weather data unavailable");
        }
        
        const data = await response.json();
        displayWeather(data);
        
    } catch (error) {
        showError(error.message || "Network error occurred");
    } finally {
        hideLoading();
    }
}

function displayWeather(data) {
    // Store coordinates for additional API calls
    currentLat = data.coord.lat;
    currentLon = data.coord.lon;
    
    // Update dashboard location info
    document.getElementById("dashboardCity").textContent = `${data.name}, ${data.sys.country}`;
    const now = new Date();
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    document.getElementById("dashboardDate").textContent = now.toLocaleDateString('en-US', options);
    
    // Main weather info
    document.getElementById("temperature").textContent = `${Math.round(data.main.temp)}°C`;
    document.getElementById("description").textContent = data.weather[0].description;
    document.getElementById("cityName").textContent = `${data.name}, ${data.sys.country}`;
    
    // Weather icon
    const icon = data.weather[0].icon;
    document.getElementById("weatherIcon").src = `https://openweathermap.org/img/wn/${icon}@4x.png`;
    
    // Date and time
    const dateOptions = { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    };
    document.getElementById("dateTime").textContent = now.toLocaleDateString('en-US', dateOptions);
    
    // Weather details
    document.getElementById("feelsLike").textContent = `${Math.round(data.main.feels_like)}°C`;
    document.getElementById("humidity").textContent = `${data.main.humidity}%`;
    document.getElementById("windSpeed").textContent = `${data.wind.speed} m/s`;
    document.getElementById("pressure").textContent = `${data.main.pressure} hPa`;
    document.getElementById("uvIndex").textContent = "--";
    document.getElementById("visibility").textContent = data.visibility ? `${(data.visibility/1000).toFixed(1)} km` : "--";
    
    // Show weather card and navigation
    weatherBox.style.display = "block";
    navTabs.style.display = "flex";
    recentSearches.style.display = "block";
    
    // Add to recent searches
    addToRecentSearches(data.name);
    
    // Load additional data
    getHourlyForecast();
    getDailyForecast();
    getAirQuality();
    updateWeatherMap('temp');
    
    // Show dashboard
    showDashboard();
    
    // Clear input
    cityInput.value = "";
}

function showDashboard() {
    searchScreen.style.display = "none";
    weatherDashboard.classList.remove("hidden");
    weatherDashboard.style.display = "block";
}

function showSearchScreen() {
    weatherDashboard.style.display = "none";
    searchScreen.style.display = "flex";
    cityInput.value = "";
    cityInput.focus();
    clearError();
}

function showLoading() {
    loadingElement.style.display = "flex";
    getWeatherBtn.disabled = true;
}

function hideLoading() {
    loadingElement.style.display = "none";
    getWeatherBtn.disabled = false;
}

function showError(message) {
    errorElement.textContent = message;
    setTimeout(clearError, 5000);
}

function clearError() {
    errorElement.textContent = "";
}

// Tab switching functionality
function switchTab(tabName) {
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.forecast-section').forEach(section => section.classList.remove('active'));
    
    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
    document.getElementById(`${tabName === 'daily' ? 'dailyForecast' : tabName === 'map' ? 'weatherMap' : tabName === 'air' ? 'airQuality' : 'hourlyForecast'}`).classList.add('active');
}

// Get hourly forecast
async function getHourlyForecast() {
    try {
        const response = await fetch(`https://api.openweathermap.org/data/2.5/forecast?lat=${currentLat}&lon=${currentLon}&appid=${apiKey}&units=metric`);
        const data = await response.json();
        
        const hourlyContainer = document.getElementById('hourlyContainer');
        hourlyContainer.innerHTML = '';
        
        // Show next 24 hours (8 items, 3-hour intervals)
        for (let i = 0; i < 8; i++) {
            const item = data.list[i];
            const time = new Date(item.dt * 1000);
            
            const hourlyItem = document.createElement('div');
            hourlyItem.className = 'hourly-item';
            hourlyItem.innerHTML = `
                <div class="hourly-time">${time.getHours()}:00</div>
                <img class="hourly-icon" src="https://openweathermap.org/img/wn/${item.weather[0].icon}@2x.png" alt="Weather">
                <div class="hourly-temp">${Math.round(item.main.temp)}°</div>
            `;
            hourlyContainer.appendChild(hourlyItem);
        }
    } catch (error) {
        console.error('Error fetching hourly forecast:', error);
    }
}

// Get 5-day forecast
async function getDailyForecast() {
    try {
        const response = await fetch(`https://api.openweathermap.org/data/2.5/forecast?lat=${currentLat}&lon=${currentLon}&appid=${apiKey}&units=metric`);
        const data = await response.json();
        
        const dailyContainer = document.getElementById('dailyContainer');
        dailyContainer.innerHTML = '';
        
        // Group by day and get daily highs/lows
        const dailyData = {};
        data.list.forEach(item => {
            const date = new Date(item.dt * 1000).toDateString();
            if (!dailyData[date]) {
                dailyData[date] = {
                    temps: [],
                    icon: item.weather[0].icon,
                    description: item.weather[0].description
                };
            }
            dailyData[date].temps.push(item.main.temp);
        });
        
        Object.entries(dailyData).slice(0, 5).forEach(([date, info]) => {
            const dayName = new Date(date).toLocaleDateString('en-US', { weekday: 'long' });
            const high = Math.round(Math.max(...info.temps));
            const low = Math.round(Math.min(...info.temps));
            
            const dailyItem = document.createElement('div');
            dailyItem.className = 'daily-item';
            dailyItem.innerHTML = `
                <div class="daily-day">${dayName}</div>
                <img class="daily-icon" src="https://openweathermap.org/img/wn/${info.icon}@2x.png" alt="Weather">
                <div class="daily-temps">
                    <span class="daily-high">${high}°</span>
                    <span class="daily-low">${low}°</span>
                </div>
            `;
            dailyContainer.appendChild(dailyItem);
        });
    } catch (error) {
        console.error('Error fetching daily forecast:', error);
    }
}

// Get air quality data
async function getAirQuality() {
    try {
        const response = await fetch(`https://api.openweathermap.org/data/2.5/air_pollution?lat=${currentLat}&lon=${currentLon}&appid=${apiKey}`);
        const data = await response.json();
        
        const aqi = data.list[0].main.aqi;
        const components = data.list[0].components;
        
        const aqiLabels = ['Good', 'Fair', 'Moderate', 'Poor', 'Very Poor'];
        const aqiColors = ['#00e400', '#ffff00', '#ff7e00', '#ff0000', '#8f3f97'];
        
        document.getElementById('aqiValue').textContent = aqi;
        document.getElementById('aqiStatus').textContent = aqiLabels[aqi - 1];
        document.getElementById('aqiValue').style.color = aqiColors[aqi - 1];
        
        const aqiDetails = document.getElementById('aqiDetails');
        aqiDetails.innerHTML = `
            <div class="aqi-item">
                <div class="aqi-label">PM2.5</div>
                <div class="aqi-amount">${components.pm2_5.toFixed(1)} μg/m³</div>
            </div>
            <div class="aqi-item">
                <div class="aqi-label">PM10</div>
                <div class="aqi-amount">${components.pm10.toFixed(1)} μg/m³</div>
            </div>
            <div class="aqi-item">
                <div class="aqi-label">O₃</div>
                <div class="aqi-amount">${components.o3.toFixed(1)} μg/m³</div>
            </div>
            <div class="aqi-item">
                <div class="aqi-label">NO₂</div>
                <div class="aqi-amount">${components.no2.toFixed(1)} μg/m³</div>
            </div>
        `;
    } catch (error) {
        console.error('Error fetching air quality:', error);
        document.getElementById('aqiValue').textContent = '--';
        document.getElementById('aqiStatus').textContent = 'Unavailable';
    }
}

// Update weather map
function updateWeatherMap(layer) {
    if (!currentLat || !currentLon) return;
    
    const mapFrame = document.getElementById('weatherMapFrame');
    const zoom = 10;
    mapFrame.src = `https://openweathermap.org/weathermap?basemap=map&zoom=${zoom}&lat=${currentLat}&lon=${currentLon}&layer=${layer}&appid=${apiKey}`;
}

// Recent searches functionality
function addToRecentSearches(city) {
    if (!recentCities.includes(city)) {
        recentCities.unshift(city);
        recentCities = recentCities.slice(0, 5);
        localStorage.setItem('recentCities', JSON.stringify(recentCities));
        displayRecentSearches();
    }
}

function displayRecentSearches() {
    const recentList = document.getElementById('recentList');
    recentList.innerHTML = '';
    
    recentCities.forEach(city => {
        const recentItem = document.createElement('div');
        recentItem.className = 'recent-item';
        recentItem.textContent = city;
        recentItem.addEventListener('click', () => {
            cityInput.value = city;
            handleWeatherRequest();
        });
        recentList.appendChild(recentItem);
    });
}