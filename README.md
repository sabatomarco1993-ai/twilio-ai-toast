# Twilio → AI → Toast Bridge (Starter)

Minimal Node.js API for receiving Twilio Studio speech transcripts, parsing them into a structured order, and posting to Toast API.

## Endpoints
- `GET /health` → health check
- `POST /api/voice/order` → main webhook for Twilio Studio

Example request body from Twilio Studio Make HTTP Request:
```json
{
  "callSid": "{{trigger.call.Sid}}",
  "caller": "{{trigger.call.From}}",
  "restaurantId": "RESTAURANT_XYZ",
  "transcript": "{{widgets.gather_order.SpeechResult}}"
}
```

## Quick start (local)
1. `npm install`
2. copy `.env.example` to `.env` and fill values
3. `npm start`
4. `curl http://localhost:3000/health`

## Deploy on Render
- Connect GitHub repo
- Choose **Web Service**
- Build command: `npm install`
- Start command: `npm start`
- Add Environment variables from `.env.example`

## Twilio Studio Flow (English)
1. **Say/Play**: Welcome and instructions
2. **Gather Input on Call**: Speech, en-US → send transcript
3. **Make HTTP Request** → `POST /api/voice/order`
4. **Say/Play**: readback using `{{widgets.http_order.parsed.readback}}` and total/eta

## Notes
- `naiveParser` is a placeholder. Replace with a real LLM call for production.
- Update `MENU_MAP` with your Toast Menu GUIDs and prices.
- Replace `TOAST_BASE_URL` with the real Toast API base URL when ready.
