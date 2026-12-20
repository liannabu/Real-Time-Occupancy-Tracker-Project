const express = require('express');
const supabaseClient = require('@supabase/supabase-js');

const dotenv = require('dotenv');

const app = express();
const port = 3000;
dotenv.config();

app.use(express.json());
app.use(express.static(__dirname + '/public'));

// Initialize Supabase Client
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;
const supabase = supabaseClient.createClient(supabaseUrl, supabaseKey);

app.listen(port, () => {
  console.log(`App is available on port: ${port}`);
});

app.get('/api/health', (req, res) => {
  res.json({ ok: true });
});

//Nominatim search endpoint
app.get('/api/search', async (req, res) => {
  const query = typeof req.query.q === 'string' ? req.query.q.trim() : '';

  if (!query) {
    return res.status(400).json({ message: 'Please provide a search term.' });
  }

  try {
    const params = new URLSearchParams({
      q: query,
      format: 'jsonv2',
      limit: 5,
    });
    const url = `https://nominatim.openstreetmap.org/search?${params}`;

    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Real Time Occupancy Tracker (liannabu@terpmail.umd.edu)',
      },
    });
    
    console.log('3. Nominatim responded:', response.status);

    if (!response.ok) {
      return res.status(502).json({ message: 'Nominatim search failed.'});
    }

    const results = await response.json();

    const places = results.map((place) => ({
      osm_id: `${place.osm_type}-${place.osm_id}`,
      name: place.name,
      address: place.display_name,
      lat: parseFloat(place.lat),
      lon: parseFloat(place.lon),
    }));

    res.json(places);
  } catch (error) {
    console.log(`Search error: ${error}`);
    return res.status(500).json({ message: 'Internal server error.'});
  }
  
});

//OpenMeteo weather route
app.get('/api/weather', async (req,res) => {
  const lat = parseFloat(req.query.lat);
  const lon = parseFloat(req.query.lon);

  if(isNaN(lat) || isNaN(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
      return res.status(400).json({
        message: 'Please provide valid latitude and longitude values.'
      });
  }

  try {
    const params = new URLSearchParams({
      latitude: lat,
      longitude: lon, 
      current: 'temperature_2m,precipitation',
      temperature_unit: 'fahrenheit',
      precipitation_unit: 'inch',
    });

    const url = `https://api.open-meteo.com/v1/forecast?${params}`;

    const response = await fetch(url, {
      signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) {
      return res.status(502).json({
        message: 'Open-Meteo weather request failed.'
      });
    }

    const results = await response.json();

    const weather = {
      temperature: results.current.temperature_2m,
      precipitation: results.current.precipitation,
      temperature_unit: results.current_units.temperature_2m,
      precipitation_unit: results.current_units.precipitation,
    };

    res.json(weather);
  } catch (error) {
    console.log(`Weather error: ${error}`);
    return res.status(500).json({
      message: 'Internal server error.'
    });
  }
})