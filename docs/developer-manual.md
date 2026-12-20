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

### POST /api/places 

Saves a location to the Supabase database along with its weekly busyness forecast retrieved from the BestTime API. 

#### Request Body

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `osm_id` | String | Yes | Combined OpenStreetMap object type and ID. |
| `name` | String | Yes | Name of the location. |
| `address` | String | Yes | Full address of the location. |
| `lat` | Number | Yes | Latitude of the location. |
| `lon` | Number | Yes | Longitude of the location. |
| `list_name` | String | No | Name of the list the place belongs to. |

#### Example Request 

 ```http
 POST api/places
 Content-Type: application/json
 ```

```json 
{
  "osm_id": "way-23408799",
  "name": "Theodore R. McKeldin Library",
  "address": "Theodore R. McKeldin Library, 7649, Library Lane, College Park, Prince George's County, Maryland, 20742, United States",
  "lat": 38.9859452,
  "lon": -76.9451093,
  "list_name": "study spots"
}
``` 
#### Example Response 

Status: `201 Created`

```json
{
    "id": 1,
    "osm_id": "way-23408799",
    "venue_id": "ven_3489325932853963985728953893a35783593",
    "name": "Theodore R. McKeldin Library",
    "address": "Theodore R. McKeldin Library, 7649, Library Lane, College Park, Prince George's County, Marlyand, 20742, United States",
    "lat": "38.9859452",
    "lon": "-76.9451093",
    "list_name": "study spots",
    "created_at": "2026-12-20 20:55:51.376178+00",
    "forecast":  [
    {
      "day_raw": [0, 0, 25, 35, 50, "... 24 values total"],
      "day_info": {
        "day_int": 0,
        "day_text": "Monday",
        "venue_open": 8,
        "venue_closed": 23,
        "...": "..."
      }
    },
    "... 7 days total"
  ]
}
```

*Response shortened for readability.*

- `forecast` is the `analysis` array from BestTime's forecast response,
  stored as-is: one object per day (7 total).
- `forecast[n].day_info.day_int`: 0 = Monday, 6 = Sunday
  (note: differs from JavaScript's `getDay()`, where 0 = Sunday).
- `forecast[n].day_raw`: 24 hourly busyness values (0–100),
  **starting at 6 AM**. Index 0 = 6 AM, index 18 = midnight.

### GET /api/places

Retrieves all saved locations from the Supabase database along with
their predicted busyness for the current hour. Returns locations
sorted from quietest to busiest.

#### Query Parameters

None.

#### Example Request

```http
GET /api/places
```

#### Example Response

Status: `200 OK`

```json
[
    {
        "id": 1,
        "name": "Theodore R. McKeldin Library",
        "address": "Theodore R. McKeldin Library, 7649, Library Lane, College Park, Prince George's County, Maryland, 20742, United States",
        "lat": "38.9859452",
        "lon": "-76.9451093",
        "list_name": "study spots",
        "busyness": 25
    }
]
```

- `busyness` is the predicted busyness for the current hour
  on a scale of 0–100.
- The `getBestTimeSlot()` helper converts the current Eastern
  time into BestTime's day and hour indexes.
- Missing busyness data is returned as `null` and sorted last.
- The full weekly forecast is not included in the response.
- No additional BestTime API credits are used because the
  forecast is retrieved from the database.

#### Error Responses

| Status Code | Description |
|-------------|-------------|
| 500 | Could not load saved places. |
| 500 | Internal server error. |

#### Database

- Provider: Supabase
- Table: `places`


### DELETE /api/places/:id

Removes a saved location and its stored forecast from the
Supabase database using its unique database ID.

#### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | Number | Yes | Positive integer representing the database ID of the saved place. |

#### Example Request

```http
DELETE /api/places/2
```

#### Example Response

Status: `200 OK`

```json
{
    "message": "Place deleted successfully."
}
```

#### Error Responses

| Status Code | Description |
|-------------|-------------|
| 400 | Invalid place id. |
| 404 | Place not found. |
| 500 | Could not delete place, or Internal server error.. |


#### Database

- Provider: Supabase
- Table: `places`

## Tests

This project has no automated tests. Endpoints are tested manually by starting the server (`npm start`) and opening the following URLs in a browser at `http://localhost:3000`.

## Known Bugs

## Roadmap