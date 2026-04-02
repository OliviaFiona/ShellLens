<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Run and deploy your app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/c30baf86-0f02-4432-9621-f73848d3c5d2

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Create `.env` from `.env.example` and set:
   - `KIMI_API_KEY`
   - `JWT_SECRET`
3. Run the app:
   `npm run dev`

## Split deployment (GitHub Pages + cloud server)

### Frontend (GitHub Pages)

1. Set repository variable `VITE_API_BASE_URL` to your backend HTTPS URL.
2. Push to `main`, GitHub Actions workflow `deploy-frontend.yml` will build and deploy `dist`.
3. Keep `VITE_BASE_PATH` default in workflow (`/${repo-name}/`).

### Backend (cloud VM / container)

1. Deploy this repo and run `npm install`.
2. Set environment variables:
   - `NODE_ENV=production`
   - `PORT=<your-port>`
   - `KIMI_API_KEY=<your-key>`
   - `JWT_SECRET=<strong-secret>`
   - `CORS_ORIGIN=https://<your-user>.github.io`
   - `SERVE_STATIC=false`
3. Start server:
   `npm run dev`
