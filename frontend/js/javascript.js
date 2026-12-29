// ===============================
// GeoTune - Main JavaScript
// ===============================
// =====================================
// Django Activity Tracking
// =====================================

let currentSongId = null;
let currentZoneId = null;
// =====================================
// Detect Current Location
// ======================================
// =====================================
// Final Current Location Detection
// Django + Zone + Song ID
// =====================================

function detectLocation() {

    const status =
        document.getElementById("locationStatus");

    if (!status) {
        return;
    }


    status.innerHTML =
        "📍 Detecting your current location...";


    if (!navigator.geolocation) {

        status.innerHTML =
            "❌ Geolocation is not supported by this browser.";

        return;
    }


    navigator.geolocation.getCurrentPosition(

        function(position) {

            const latitude =
                position.coords.latitude;

            const longitude =
                position.coords.longitude;


            console.log(
                "GPS Location:",
                latitude,
                longitude
            );


            status.innerHTML = `
                📍 <strong>Location detected</strong><br>
                Latitude: ${latitude}<br>
                Longitude: ${longitude}<br>
                🔄 Checking GeoTune zone...
            `;


            const backendURL =
                "http://127.0.0.1:8000/api/check-location/?" +
                "latitude=" +
                encodeURIComponent(latitude) +
                "&longitude=" +
                encodeURIComponent(longitude);


            fetch(backendURL)

                .then(function(response) {

                    if (!response.ok) {

                        throw new Error(
                            "Backend status: " +
                            response.status
                        );
                    }


                    return response.json();

                })


                .then(function(data) {

                    console.log(
                        "Django response:",
                        data
                    );


                    // =====================================
                    // Zone Detected
                    // =====================================

                    if (data.matched) {

                        status.innerHTML = `
                            📍 <strong>GeoTune Zone Detected!</strong><br>
                            Zone: ${data.zone}<br>
                            Distance: ${data.distance} meters<br><br>
                            🎵 Music selected automatically.
                        `;


                        // =================================
                        // Save Zone ID
                        // =================================

                        if (data.zone_id) {

                            currentZoneId =
                                data.zone_id;


                            localStorage.setItem(
                                "geoTuneCurrentZoneId",
                                data.zone_id
                            );
                        }


                        // =================================
                        // Save First Song ID
                        // =================================

                        if (
                            data.songs &&
                            data.songs.length > 0
                        ) {

                            currentSongId =
                                data.songs[0].id;


                            localStorage.setItem(
                                "geoTuneCurrentSongId",
                                data.songs[0].id
                            );


                            console.log(
                                "🎵 Song ID:",
                                data.songs[0].id
                            );
                        }


                        // =================================
                        // Save Active Zone
                        // =================================

                        localStorage.setItem(
                            "geoTuneActiveZone",
                            data.zone
                        );


                        // =================================
                        // Start Zone Music
                        // =================================

                        handleDetectedZone(
                            data.zone
                        );

                    }


                    // =====================================
                    // No Zone Found
                    // =====================================

                    else {

                        status.innerHTML = `
                            📍 <strong>Location detected</strong><br>
                            Latitude: ${latitude}<br>
                            Longitude: ${longitude}<br><br>
                            📍 No GeoTune zone found nearby.
                        `;


                        handleZoneExit();

                    }

                })


                // =====================================
                // Backend Error
                // =====================================

                .catch(function(error) {

                    console.error(
                        "Django connection error:",
                        error
                    );


                    status.innerHTML = `
                        📍 <strong>Location detected</strong><br>
                        Latitude: ${latitude}<br>
                        Longitude: ${longitude}<br><br>
                        ⚠️ Could not connect to GeoTune backend.
                    `;

                });

        },


        // =====================================
        // GPS Error
        // =====================================

        function(error) {

            console.error(
                "GPS Error:",
                error
            );


            if (error.code === 1) {

                status.innerHTML =
                    "❌ Location permission denied.";

            }

            else if (error.code === 2) {

                status.innerHTML =
                    "❌ Location unavailable.";

            }

            else if (error.code === 3) {

                status.innerHTML =
                    "⚠️ Location request timed out.";

            }

            else {

                status.innerHTML =
                    "⚠️ Unable to detect location.";
            }

        },


        // =====================================
        // GPS Settings
        // =====================================

        {
            enableHighAccuracy: true,
            timeout: 20000,
            maximumAge: 0
        }

    );
}
// ===============================
// 2. MUSIC PLAYER
// ===============================

function playSong(
    title,
    artist,
    songFile,
    songId = null,
    zoneId = null
) {
    const currentSong =
        document.getElementById("currentSong");

    const currentArtist =
        document.getElementById("currentArtist");

    const musicPlayer =
        document.getElementById("musicPlayer");


    // Save Song ID
    if (songId !== null) {

        currentSongId = songId;

        localStorage.setItem(
            "geoTuneCurrentSongId",
            songId
        );
    }


    // Save Zone ID
    if (zoneId !== null) {

        currentZoneId = zoneId;

        localStorage.setItem(
            "geoTuneCurrentZoneId",
            zoneId
        );
    }


    // Update Now Playing
    if (currentSong) {
        currentSong.innerText = title;
    }

    if (currentArtist) {
        currentArtist.innerText = artist;
    }


    // Check music player
    if (!musicPlayer) {

        console.error(
            "GeoTune music player not found."
        );

        return;
    }


    // Set song
    musicPlayer.src = songFile;

    musicPlayer.load();


    // Save activity BEFORE autoplay
    // so browser autoplay restrictions
    // do not prevent activity recording.

    if (currentSongId) {

        console.log(
            "🎵 Saving activity..."
        );

        recordMusicActivity();

    } else {

        console.warn(
            "⚠️ Activity not saved: Song ID not available."
        );
    }


    // Try to play music
    musicPlayer.play()

        .then(function() {

            console.log(
                "▶️ Playing:",
                songFile
            );

        })

        .catch(function(error) {

            console.log(
                "⚠️ Autoplay blocked:",
                error
            );

            console.log(
                "Click the Play button to start the music."
            );

        });


    // Save to frontend history
    addToHistory(
        title,
        artist
    );
}
// =====================================
// Save Music Activity to Django
// =====================================

function recordMusicActivity() {

    let songId =
        currentSongId ||
        localStorage.getItem(
            "geoTuneCurrentSongId"
        );

    let zoneId =
        currentZoneId ||
        localStorage.getItem(
            "geoTuneCurrentZoneId"
        );


    // =====================================
    // Check required IDs
    // =====================================

    if (!songId) {

        console.log(
            "⚠️ Activity not saved: song ID not available."
        );

        return;
    }


    // Convert IDs to numbers
    songId =
        parseInt(songId);

    if (zoneId) {

        zoneId =
            parseInt(zoneId);

    }


    const activityData = {

        song_id: songId,

        zone_id: zoneId || null

    };


    console.log(
        "🎵 Sending activity to Django:",
        activityData
    );


    fetch(
        "http://127.0.0.1:8000/api/activity/",
        {

            method: "POST",

            headers: {

                "Content-Type":
                    "application/json"

            },

            body:
                JSON.stringify(
                    activityData
                )

        }

    )

    .then(function(response) {

        if (!response.ok) {

            throw new Error(
                "Activity API status: " +
                response.status
            );

        }

        return response.json();

    })

    .then(function(data) {

        console.log(
            "✅ Music activity saved:",
            data
        );

    })

    .catch(function(error) {

        console.error(
            "❌ Activity API error:",
            error
        );

    });
}
// ===============================
// 3. LISTENING HISTORY
// ===============================

function addToHistory(title, artist) {

    let history = JSON.parse(
        localStorage.getItem("geoTuneHistory")
    ) || [];

    const historyItem = {

        title: title,

        artist: artist,

        date: new Date().toLocaleString()

    };

    // Add newest song at the beginning
    history.unshift(historyItem);

    // Keep only latest 10 songs
    history = history.slice(0, 10);

    localStorage.setItem(
        "geoTuneHistory",
        JSON.stringify(history)
    );

    console.log("History saved:", history);
}


// ===============================
// 4. LOAD LISTENING HISTORY
// ===============================

function loadHistory() {

    const historyList =
        document.getElementById("historyList");

    if (!historyList) {
        return;
    }

    let history = JSON.parse(
        localStorage.getItem("geoTuneHistory")
    ) || [];

    historyList.innerHTML = "";

    // No history
    if (history.length === 0) {

        historyList.innerHTML = `
            <div class="empty-list">
                <p>🎵 No listening history yet.</p>
                <p>Play a song to see it here.</p>
            </div>
        `;

        return;
    }


    // Display history
    history.forEach(function(song) {

        const historyItem =
            document.createElement("div");

        historyItem.className = "history-item";

        historyItem.innerHTML = `

            <div class="activity-song-icon">
                🎵
            </div>

            <div class="activity-song-info">

                <h3>${song.title}</h3>

                <p>${song.artist}</p>

               <p class="history-date">${song.date}</p>
            </div>

        `;

        historyList.appendChild(historyItem);

    });
}


// ===============================
// 5. CLEAR HISTORY
// ===============================

function clearHistory() {

    localStorage.removeItem("geoTuneHistory");

    loadHistory();

    alert("Listening history cleared.");
}


// ===============================
// 6. SEARCH SONGS
// ===============================

function searchSongs() {

    const searchInput =
        document.getElementById("searchMusic");

    const songList =
        document.getElementById("songList");

    if (!searchInput || !songList) {
        return;
    }

    const searchText =
        searchInput.value.toLowerCase();

    const songs =
        songList.querySelectorAll(".song-card");

    songs.forEach(function(song) {

        const text =
            song.innerText.toLowerCase();

        if (text.includes(searchText)) {

            song.style.display = "flex";

        } else {

            song.style.display = "none";

        }

    });
}


// ===============================
// 7. FAVOURITES
// ===============================

function getFavourites() {

    return JSON.parse(
        localStorage.getItem("geoTuneFavourites")
    ) || [];
}


function saveFavourites(favourites) {

    localStorage.setItem(
        "geoTuneFavourites",
        JSON.stringify(favourites)
    );
}


function addFavourite(title, artist) {

    let favourites = JSON.parse(
        localStorage.getItem("geoTuneFavourites")
    ) || [];

    // Check whether the song is already a favourite
    const alreadyExists = favourites.some(function(song) {
        return song.title === title;
    });

    if (alreadyExists) {
        alert("❤️ This song is already in your favourites.");
        return;
    }

    // Add the song
    favourites.push({
        title: title,
        artist: artist
    });

    // Save favourites
    localStorage.setItem(
        "geoTuneFavourites",
        JSON.stringify(favourites)
    );

    alert("❤️ " + title + " added to favourites.");

    // Refresh favourite list if activity page is open
    loadFavourites();
}

function removeFavourite(title) {

    const confirmRemove = confirm(
        "Remove " + title + " from your favourites?"
    );

    if (!confirmRemove) {
        return;
    }

    let favourites = getFavourites();

    favourites = favourites.filter(function(song) {
        return song.title !== title;
    });

    saveFavourites(favourites);

    loadFavourites();

    alert("❤️ " + title + " removed from favourites.");
}

function loadFavourites() {

    const favouriteList =
        document.getElementById("favouriteList");

    if (!favouriteList) {
        return;
    }

    const favourites = getFavourites();

    favouriteList.innerHTML = "";

    if (favourites.length === 0) {

        favouriteList.innerHTML = `
            <div class="empty-list">
                <p>❤️ No favourite songs yet.</p>
            </div>
        `;

        return;
    }

    favourites.forEach(function(song) {

        const item =
            document.createElement("div");

        item.className = "activity-song";

        item.innerHTML = `

            <div class="activity-song-icon">
                🎵
            </div>

            <div class="activity-song-info">

                <h3>${song.title}</h3>

                <p>${song.artist}</p>

            </div>

            <button
                class="remove-favourite"
                onclick="removeFavourite('${song.title}')">
                ❌ Remove
            </button>

        `;

        favouriteList.appendChild(item);

    });
}


// ===============================
// 8. ADD DEMO FAVOURITE
// ===============================

function createDemoFavourites() {

    let favourites = getFavourites();

    if (favourites.length === 0) {

        favourites.push({
            title: "Gym Workout Song",
            artist: "Workout Playlist"
        });

        saveFavourites(favourites);
    }
}


// ===============================
// 9. ADD NEW LOCATION ZONE
// ===============================

function addZone() {

    const name =
        prompt("Enter location zone name:");

    if (!name) {
        return;
    }

    alert(
        name +
        " zone added successfully!"
    );
}


// ===============================
// 10. REGISTER
// ===============================

function showRegister() {

    alert(
        "Registration feature will be connected to the Django backend later."
    );
}


// ===============================
// 11. LOGIN
// ===============================

function loginUser(event) {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;

    if (email === "" || password === "") {
        alert("Please enter email and password.");
        return;
    }

    alert("Login successful!");

    window.location.href = "dashboard.html";
}


// ===============================
// 12. PAGE LOAD
// ===============================

document.addEventListener(
    "DOMContentLoaded",
    function() {

        loadHistory();

        loadFavourites();

    }
);
// ===============================
// MUSIC CATEGORY FILTER
// ===============================

function filterCategory(category) {

    const songs = document.querySelectorAll(".song-card");

    songs.forEach(function(song) {

        const songText = song.innerText.toLowerCase();

        if (category === "All") {

            song.style.display = "flex";

        } else if (
            songText.includes(category.toLowerCase())
        ) {

            song.style.display = "flex";

        } else {

            song.style.display = "none";
        }

    });
}
function activateZone(zoneName) {

    if (zoneName === "Gym") {

        // Save active zone
        localStorage.setItem("geoTuneActiveZone", zoneName);

        // Save the music to play
        localStorage.setItem(
            "geoTuneActiveSong",
            "Gym Workout Song"
        );

        alert("🏋️ Gym Zone activated!\n🎵 Workout music selected.");

    }
}
function loadActiveZone() {

    const activeZone =
        localStorage.getItem("geoTuneActiveZone");

    const activeSong =
        localStorage.getItem("geoTuneActiveSong");

    const message =
        document.getElementById("activeZoneMessage");

    if (!message) {
        return;
    }

    if (activeZone && activeSong) {

        message.innerHTML =
            "📍 Active Zone: <strong>" +
            activeZone +
            "</strong><br>" +
            "🎵 Recommended Music: <strong>" +
            activeSong +
            "</strong>";

    } else {

        message.innerHTML =
            "📍 No active location zone";

    }
}
/* =========================================
   GeoTune Automatic Zone Detection
   ========================================= */

function checkGeoTuneZone(latitude, longitude) {

    const zones = [
        {
            name: "Gym",
            latitude: 13.168432,
            longitude: 77.533667,
            radius: 500,
            song: "Gym Workout Song",
            artist: "Workout Playlist",
            file: "music/gym_song.mp3"
        }
    ];

    let matchedZone = null;

    zones.forEach(function(zone) {

        const distance = calculateGeoDistance(
            latitude,
            longitude,
            zone.latitude,
            zone.longitude
        );

        if (distance <= zone.radius) {
            matchedZone = zone;
        }
    });

    if (matchedZone) {

        localStorage.setItem(
            "geoTuneActiveZone",
            matchedZone.name
        );

        localStorage.setItem(
            "geoTuneActiveSong",
            matchedZone.song
        );

        console.log(
            "GeoTune Zone:",
            matchedZone.name
        );

        console.log(
            "Recommended Music:",
            matchedZone.song
        );

        return matchedZone;
    }

    return null;
}


/* Calculate GPS distance */

function calculateGeoDistance(lat1, lon1, lat2, lon2) {

    const R = 6371000;

    const firstLat = lat1 * Math.PI / 180;
    const secondLat = lat2 * Math.PI / 180;

    const dLat =
        (lat2 - lat1) * Math.PI / 180;

    const dLon =
        (lon2 - lon1) * Math.PI / 180;

    const a =
        Math.sin(dLat / 2) *
        Math.sin(dLat / 2) +
        Math.cos(firstLat) *
        Math.cos(secondLat) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);

    const c =
        2 * Math.atan2(
            Math.sqrt(a),
            Math.sqrt(1 - a)
        );

    return R * c;
}
// =====================================
// FINAL CURRENT LOCATION DETECTION
// Django Zone + Song ID Connection
// =====================================

function detectLocation() {

    const status =
        document.getElementById("locationStatus");

    if (!status) {
        return;
    }

    status.innerHTML =
        "📍 Detecting your current location...";


    // =====================================
    // Check GPS support
    // =====================================

    if (!navigator.geolocation) {

        status.innerHTML =
            "❌ Geolocation is not supported by this browser.";

        return;
    }


    // =====================================
    // Get Current Location
    // =====================================

    navigator.geolocation.getCurrentPosition(

        function(position) {

            const latitude =
                position.coords.latitude;

            const longitude =
                position.coords.longitude;


            console.log(
                "GPS Location:",
                latitude,
                longitude
            );


            status.innerHTML = `
                📍 <strong>Location detected</strong><br>
                Latitude: ${latitude}<br>
                Longitude: ${longitude}<br>
                🔄 Checking GeoTune zone...
            `;


            // =====================================
            // Django Location API
            // =====================================

            const backendURL =
                "http://127.0.0.1:8000/api/check-location/?" +
                "latitude=" +
                encodeURIComponent(latitude) +
                "&longitude=" +
                encodeURIComponent(longitude);


            fetch(backendURL)

                .then(function(response) {

                    if (!response.ok) {

                        throw new Error(
                            "Backend status: " +
                            response.status
                        );
                    }

                    return response.json();
                })


                .then(function(data) {

                    console.log(
                        "Django response:",
                        data
                    );


                    // =====================================
                    // GEO TUNE ZONE DETECTED
                    // =====================================

                    if (data.matched) {


                        // =================================
                        // Save Zone ID
                        // =================================

                        currentZoneId =
                            data.zone_id;

                        localStorage.setItem(
                            "geoTuneCurrentZoneId",
                            data.zone_id
                        );


                        // =================================
                        // Get First Zone Song
                        // =================================

                        if (
                            data.songs &&
                            data.songs.length > 0
                        ) {

                            currentSongId =
                                data.songs[0].id;

                            localStorage.setItem(
                                "geoTuneCurrentSongId",
                                data.songs[0].id
                            );


                            console.log(
                                "🎵 Zone Song ID:",
                                data.songs[0].id
                            );

                        }


                        console.log(
                            "📍 Zone ID:",
                            data.zone_id
                        );


                        status.innerHTML = `
                            📍 <strong>GeoTune Zone Detected!</strong><br>
                            Zone: ${data.zone}<br>
                            Distance: ${data.distance} meters<br><br>
                            🎵 Music selected automatically.
                        `;


                        // =================================
                        // Save Active Zone
                        // =================================

                        localStorage.setItem(
                            "geoTuneActiveZone",
                            data.zone
                        );


                        // =================================
                        // Start Zone Music
                        // =================================

                        handleDetectedZone(
                            data.zone
                        );

                    }


                    // =====================================
                    // NO ZONE FOUND
                    // =====================================

                    else {

                        status.innerHTML = `
                            📍 <strong>Location detected</strong><br>
                            Latitude: ${latitude}<br>
                            Longitude: ${longitude}<br><br>
                            📍 No GeoTune zone found nearby.
                        `;


                        handleZoneExit();

                    }

                })


                // =====================================
                // BACKEND ERROR
                // =====================================

                .catch(function(error) {

                    console.error(
                        "Django connection error:",
                        error
                    );


                    status.innerHTML = `
                        📍 <strong>Location detected</strong><br>
                        Latitude: ${latitude}<br>
                        Longitude: ${longitude}<br><br>
                        ⚠️ Could not connect to GeoTune backend.
                    `;

                });

        },


        // =====================================
        // GPS ERROR
        // =====================================

        function(error) {

            console.error(
                "GPS error:",
                error
            );


            if (error.code === 1) {

                status.innerHTML =
                    "❌ Location permission denied.";

            }

            else if (error.code === 2) {

                status.innerHTML =
                    "❌ Location unavailable.";

            }

            else if (error.code === 3) {

                status.innerHTML =
                    "⚠️ Location request timed out.";

            }

            else {

                status.innerHTML =
                    "⚠️ Unable to detect your location.";

            }

        },


        // =====================================
        // GPS SETTINGS
        // =====================================

        {
            enableHighAccuracy: true,
            timeout: 20000,
            maximumAge: 0
        }

    );
}
// Select music according to the detected zone

function activateMusicForZone(zoneName) {

    if (zoneName.toLowerCase() === "gym") {

        localStorage.setItem(
            "geoTuneActiveSong",
            "Gym Workout Song"
        );

        localStorage.setItem(
            "geoTuneActiveMusic",
            "music/gym_song.mp3"
        );

        alert(
            "🏋️ Gym Zone detected!\n" +
            "🎵 Workout music selected."
        );
    }

    else if (zoneName.toLowerCase() === "home") {

        localStorage.setItem(
            "geoTuneActiveSong",
            "Relaxing Music"
        );

        localStorage.setItem(
            "geoTuneActiveMusic",
            "music/relax_song.mp3"
        );

        alert(
            "🏠 Home Zone detected!\n" +
            "🎵 Relaxing music selected."
        );
    }

    else if (zoneName.toLowerCase() === "college") {

        localStorage.setItem(
            "geoTuneActiveSong",
            "Study Focus"
        );

        localStorage.setItem(
            "geoTuneActiveMusic",
            "music/study_song.mp3"
        );

        alert(
            "🎓 College Zone detected!\n" +
            "🎵 Study music selected."
        );
    }

    else {

        console.log(
            "No music mapping available for:",
            zoneName
        );
    }
}

// =====================================
// GeoTune Weather & Mood
// =====================================

let selectedMood = "";
let currentWeather = "";


// =====================================
// Smart Weather + Mood Recommendation
// =====================================

function updateSmartRecommendation() {

    let recommendation = "";

    if (selectedMood === "") {
        return;
    }

    // Mood
    if (selectedMood === "happy") {
        recommendation = "😊 Happy and uplifting music";
    }
    else if (selectedMood === "relaxed") {
        recommendation = "😌 Relaxing music";
    }
    else if (selectedMood === "sad") {
        recommendation = "🎵 Calm and soothing music";
    }
    else if (selectedMood === "sleepy") {
        recommendation = "😴 Soft and peaceful music";
    }
    else if (selectedMood === "energetic") {
        recommendation = "💪 Energetic workout music";
    }
    else if (selectedMood === "focus") {
        recommendation = "📚 Focus and study music";
    }

    // Weather
    if (currentWeather !== "") {

        recommendation +=
            " | Weather: " + currentWeather;
    }

    const recommendationElement =
        document.getElementById("recommendation");

    if (recommendationElement) {

        recommendationElement.textContent =
            "🎧 Recommended: " + recommendation;
    }
    const contextStatus =
    document.getElementById("smartContextStatus");

if (contextStatus) {

    if (currentWeather !== "" && selectedMood !== "") {

        contextStatus.textContent =
            "🌦️ Weather: " + currentWeather +
            " | 😊 Mood: " + selectedMood +
            " | 🎧 Smart music ready";

    } else if (currentWeather !== "") {

        contextStatus.textContent =
            "🌦️ Weather detected. Select your mood for a smarter recommendation.";

    } else if (selectedMood !== "") {

        contextStatus.textContent =
            "😊 Mood selected. Detect weather for a smarter recommendation.";
    }
}
}


// =====================================
// Apply Mood
// =====================================

function applyMood() {

    selectedMood =
        document.getElementById("moodSelect").value;

    if (selectedMood === "") {

        document.getElementById("moodResult").textContent =
            "Please select your mood.";

        return;
    }

    document.getElementById("moodResult").textContent =
        "Selected mood: " + selectedMood;

    updateSmartRecommendation();

    autoSmartMusicSelection();
}


// =====================================
// Real Weather Detection
// =====================================

function getRealWeather(latitude, longitude) {

    const weatherUrl =
        "https://api.open-meteo.com/v1/forecast?" +
        "latitude=" + latitude +
        "&longitude=" + longitude +
        "&current=temperature_2m,weather_code";

    fetch(weatherUrl)

        .then(function(response) {
            return response.json();
        })

        .then(function(data) {

            const temperature =
                data.current.temperature_2m;

            const weatherCode =
                data.current.weather_code;

            let weatherText = "Unknown";

            if (weatherCode === 0) {
                weatherText = "Clear";
            }
            else if (weatherCode >= 1 && weatherCode <= 3) {
                weatherText = "Cloudy";
            }
            else if (weatherCode >= 51 && weatherCode <= 67) {
                weatherText = "Rainy";
            }
            else if (weatherCode >= 71 && weatherCode <= 77) {
                weatherText = "Snowy";
            }
            else if (weatherCode >= 80 && weatherCode <= 82) {
                weatherText = "Rainy";
            }
            else if (weatherCode >= 95) {
                weatherText = "Thunderstorm";
            }

            document.getElementById("weatherStatus").textContent =
                weatherText;

            document.getElementById("temperature").textContent =
                temperature;

            currentWeather = weatherText;

            updateSmartRecommendation();
            autoSmartMusicSelection();

        })

        .catch(function(error) {

            console.error(
                "Weather detection error:",
                error
            );

            document.getElementById("weatherStatus").textContent =
                "Weather unavailable";
        });
}


// =====================================
// Detect Weather Using GPS
// =====================================

document.addEventListener("DOMContentLoaded", function() {

    const weatherBtn =
        document.getElementById("weatherBtn");

    if (!weatherBtn) {
        return;
    }

    weatherBtn.addEventListener("click", function() {

        document.getElementById("weatherStatus").textContent =
            "Detecting...";

        document.getElementById("temperature").textContent =
            "--";

        if (!navigator.geolocation) {

            document.getElementById("weatherStatus").textContent =
                "Location not supported";

            return;
        }

        navigator.geolocation.getCurrentPosition(

            function(position) {

                const latitude =
                    position.coords.latitude;

                const longitude =
                    position.coords.longitude;

                console.log(
                    "Weather GPS:",
                    latitude,
                    longitude
                );

                getRealWeather(
                    latitude,
                    longitude
                );
            },

            function(error) {

                console.error(
                    "GPS error:",
                    error
                );

                document.getElementById("weatherStatus").textContent =
                    "Location permission required";
            },

            {
                enableHighAccuracy: true,
                timeout: 15000,
                maximumAge: 300000
            }
        );

    });

});
// =====================================
// Smart Weather + Mood Music
// =====================================

function playSmartRecommendation() {

    let songFile = "";
    let songTitle = "";
    let artist = "GeoTune Smart Playlist";

    // Rainy weather
    if (currentWeather === "Rainy") {

        if (selectedMood === "relaxed" ||
            selectedMood === "sleepy") {

            songFile = "music/relax_song.mp3";
            songTitle = "Rainy Relaxing Music";

        } else {

            songFile = "music/relax_song.mp3";
            songTitle = "Rainy Day Music";
        }
    }

    // Clear weather
    else if (currentWeather === "Clear") {

        if (selectedMood === "energetic") {

            songFile = "music/gym_song.mp3";
            songTitle = "Sunny Workout Music";

        } else if (selectedMood === "happy") {

            songFile = "music/driving_song.mp3";
            songTitle = "Happy Travel Music";

        } else if (selectedMood === "focus") {

            songFile = "music/study_song.mp3";
            songTitle = "Clear Day Focus Music";
        }
    }

    // Cloudy weather
    else if (currentWeather === "Cloudy") {

        if (selectedMood === "focus") {

            songFile = "music/study_song.mp3";
            songTitle = "Cloudy Focus Music";

        } else {

            songFile = "music/relax_song.mp3";
            songTitle = "Cloudy Relaxing Music";
        }
    }

    // Thunderstorm
    else if (currentWeather === "Thunderstorm") {

        songFile = "music/relax_song.mp3";
        songTitle = "Calm Storm Music";
    }

    // If weather is not detected, use mood
    if (songFile === "") {

        if (selectedMood === "energetic") {
            songFile = "music/gym_song.mp3";
            songTitle = "Gym Workout Song";
        }

        else if (selectedMood === "focus") {
            songFile = "music/study_song.mp3";
            songTitle = "Study Focus";
        }

        else if (
            selectedMood === "relaxed" ||
            selectedMood === "sleepy"
        ) {
            songFile = "music/relax_song.mp3";
            songTitle = "Relaxing Music";
        }

        else if (selectedMood === "happy") {
            songFile = "music/driving_song.mp3";
            songTitle = "Happy Travel Music";
        }

        else if (selectedMood === "sad") {
            songFile = "music/relax_song.mp3";
            songTitle = "Calm Music";
        }
    }

    if (songFile !== "") {

        playSong(
            songTitle,
            artist,
            songFile
        );

        console.log(
            "Smart recommendation:",
            songTitle
        );

    } else {

        alert("Please select your mood first.");
    }
}
// =====================================
// Advanced Background Location Monitoring
// =====================================





// =====================================
// Start / Stop Location Monitoring
// =====================================

// =====================================
// Battery Optimized Location Monitoring
// =====================================

let locationMonitoring = false;
let locationMonitorTimer = null;

function toggleLocationMonitoring() {

    const status =
        document.getElementById("monitoringStatus");

    const button =
        document.getElementById("monitoringBtn");

    const batteryStatus =
        document.getElementById("batteryStatus");

    // STOP MONITORING
    if (locationMonitoring) {

        locationMonitoring = false;

        if (locationMonitorTimer) {
            clearInterval(locationMonitorTimer);
            locationMonitorTimer = null;
        }

        if (status) {
            status.textContent =
                "Location monitoring is currently OFF.";
        }

        if (button) {
            button.textContent =
                "▶️ Start Location Monitoring";
        }

        if (batteryStatus) {
            batteryStatus.textContent =
                "🔋 Battery optimization: Standby";
        }

        return;
    }

    // START MONITORING
    if (!navigator.geolocation) {

        if (status) {
            status.textContent =
                "❌ Location services are not supported.";
        }

        return;
    }

    locationMonitoring = true;

    if (status) {
        status.textContent =
            "📍 Battery-optimized monitoring is ON.";
    }

    if (button) {
        button.textContent =
            "⏹️ Stop Location Monitoring";
    }

    if (batteryStatus) {
        batteryStatus.textContent =
            "🔋 Battery optimization: Active | GPS check every 60 seconds";
    }

    // First location check
    monitorUserLocation();

    // Battery-saving periodic check
    locationMonitorTimer =
        setInterval(function () {

            if (locationMonitoring) {
                monitorUserLocation();
            }

        }, 60000);
}

// =====================================
// Monitor User Location
// =====================================

function monitorUserLocation() {

    const status =
        document.getElementById("monitoringStatus");

    const zoneStatus =
        document.getElementById("zoneMonitoringStatus");

    if (!navigator.geolocation) {

        if (status) {
            status.textContent =
                "❌ Location services are not supported.";
        }

        return;
    }

    if (status) {

        status.textContent =
            "📍 Getting your current location...";
    }

    navigator.geolocation.getCurrentPosition(

        function(position) {

            const latitude =
                position.coords.latitude;

            const longitude =
                position.coords.longitude;

            console.log(
                "Background location:",
                latitude,
                longitude
            );

            if (status) {

                status.textContent =
                    "📍 Monitoring ON | Location updated successfully.";
            }

            // =====================================
            // Check GeoTune Zone
            // =====================================

            const detectedZone =
                checkGeoTuneZone(
                    latitude,
                    longitude
                );

            // =====================================
            // Zone Found
            // =====================================

            if (detectedZone) {

                updateBackgroundZoneStatus(
                    true,
                    detectedZone.name
                );

                console.log(
                    "📍 Zone detected:",
                    detectedZone.name
                );

                // Save active zone
                localStorage.setItem(
                    "geoTuneActiveZone",
                    detectedZone.name
                );

                localStorage.setItem(
                    "geoTuneActiveSong",
                    detectedZone.song
                );

                // Automatically select music
                handleDetectedZone(
                    detectedZone.name
                );

            }

            // =====================================
            // No Zone Found
            // =====================================

            else {

                updateBackgroundZoneStatus(
                    false,
                    ""
                );

                handleZoneExit();

                console.log(
                    "📍 No GeoTune zone nearby."
                );
            }
        },

        function(error) {

            console.error(
                "Location monitoring error:",
                error
            );

            if (status) {

                if (error.code === 1) {

                    status.textContent =
                        "❌ Location permission denied.";

                }

                else if (error.code === 2) {

                    status.textContent =
                        "❌ Location unavailable.";

                }

                else if (error.code === 3) {

                    status.textContent =
                        "⚠️ Location request timed out.";

                }

                else {

                    status.textContent =
                        "⚠️ Unable to update location.";
                }
            }

            if (zoneStatus) {

                zoneStatus.textContent =
                    "📍 GeoTune zone: Unable to check.";
            }
        },

       {
    enableHighAccuracy: false,
    timeout: 15000,
    maximumAge: 120000
}
    );
}
// =====================================
// Battery Optimization Status
// =====================================

function updateBatteryStatus() {

    const batteryStatus =
        document.getElementById("batteryStatus");

    if (!batteryStatus) {
        return;
    }

    batteryStatus.textContent =
        "🔋 Battery optimization: Active " +
        "| GPS checks every 60 seconds";
}


// =====================================
// Battery Status on Page Load
// =====================================

document.addEventListener("DOMContentLoaded", function () {

    const batteryStatus =
        document.getElementById("batteryStatus");

    if (batteryStatus) {

        batteryStatus.textContent =
            "🔋 Battery optimization: Standby";
    }

});
// =====================================
// Background Zone Result
// =====================================

function updateBackgroundZoneStatus(matched, zoneName) {

    const zoneStatus =
        document.getElementById("zoneMonitoringStatus");

    if (!zoneStatus) {
        return;
    }

    if (matched) {

        zoneStatus.textContent =
            "📍 GeoTune zone detected: " + zoneName;

    } else {

        zoneStatus.textContent =
            "📍 No GeoTune zone nearby.";
    }
}
// =====================================
// Update Background Zone Status
// =====================================

function updateBackgroundZoneStatus(matched, zoneName) {

    const zoneStatus =
        document.getElementById("zoneMonitoringStatus");

    if (!zoneStatus) {
        return;
    }

    if (matched) {

        zoneStatus.textContent =
            "📍 GeoTune zone detected: " + zoneName;

    } else {

        zoneStatus.textContent =
            "📍 No GeoTune zone nearby.";
    }
}
// =====================================
// Automatic Music for Detected Zone
// =====================================

function playMusicForDetectedZone(zoneName) {

    if (!zoneName) {
        return;
    }

    const zone = zoneName.toLowerCase();

    if (zone.includes("gym")) {

        playSong(
            "Gym Workout Song",
            "GeoTune Zone Playlist",
            "music/gym_song.mp3"
        );

        console.log("Gym zone detected - Gym music started.");

    }

    else if (zone.includes("study")) {

        playSong(
            "Study Focus",
            "GeoTune Zone Playlist",
            "music/study_song.mp3"
        );

        console.log("Study zone detected - Study music started.");

    }

    else if (zone.includes("home")) {

        playSong(
            "Relaxing Music",
            "GeoTune Zone Playlist",
            "music/relax_song.mp3"
        );

        console.log("Home zone detected - Relaxing music started.");
    }
}
// =====================================
// Connect Zone Detection to Music
// =====================================

function handleDetectedZone(zoneName) {

    if (!zoneName) {
        return;
    }

    console.log(
        "GeoTune detected zone:",
        zoneName
    );

    playMusicForDetectedZone(zoneName);
}
// =====================================
// FINAL CURRENT LOCATION DETECTION
// =====================================

// =====================================
// GPS → Django Backend → Zone Music
// =====================================

function detectLocation() {

    const status =
        document.getElementById("locationStatus");

    if (!status) {
        return;
    }

    status.innerHTML =
        "📍 Detecting your current location...";

    if (!navigator.geolocation) {

        status.innerHTML =
            "❌ Geolocation is not supported by this browser.";

        return;
    }

    navigator.geolocation.getCurrentPosition(

        function(position) {

            const latitude =
                position.coords.latitude;

            const longitude =
                position.coords.longitude;

            console.log(
                "GPS Location:",
                latitude,
                longitude
            );

            status.innerHTML = `
                📍 <strong>Location detected</strong><br>
                Latitude: ${latitude}<br>
                Longitude: ${longitude}<br>
                🔄 Checking GeoTune zone...
            `;

            const backendURL =
                "http://127.0.0.1:8000/api/check-location/?" +
                "latitude=" +
                encodeURIComponent(latitude) +
                "&longitude=" +
                encodeURIComponent(longitude);

            fetch(backendURL)

                .then(function(response) {

                    if (!response.ok) {

                        throw new Error(
                            "Backend status: " +
                            response.status
                        );
                    }

                    return response.json();
                })

                .then(function(data) {

                    console.log(
                        "Django response:",
                        data
                    );

                    // =====================================
                    // Zone Detected
                    // =====================================

                    if (data.matched) {

                        status.innerHTML = `
                            📍 <strong>GeoTune Zone Detected!</strong><br>
                            Zone: ${data.zone}<br>
                            Distance: ${data.distance} meters<br><br>
                            🎵 Music selected automatically.
                        `;

                        // Connect Django zone to music
                        handleDetectedZone(
                            data.zone
                        );

                        // Save active zone
                        localStorage.setItem(
                            "geoTuneActiveZone",
                            data.zone
                        );

                    }

                    // =====================================
                    // No Zone
                    // =====================================

                    else {

                        status.innerHTML = `
                            📍 <strong>Location detected</strong><br>
                            Latitude: ${latitude}<br>
                            Longitude: ${longitude}<br><br>
                            📍 No GeoTune zone found nearby.
                        `;

                        handleZoneExit();
                    }

                })

                .catch(function(error) {

                    console.error(
                        "Django connection error:",
                        error
                    );

                    status.innerHTML = `
                        📍 <strong>Location detected</strong><br>
                        Latitude: ${latitude}<br>
                        Longitude: ${longitude}<br><br>
                        ⚠️ Could not connect to GeoTune backend.
                    `;
                });
        },

        function(error) {

            console.error(
                "GPS Error:",
                error
            );

            if (error.code === 1) {

                status.innerHTML =
                    "❌ Location permission denied.";

            }

            else if (error.code === 2) {

                status.innerHTML =
                    "❌ Location unavailable.";

            }

            else if (error.code === 3) {

                status.innerHTML =
                    "⚠️ Location request timed out.";

            }

            else {

                status.innerHTML =
                    "❌ Could not detect your location.";
            }
        },

        {
            enableHighAccuracy: true,
            timeout: 20000,
            maximumAge: 0
        }
    );
}
// =====================================
// Automatic Weather Music Recommendation
// =====================================

function getWeatherMusicRecommendation(weather) {

    let songFile = "";
    let songTitle = "";

    if (weather === "Rainy") {

        songFile = "music/relax_song.mp3";
        songTitle = "Rainy Day Relaxing Music";

    }

    else if (weather === "Clear") {

        songFile = "music/driving_song.mp3";
        songTitle = "Sunny Travel Music";

    }

    else if (weather === "Cloudy") {

        songFile = "music/relax_song.mp3";
        songTitle = "Cloudy Day Music";

    }

    else if (weather === "Thunderstorm") {

        songFile = "music/relax_song.mp3";
        songTitle = "Calm Storm Music";

    }

    if (songFile !== "") {

        const recommendation =
            document.getElementById("recommendation");

        if (recommendation) {

            recommendation.textContent =
                "🌦️ Weather-based recommendation: " +
                songTitle;
        }

        console.log(
            "Weather music recommendation:",
            songTitle
        );
    }
}
// =====================================
// Connect Weather Detection to Music
// =====================================

document.addEventListener("DOMContentLoaded", function () {

    const weatherStatus =
        document.getElementById("weatherStatus");

    if (!weatherStatus) {
        return;
    }

    const weatherObserver =
        new MutationObserver(function () {

            const weather =
                weatherStatus.textContent.trim();

            if (
                weather === "Rainy" ||
                weather === "Clear" ||
                weather === "Cloudy" ||
                weather === "Thunderstorm"
            ) {

                getWeatherMusicRecommendation(
                    weather
                );
            }

        });

    weatherObserver.observe(
        weatherStatus,
        {
            childList: true,
            characterData: true,
            subtree: true
        }
    );

});
// =====================================
// Play Weather-Based Music
// =====================================

function playWeatherRecommendation() {

    let songFile = "";
    let songTitle = "";

    if (currentWeather === "Rainy") {

        songFile = "music/relax_song.mp3";
        songTitle = "Rainy Day Relaxing Music";

    }

    else if (currentWeather === "Clear") {

        songFile = "music/driving_song.mp3";
        songTitle = "Sunny Travel Music";

    }

    else if (currentWeather === "Cloudy") {

        songFile = "music/relax_song.mp3";
        songTitle = "Cloudy Day Music";

    }

    else if (currentWeather === "Thunderstorm") {

        songFile = "music/relax_song.mp3";
        songTitle = "Calm Storm Music";

    }

    else {

        alert("Please detect the weather first.");
        return;
    }

    playSong(
        songTitle,
        "GeoTune Weather Playlist",
        songFile
    );

    console.log(
        "Weather music started:",
        songTitle
    );
}
// =====================================
// Automatic Smart Music Selection
// Weather + Mood
// =====================================

function autoSmartMusicSelection() {

    if (currentWeather === "" || selectedMood === "") {
        return;
    }

    let songFile = "";
    let songTitle = "";

    // Rainy + Relaxed/Sleepy
    if (
        currentWeather === "Rainy" &&
        (selectedMood === "relaxed" ||
         selectedMood === "sleepy")
    ) {
        songFile = "music/relax_song.mp3";
        songTitle = "Rainy Relaxing Music";
    }

    // Clear + Energetic
    else if (
        currentWeather === "Clear" &&
        selectedMood === "energetic"
    ) {
        songFile = "music/gym_song.mp3";
        songTitle = "Sunny Workout Music";
    }

    // Clear + Happy
    else if (
        currentWeather === "Clear" &&
        selectedMood === "happy"
    ) {
        songFile = "music/driving_song.mp3";
        songTitle = "Happy Travel Music";
    }

    // Any weather + Focus
    else if (selectedMood === "focus") {
        songFile = "music/study_song.mp3";
        songTitle = "Focus Study Music";
    }

    // Sad mood
    else if (selectedMood === "sad") {
        songFile = "music/relax_song.mp3";
        songTitle = "Calm Music";
    }

    // Sleepy mood
    else if (selectedMood === "sleepy") {
        songFile = "music/relax_song.mp3";
        songTitle = "Sleep Music";
    }

    if (songFile !== "") {

        const recommendation =
            document.getElementById("recommendation");

        if (recommendation) {
            recommendation.textContent =
                "🎧 Automatic recommendation: " +
                songTitle;
        }

        console.log(
            "GeoTune automatic recommendation:",
            songTitle
        );
    }
}
// =====================================
// Time-Based Music Recommendation
// =====================================

function getTimeBasedRecommendation() {

    const hour = new Date().getHours();

    let message = "";

    if (hour >= 5 && hour < 12) {
        message = "🌅 Good Morning - Energetic music recommended";
    }

    else if (hour >= 12 && hour < 17) {
        message = "☀️ Afternoon - Focus music recommended";
    }

    else if (hour >= 17 && hour < 21) {
        message = "🌆 Evening - Relaxing music recommended";
    }

    else {
        message = "🌙 Night - Calm and peaceful music recommended";
    }

    const recommendation =
        document.getElementById("recommendation");

    if (recommendation) {
        recommendation.textContent = message;
    }

    console.log(
        "GeoTune time recommendation:",
        message
    );
}
document.addEventListener("DOMContentLoaded", function () {

    getTimeBasedRecommendation();

});
// =====================================
// Day-Based Music Recommendation
// =====================================

function getDayBasedRecommendation() {

    const day = new Date().getDay();

    let message = "";

    if (day === 0 || day === 6) {
        message = "🎉 Weekend - Relaxing and enjoyable music recommended";
    }
    else if (day === 1) {
        message = "💪 Monday - Energetic music recommended";
    }
    else {
        message = "🎵 Weekday - Music based on your activity recommended";
    }

    console.log(
        "GeoTune day recommendation:",
        message
    );
}
// =====================================
// Smart Context Summary
// =====================================

function updateContextSummary() {

    const summary =
        document.getElementById("contextSummary");

    if (!summary) {
        return;
    }

    const weather =
        currentWeather || "Not detected";

    const mood =
        selectedMood || "Not selected";

    const hour =
        new Date().getHours();

    let timePeriod = "";

    if (hour >= 5 && hour < 12) {
        timePeriod = "Morning";
    }
    else if (hour >= 12 && hour < 17) {
        timePeriod = "Afternoon";
    }
    else if (hour >= 17 && hour < 21) {
        timePeriod = "Evening";
    }
    else {
        timePeriod = "Night";
    }

    summary.textContent =
        "📊 Weather: " + weather +
        " | 😊 Mood: " + mood +
        " | ⏰ Time: " + timePeriod;
}
setInterval(function () {

    updateContextSummary();

}, 5000);
// =====================================
// Background Zone Status
// =====================================

function updateBackgroundZoneStatus(isMatched, zoneName) {

    const zoneStatus =
        document.getElementById("zoneMonitoringStatus");

    if (!zoneStatus) {
        return;
    }

    if (isMatched) {

        zoneStatus.textContent =
            "📍 GeoTune zone detected: " + zoneName;

        console.log(
            "GeoTune zone detected:",
            zoneName
        );

    } else {

        zoneStatus.textContent =
            "📍 No GeoTune zone nearby.";

        console.log(
            "No GeoTune zone nearby."
        );
    }
}
// =====================================
// Automatic Zone Exit Detection
// =====================================

function handleZoneExit() {

    const musicPlayer =
        document.getElementById("musicPlayer");

    const zoneStatus =
        document.getElementById("zoneMonitoringStatus");

    if (musicPlayer) {

        musicPlayer.pause();

        musicPlayer.currentTime = 0;
    }
    lastDetectedZone = "";

    localStorage.removeItem("geoTuneActiveZone");
    localStorage.removeItem("geoTuneActiveSong");
    localStorage.removeItem("geoTuneActiveMusic");
    localStorage.removeItem("geoTunePlayingZone");

    if (zoneStatus) {

        zoneStatus.textContent =
            "📍 You left the GeoTune zone. Music paused.";
    }

    console.log(
        "GeoTune zone exited - music paused."
    );
}
// =====================================
// Prevent Repeated Zone Music Restart
// =====================================

let lastDetectedZone = "";

// =====================================
// Handle Detected Zone
// Alert → Automatic Music Change
// =====================================

function handleDetectedZone(zoneName) {

    if (!zoneName) {
        return;
    }

    const lastPlayedZone =
        localStorage.getItem("geoTunePlayingZone");


    // =====================================
    // Same zone - do nothing
    // =====================================

    if (lastPlayedZone === zoneName) {

        console.log(
            "📍 Still inside " + zoneName + " zone."
        );

        return;
    }


    // =====================================
    // New zone detected
    // =====================================

    console.log(
        "🚩 Entered GeoTune zone:",
        zoneName
    );


    // =====================================
    // First show alert
    // =====================================

    alert(
        "📍 " +
        zoneName +
        " Zone Detected!\n\n" +
        "🎵 GeoTune will now change the music automatically."
    );


    // =====================================
    // Change music after alert
    // =====================================

    playMusicForDetectedZone(
        zoneName
    );


    // =====================================
    // Remember current zone
    // =====================================

    localStorage.setItem(
        "geoTunePlayingZone",
        zoneName
    );


    lastDetectedZone =
        zoneName;
}

async function searchYTMusic() {
    const searchInput = document.getElementById("ytMusicSearch");
    const resultsDiv = document.getElementById("ytMusicResults");
    const status = document.getElementById("ytMusicStatus");

    const query = searchInput.value.trim();

    if (!query) {
        status.textContent = "Please enter a song name.";
        return;
    }

    status.textContent = "Searching songs...";
    resultsDiv.innerHTML = "";

    try {
        const response = await fetch(
            `http://127.0.0.1:8000/api/ytmusic-search/?q=${encodeURIComponent(query)}`
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Unable to search songs.");
        }

        if (data.songs.length === 0) {
            status.textContent = "No songs found.";
            return;
        }

        status.textContent = `${data.songs.length} songs found.`;

        data.songs.forEach(song => {
            const songCard = document.createElement("div");
            songCard.className = "ytmusic-song-card";

            const image = document.createElement("img");
            image.src = song.thumbnail || "";
            image.alt = song.title;
            image.width = 100;

            const details = document.createElement("div");

            const title = document.createElement("h3");
            title.textContent = song.title;

            const artist = document.createElement("p");
            artist.textContent = song.artist;

            const link = document.createElement("a");
            link.href = song.youtube_music_url;
            link.textContent = "Open in YT Music";
            link.target = "_blank";
            link.rel = "noopener noreferrer";

            details.append(title, artist, link);
            songCard.append(image, details);

            resultsDiv.appendChild(songCard);
        });

    } catch (error) {
        console.error(error);
        status.textContent = "Error: " + error.message;
    }
}
