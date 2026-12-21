# Developer Manual 

## System Overview

### Architecture 

Occupancy Tracker is a full-stack web application that allows users to search for locations, save them, and compare their predicted busyness and current weather conditions. 

The front end is built using HTML, CSS, and JavaScript. The back end uses Node.js and Express.js to handle API requests, communicate with external APIs, and interact with the Supabase database.

The front end communicates with the Express backend rather than directly accessing the external APIs that require private API keys. API keys are stored server side using environment variables. 

## Installation

### Prerequisites

Before installing the application, make sure the following are available: 
-Node.js
<br>
-npm
<br>
-Git
<br>
-A Supabase account and project
<br>
-A BestTime account with a private API key and available credits. 

### 1. Clone the Repository

Clone the GitHub repository and navigate into the project directory.

```bash
git clone https://github.com/liannabu/Real-Time-Occupancy-Tracker-Project
cd Real-Time-Occupancy-Tracker-Project
```

### 2. Install Dependencies

Run the following command from the root of the project: 

```bash
npm install
```
This installs the dependencies listed in `package.json`, including Express.js, the Supabase client, dotenv, and nodemon.

### 3. Configure Environment Variables 

Create a file named `.env` in the root directory of the project. 

Add the following environment variables: 

```env
SUPABASE_URL=your_supabase_project_url
SUPABASE_KEY=your_supabase_secret_key
BESTTIME_API_KEY=your_besttime_private_api_key
```
Replace the placeholder values with the credential assocaited with your accounts. 

The `.env` file contains sensitive credentials and must not be committed to GitHub, so make sure `.env` is included in the `.gitignore` file. 

### 4. Set up the Database

1. Log in to Supabase.
2. Create a new project or open an existing one.
3. Navigate to the SQL Editor.
4. Open the `db/schema.sql` file from the repository.
5. Copy its contents into the Supabase SQL Editor.
6. Run the SQL statements to create the `places` table.
7. Verify that the table exists in the Supabase Table Editor.

## Running the App

### Running Locally

After installing the dependencies and configuring the environment variables, start the application by running: 

```bash
npm start
```

The start script uses nodemon, which automatically restarts the Express server when relevant project files are modified.

Once the server is running, open the following URL in a browser: 

http://localhost:3000 

The application can now be used to search for locations, save places, view busyness forecasts, and retrieve weather information.

To stop the server, press `Ctrl+C` in the terminal. 

Importing your GitHub repository to Vercel will enable you to automatically deploy your code to the web application. 

## API Endpoints

The backend uses Express.js to handle API requests. It communicates with Nominatim for location searches and Open-Meteo for current weather information.


### GET /api/health

Checks whether the Express server is running and responding to requests.

#### Example Request

```http
GET /api/health
```

#### Example Response

Status: `200 OK`

```
{ "ok": "true }
```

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

Saves a location to the Supabase database along with its weekly busyness forecast retrieved from the BestTime API. Before requesting a forecast, the back end checks whether the location is already saved using its `osm_id`. This prevents duplicate entries and unnecessary use of BestTime API credits.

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
| 400 | Required fields are missing or invalid.|
| 409 | The location is already saved.|
| 422 | No busyness data is available for this place, or BestTime returned an unsuccessful forecast response. | 
| 500 | Could not load saved places or an unexpected server error occurred. |

#### External API 

- API: BestTime
- Method: POST
- Endpoint: `https://besttime.app/api/v1/forecasts`
- Documentation: https://documentation.besttime.app/ 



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

## Known Bugs/Limitations 

- All visitors currently share one list of saved places, there are no user accounts currently. 
- Visitors can add or delete locations from the shared list.
- BestTime does not provide busyness forecasts for every location, and some locations returned by Nominatim cannot be saved. 
- Busyness values are predictions rather than live occupancy measurements.
- Weekly forecasts are stored when a location is saved and are not automatically updated.
- Although the database supports a `list_name` field, the front end does not currently allow users to create or switch between separate lists.
- The project currently relies on manual local testing. 


## Roadmap

- Add user accounts (e.g Supabase Auth) so each user has a private list.
- Add capability for separate lists per user for specific purposes between lists "study spots, grocery stores, etc." 
- Add the ability to view hourly and weekly busyness forecasts for individual locations.
