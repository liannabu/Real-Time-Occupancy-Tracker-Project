const searchForm = document.getElementById('search-form');
const searchInput = document.getElementById('search-input');
const searchResults =  document.getElementById('search-results');
const placesList = document.getElementById('places-list');
const weatherBox = document.getElementById('weather');

const map = L.map('map').setView([38.9869, -76.9426], 13); // College Park

L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 19,
  attribution: '&copy; OpenStreetMap contributors',
}).addTo(map);

const markerLayer = L.layerGroup().addTo(map);

function busynessLevel(busyness) {
    if (busyness == null) {
        return {label: 'No data', className: ''};
    }

    if (busyness === 0) {
        return {label: 'Possibly closed', className: 'possiblyClosed'};
    }

    if (busyness < 40) {
        return {label: 'Quiet', className: 'quiet'};
    }

    if (busyness < 70) {
        return {label: 'Moderate', className: 'moderate'};
    }

    return {label: 'Busy', className: 'busy'};
}

function busynessColor(className) {
    if (className === 'possiblyClosed') {
        return '#9db6ec';
    } else if (className === 'quiet') {
        return '#7adba0';
    } else if (className === 'moderate') {
        return '#e1c485';
    } else if (className === 'busy') {
        return '#de8080';
    } else {
        return '#808080';
    }
}

       
function updateMap(places) {
    markerLayer.clearLayers();

    if (places.length === 0) return; 

    const coords = [];

    places.forEach((place, index) => {
        const level = busynessLevel(place.busyness);
        const color = busynessColor(level.className);

        const lat = Number(place.lat);
        const lon = Number(place.lon);

        const popup = document.createElement('div');
        popup.textContent = `${index +1}. ${place.name} - ${level.label}`;

        L.circleMarker([lat, lon], {
            radius:10,
            color: color,
            fillColor: color, 
            fillOpacity: 0.8
        })
            .bindPopup(popup)
            .addTo(markerLayer);

        coords.push([lat,lon]);
    });

    map.fitBounds(coords, {
        padding: [30,30],
        maxZoom: 16
    });
}  

let chart = null;

function updateChart(places) {
    const canvas = document.getElementById('busyness-chart');

    if (chart) {
        chart.destroy();
        chart = null;
    }

    if (places.length === 0) return;

    const labels = places.map(place => place.name);
    const values = places.map(place => place.busyness);
    const colors = places.map(place =>
        busynessColor(busynessLevel(place.busyness).className)
    );

    chart = new Chart(canvas, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Predicted busyness right now (%)',
                data: values,
                backgroundColor: colors,
            }],
        },
        options: {
            scales: {
                y: {min: 0, max: 100},
            },
        plugins: {
            legend: {display: false },
        },
    },
    });
}

async function readError(response) {
    try {
        const body = await response.json();
        return body.message || 'Something went wrong.';
    } catch {
        return 'Something went wrong.';
    }
}

searchForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    const query = searchInput.value.trim();
    if (!query) return;

    try {
        const response = await fetch(
            `/api/search?q=${encodeURIComponent(query)}`
        );

        if (!response.ok) {
            alert(await readError(response));
            return;
        }

        const results = await response.json();
        searchResults.innerHTML = '';

        if (results.length === 0) {
            searchResults.textContent = 'No matches found.';
            return;
        }

        results.forEach((place) => {
            const li = document.createElement('li');

            const name = document.createElement('strong');
            name.textContent = place.name || place.address;

            const address = document.createElement('div');
            address.textContent = place.address;

            const saveButton = document.createElement('button');
            saveButton.textContent = 'Save';
            saveButton.addEventListener('click', () => savePlace(place));

            li.append(name, address, saveButton);
            searchResults.appendChild(li);
        });
    } catch (error) {
        console.error(error);
        alert('Could not complete the search.');
    }
});

async function savePlace(place) {
    try {
        const response = await fetch('/api/places', {
            method: 'POST',
            headers: {'Content-type': 'application/json'},
            body: JSON.stringify({
                ...place,
                name: place.name || place.address
            }),
        });

        if (!response.ok) {
            alert(await readError(response));
            return;
        }

        searchResults.innerHTML = '';
        searchInput.value = '';
        await loadPlaces();
    } catch (error) {
        console.error(error);
        alert('Could not save the place.');
    }
}

async function loadPlaces() {
    try {
        const response = await fetch('/api/places');

        if(!response.ok) {
            placesList.textContent = await readError(response);
            return;
        }

        const places = await response.json();
        placesList.innerHTML = '';

        updateMap(places);
        updateChart(places);

        if (places.length === 0) {
            placesList.textContent = 'No saved places yet.';
            return;
        }

        places.forEach((place, index) => {
            const level = busynessLevel(place.busyness);

            const li = document.createElement('li');

            const title = document.createElement('strong');
            title.textContent = `${index + 1}. ${place.name}`;

            const tag = document.createElement('span');

            if (place.busyness == null) {
                tag.textContent = level.label;
            } else {
                tag.textContent = `${level.label} (${place.busyness}%)`;
            }

            tag.className = level.className;
            tag.style.margin = '0 0.5rem';

            const deleteButton = document.createElement('button');
            deleteButton.textContent = 'Delete';

            deleteButton.addEventListener('click', (event) => {
                event.stopPropagation();
                deletePlace(place.id);
            });

            li.addEventListener('click', () => showWeather(place));

            li.append(title, tag, deleteButton);
            placesList.appendChild(li);
        });


    } catch (error) {
        console.error(error);
        placesList.textContent = 'Could not load saved places.';
    }
}

async function deletePlace(id) {
    if (!confirm('Are you sure you want to delete this place?')) {
        return;
    }

    try {
        const response = await fetch(`/api/places/${id}`, { 
            method: 'DELETE'
        });

        if (!response.ok) {
            alert(await readError(response));
            return;
        }

        weatherBox.textContent = '';
        await loadPlaces();
    } catch (error) {
        console.error(error);
        alert('Could not delete the place.');
    }
}

async function showWeather(place) {
    weatherBox.textContent = 'Loading weather...';

    try {
        const response = await fetch(
            `/api/weather?lat=${place.lat}&lon=${place.lon}`
        );

        if (!response.ok) {
            weatherBox.textContent = await readError(response);
            return;
        }

    const weather = await response.json();

    const name = document.createElement('strong');
    name.textContent = place.name;

    const temperature = document.createElement('div');
    temperature.textContent = 
    `Temperature: ${weather.temperature}${weather.temperature_unit}`;

    const precipitation = document.createElement('div');
    precipitation.textContent =
    `Precipitation: ${weather.precipitation}${weather.precipitation_unit}`;

    weatherBox.innerHTML = '';
    weatherBox.append(name, temperature, precipitation);
} catch (error) {
    console.error(error);
    weatherBox.textContent = 'Could not load weather.';
}
}

loadPlaces();
