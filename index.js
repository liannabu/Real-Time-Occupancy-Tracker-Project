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

app.post('/api/places', async (req, res) => {
  const { osm_id, name, address, lat, lon, list_name } = req.body;

  if (!osm_id || !name || !address || typeof lat !== 'number' || typeof lon !== 'number') {
    return res.status(400).json({ message: 'Missing or invalid place data.' });
  }

  try {
    const { data: existing, error: lookupError } = await supabase
    .from('places')
    .select('id')
    .eq('osm_id', osm_id)
    .maybeSingle();

    if (lookupError) {
      console.log(`Lookup error: ${JSON.stringify(lookupError)}`);
      return res.status(500).json({ message: 'Database error.'});
    }

    if (existing) {
      return res.status(409).json({ message: 'This place is already saved.' });
    }

    const params = new URLSearchParams ({
      api_key_private: process.env.BESTTIME_API_KEY,
      venue_name: name, 
      venue_address: address,
    });

    const response = await fetch(`https://besttime.app/api/v1/forecasts?${params}`, {
      method: 'POST',
      signal: AbortSignal.timeout(30000),
    });

    const forecastData = await response.json();

    if (!response.ok || forecastData.status !== 'OK') {
      return res.status(422).json({
        message: 'No busyness data is available for this place.',
      });
    }

    const { data,error } = await supabase.from('places')
    .insert({
      osm_id,
      name,
      address,
      lat,
      lon,
      list_name,
      venue_id: forecastData.venue_info.venue_id,
      forecast: forecastData.analysis,
    })
    .select()
    .single();

    if (error) {
      console.log(`Insert error: ${JSON.stringify(error)}`);
      return res.status(500).json({ message: 'Could not save this place.' });
    }

    res.status(201).json(data);
  } catch (error) {
    console.log(`Save place error: ${error}`);
    return res.status(500).json({ message: 'Internal server error.'});
  }
});

function getBestTimeSlot() {
  const eastern = new Date(
    new Date().toLocaleString('en-US', {timeZone: 'America/New_York'})
  );

  const hour = eastern.getHours();
  const jsDay = eastern.getDay();

  const hourIndex = (hour + 18) % 24;
  let dayInt = (jsDay + 6) % 7;

  if (hour < 6) {
    dayInt = (dayInt + 6) % 7;
  }

  return {dayInt, hourIndex};
}

app.get('/api/places', async (req, res) => {
  try {
    const {data, error} = await supabase.from('places').select();

    if (error) {
      console.log(`Places error: ${JSON.stringify(error)}`);
      return res.status(500).json({ message: 'Could not load saved places.'});
    }

    const {dayInt, hourIndex} = getBestTimeSlot();
    

    const places = data.map((place) => {
      const day = place.forecast?.find(
        (day) => day.day_info.day_int === dayInt
      );

      const busyness = day?.day_raw?.[hourIndex] ?? null;

      return {
        id: place.id,
        name: place.name,
        address: place.address,
        lat: place.lat,
        lon: place.lon,
        list_name: place.list_name,
        busyness,
      };
    });

    places.sort((a, b) =>
    (a.busyness ?? Infinity) - (b.busyness ?? Infinity)
  );

  res.json(places);
  }
  catch (error) {
    console.log(`Places error: ${error}`);
    return res.status(500).json({ message: 'Internal server error.' });
  }
});

app.delete('/api/places/:id', async (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isSafeInteger(id) || id <= 0) {
    return res.status(400).json({ message: 'Invalid place id.'});
  }

  try {
    const {data,error} = await supabase
    .from('places')
    .delete()
    .eq('id', id)
    .select();

    if (error) {
      console.log(`Delete error: ${JSON.stringify(error)}`);
      return res.status(500).json({ message: 'Could not delete place.'});
    }

    if (data.length===0) {
      return res.status(404).json({ message: 'Place not found.'});
    }

    return res.status(200).json({
      message: 'Place deleted successfully.'
    });
  } catch (error) {
    console.log(`Delete place error: ${error}`);
    return res.status(500).json({ message: 'Internal server error.'});
  }
});