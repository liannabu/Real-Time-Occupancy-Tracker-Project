# Developer Manual 

## API Endpoints

The backend uses Express.js to handle API requests. It communicates with Nominatim for location searches and Open-Meteo for current weather information.

### GET/api/search

Searches for a location using the Nominatim OpenStreetMap API. Returns up to five matching locations.

#### Query Parameters

| Parameter | Type | Required | Description | 
|-----------|------|----------|-------------|
|`q` |       String| Yes      | The name or address of a location to search for. | 

#### Example Request 

```http
GET /api/search?q=College%20Park
```

#### Example Response 

Status: `200 OK`

```json
[
    {
        "osm_id": "node-123456",
        "name": "College Park",
        "address": "College Park, Maryland, United States",
        "lat": 38.98,
        "lon": -76.94
    }
]
```

#### Error Responses

| Status Code | Description | 
|-------------|-------------|
|400| The search term is missing or invalid.|
|502| The Nominatim API returned an unsuccessful response.|
|500|An unexpected server error has occurred.|

#### External API 

-API: Nominatim OpenStreetMap
-Endpoint: `https://nominatim.openstreetmap.org/search`
-Documentation: https://nominatim.org/release-docs/latest/api/Search/

### GET /api/weather

Retrieves the current temperature and precipitation for a location using its latitude and longitude through the Open-Meteo API.

#### Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
|`lat`| Number | Yes | Latitude between -90 and 90.|
|`lon`| Number | Yes | Longitude between -180 and 180.|

#### Example Request

```http
GET /api/weather?lat=38.9859&lon=-76.9451
```
#### Example Response 

```json
{
    "temperature":47.3,
    "precipitation":0,
    "temperature_unit":"°F",
    "precipitation_unit":"inch"
}
```

#### Error Responses

| Status Code | Description | 
|-------------|-------------|
|400| Please provide valid latitude and longitude values.|
|502| Open-Meteo weather request failed.|
|500| Internal server error.|

#### External API 

-API: Open-Meteo 
-Endpoint: `https://api.open-meteo.com/v1/forecast`
-Documentation: https://open-meteo.com/en/docs 

## Tests

This project has no automated tests. Endpoints are tested manually by starting the server (`npm start`) and opening the following URLs in a browser at `http://localhost:3000`.

## Known Bugs

## Roadmap