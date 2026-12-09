# Weather Dashboard

A responsive weather dashboard inspired by the supplied design. It shows current conditions, humidity, wind, UV index, visibility, and a five-day forecast for a city you enter.

## Run it

1. Install Node.js 18 or newer.
2. Keep your WeatherAPI key in the local `.env` file as `WEATHERAPI_KEY=your_key`. The `.env` file is ignored by Git; `.env.example` shows the required format.
3. Open a terminal in this folder and run `node server.js`.
4. Open **http://127.0.0.1:3000** in your browser. Do not open `index.html` directly or use Live Server; the local server provides the `/api/weather` endpoint.
5. Search for a city. The app loads London on startup.

The browser requests weather from the local server. The server calls WeatherAPI's `forecast.json` endpoint, so the API key is never included in browser code or sent to the browser.

## Security

Keep `.env` private and do not commit it. The server listens on localhost only. For a public deployment, configure `WEATHERAPI_KEY` as a server environment variable and never put the key in client-side JavaScript.

## Features

- Responsive layout with a sky-inspired background and translucent cards
- City search with visible loading and API error messages
- Current conditions and five-day forecast
- Light/dark theme toggle, saved in the browser
- No package installation required
