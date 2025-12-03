const apiKey = "faca43e5436c7ad11ecec053ee9765a8";

// DOM Elements
const searchScreen = document.getElementById("searchScreen");
const weatherDashboard = document.getElementById("weatherDashboard");
const cityInput = document.getElementById("city");
const getWeatherBtn = document.getElementById("getWeather");
const errorElement = document.getElementById("error");
const loadingElement = document.getElementById("loading");
const newSearchBtn = document.getElementById("newSearchBtn");

// Global variables
let currentLat, currentLon;

// Event Listeners
getWeatherBtn.addEventListener("click", handleWeatherRequest);
newSearchBtn.addEventListener("click", showSearchScreen);

cityInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter") {
        handleWeatherRequest();
    }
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
        
        // Store coordinates
        currentLat = data.coord.lat;
        currentLon = data.coord.lon;
        
        // Display weather data
        displayWeatherDashboard(data);
        
        // Load additional data
        await Promise.all([
            getHourlyForecast(),
            getDailyForecast(),
            getAirQuality()
        ]);
        
        updateWeatherMap('temp');
        
        // Show dashboard
        showDashboard();
        
    } catch (error) {
        showError(error.message || "Network error occurred");
    } finally {
        hideLoading();
    }
}

function displayWeatherDashboard(data) {
    // Update location and date
    document.getElementById("dashboardCity").textContent = `${data.name}, ${data.sys.country}`;
    
    const now = new Date();
    const options = { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric'
    };
    document.getElementById("dashboardDate").textContent = now.toLocaleDateString('en-US', options);
    
    // Main weather display
    document.getElementById("mainTemperature").textContent = `${Math.round(data.main.temp)}°C`;
    document.getElementById("mainDescription").textContent = data.weather[0].description;
    document.getElementById("mainFeelsLike").textContent = `${Math.round(data.main.feels_like)}°C`;
    
    const icon = data.weather[0].icon;
    document.getElementById("mainWeatherIcon").src = `https://openweathermap.org/img/wn/${icon}@4x.png`;
    
    // Weather details
    document.getElementById("detailHumidity").textContent = `${data.main.humidity}%`;
    document.getElementById("detailWind").textContent = `${data.wind.speed} m/s`;
    document.getElementById("detailPressure").textContent = `${data.main.pressure} hPa`;
    document.getElementById("detailVisibility").textContent = data.visibility ? `${(data.visibility/1000).toFixed(1)} km` : "N/A";
    document.getElementById("detailUV").textContent = "Loading...";
    document.getElementById("detailClouds").textContent = `${data.clouds.all}%`;
}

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

async function getAirQuality() {
    try {
        const response = await fetch(`https://api.openweathermap.org/data/2.5/air_pollution?lat=${currentLat}&lon=${currentLon}&appid=${apiKey}`);
        const data = await response.json();
        
        const aqi = data.list[0].main.aqi;
        const components = data.list[0].components;
        
        const aqiLabels = ['Good', 'Fair', 'Moderate', 'Poor', 'Very Poor'];
        const aqiColors = ['#00e400', '#ffff00', '#ff7e00', '#ff0000', '#8f3f97'];
        
        document.getElementById('aqiNumber').textContent = aqi;
        document.getElementById('aqiLabel').textContent = aqiLabels[aqi - 1];
        
        // Update AQI circle color
        const aqiCircle = document.querySelector('.aqi-circle');
        aqiCircle.style.background = `linear-gradient(135deg, ${aqiColors[aqi - 1]}, ${aqiColors[aqi - 1]}dd)`;
        
        // Update components
        document.getElementById('pm25').textContent = `${components.pm2_5.toFixed(1)} μg/m³`;
        document.getElementById('pm10').textContent = `${components.pm10.toFixed(1)} μg/m³`;
        document.getElementById('o3').textContent = `${components.o3.toFixed(1)} μg/m³`;
        document.getElementById('no2').textContent = `${components.no2.toFixed(1)} μg/m³`;
        
    } catch (error) {
        console.error('Error fetching air quality:', error);
        document.getElementById('aqiNumber').textContent = '--';
        document.getElementById('aqiLabel').textContent = 'Unavailable';
    }
}

function updateWeatherMap(layer) {
    if (!currentLat || !currentLon) return;
    
    const mapFrame = document.getElementById('weatherMapFrame');
    const zoom = 10;
    mapFrame.src = `https://openweathermap.org/weathermap?basemap=map&zoom=${zoom}&lat=${currentLat}&lon=${currentLon}&layer=${layer}&appid=${apiKey}`;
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