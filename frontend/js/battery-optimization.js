// =========================================
// GeoTune Battery Optimized Location
// =========================================

let batteryMonitoring = false;
let batteryMonitoringTimer = null;

// Check location every 5 minutes
const BATTERY_OPTIMIZED_INTERVAL = 5 * 60 * 1000;


// =========================================
// Start / Stop Monitoring
// =========================================

function toggleBatteryOptimizedMonitoring() {

    const status =
        document.getElementById("monitoringStatus");

    const button =
        document.getElementById("monitoringBtn");

    const batteryStatus =
        document.getElementById("batteryStatus");


    // =====================================
    // STOP MONITORING
    // =====================================

    if (batteryMonitoring) {

        batteryMonitoring = false;

        if (batteryMonitoringTimer) {

            clearInterval(
                batteryMonitoringTimer
            );

            batteryMonitoringTimer = null;
        }

        if (status) {

            status.textContent =
                "📍 Location monitoring is currently OFF.";
        }

        if (button) {

            button.textContent =
                "▶️ Start Location Monitoring";
        }

        if (batteryStatus) {

            batteryStatus.textContent =
                "🔋 Battery optimization: Standby";
        }

        console.log(
            "🔋 Battery optimized monitoring stopped."
        );

        return;
    }


    // =====================================
    // CHECK GEOLOCATION SUPPORT
    // =====================================

    if (!navigator.geolocation) {

        if (status) {

            status.textContent =
                "❌ Location services are not supported.";
        }

        return;
    }


    // =====================================
    // START MONITORING
    // =====================================

    batteryMonitoring = true;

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
            "🔋 Battery optimization: Active | GPS check every 5 minutes";
    }

    console.log(
        "🔋 Battery optimized monitoring started."
    );


    // First check immediately
    batteryOptimizedLocationCheck();


    // Repeat every 5 minutes
    batteryMonitoringTimer =
        setInterval(function () {

            if (batteryMonitoring) {

                batteryOptimizedLocationCheck();
            }

        }, BATTERY_OPTIMIZED_INTERVAL);
}


// =========================================
// Battery Optimized Location Check
// =========================================

function batteryOptimizedLocationCheck() {

    const status =
        document.getElementById("monitoringStatus");

    if (!batteryMonitoring) {
        return;
    }

    if (!navigator.geolocation) {
        return;
    }

    if (status) {

        status.textContent =
            "📍 Getting current location...";
    }


    navigator.geolocation.getCurrentPosition(

        function(position) {

            const latitude =
                position.coords.latitude;

            const longitude =
                position.coords.longitude;


            console.log(
                "🔋 Battery optimized GPS:",
                latitude,
                longitude
            );


            if (status) {

                status.textContent =
                    "📍 Location detected. Checking GeoTune backend...";
            }


            // =================================
            // Send GPS to Django Backend
            // =================================

            const apiUrl =
                "http://127.0.0.1:8000/api/check-location/" +
                "?latitude=" + latitude +
                "&longitude=" + longitude;


            fetch(apiUrl)

                .then(function(response) {

                    if (!response.ok) {

                        throw new Error(
                            "Backend returned status " +
                            response.status
                        );
                    }

                    return response.json();
                })


                .then(function(data) {

                    console.log(
                        "🔗 Django location result:",
                        data
                    );


                    // =================================
                    // GEO TUNE ZONE FOUND
                    // =================================

                    if (data.matched === true) {

                        const zoneName =
                            data.zone;


                        if (status) {

                            status.textContent =
                                "📍 GeoTune zone detected: " +
                                zoneName;
                        }


                        // Update zone status
                        if (
                            typeof updateBackgroundZoneStatus ===
                            "function"
                        ) {

                            updateBackgroundZoneStatus(
                                true,
                                zoneName
                            );
                        }


                        // Save active zone
                        localStorage.setItem(
                            "geoTuneActiveZone",
                            zoneName
                        );


                        // Save distance
                        localStorage.setItem(
                            "geoTuneZoneDistance",
                            data.distance
                        );


                        console.log(
                            "📍 Zone:",
                            zoneName
                        );

                        console.log(
                            "📏 Distance:",
                            data.distance,
                            "meters"
                        );


                        // =================================
                        // Play zone music
                        // =================================

                        if (
                            typeof handleDetectedZone ===
                            "function"
                        ) {

                            handleDetectedZone(
                                zoneName
                            );
                        }

                    }


                    // =================================
                    // NO ZONE FOUND
                    // =================================

                    else {

                        if (status) {

                            status.textContent =
                                "📍 Location detected | No GeoTune zone nearby.";
                        }


                        if (
                            typeof updateBackgroundZoneStatus ===
                            "function"
                        ) {

                            updateBackgroundZoneStatus(
                                false,
                                ""
                            );
                        }


                        if (
                            typeof handleZoneExit ===
                            "function"
                        ) {

                            handleZoneExit();
                        }


                        localStorage.removeItem(
                            "geoTuneActiveZone"
                        );

                        localStorage.removeItem(
                            "geoTuneZoneDistance"
                        );


                        console.log(
                            "📍 No GeoTune zone nearby."
                        );
                    }

                })


                // =================================
                // BACKEND ERROR
                // =================================

                .catch(function(error) {

                    console.error(
                        "❌ Django backend error:",
                        error
                    );


                    if (status) {

                        status.textContent =
                            "⚠️ Could not connect to GeoTune backend.";
                    }
                });

        },


        // =====================================
        // GPS ERROR
        // =====================================

        function(error) {

            console.error(
                "🔋 Battery optimized GPS error:",
                error
            );


            if (!status) {
                return;
            }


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
        },


        // =====================================
        // BATTERY OPTIMIZATION SETTINGS
        // =====================================

        {
            // Lower battery usage
            enableHighAccuracy: false,

            // Maximum time to wait
            timeout: 15000,

            // Allow cached location for 5 minutes
            maximumAge: 300000
        }
    );
}