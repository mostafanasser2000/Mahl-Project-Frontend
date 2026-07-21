# LedgerBook Frontend

React + TypeScript + Vite web app for LedgerBook.

## Local Setup
1. Copy `.env.example` to `.env` and set `VITE_API_URL` (e.g. `http://localhost:3001/api`).
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run dev server:
   ```bash
   npm run dev
   ```

## Deploying to Cloudflare Pages
1. Push this `frontend` repository to GitHub.
2. Log in to [Cloudflare Dashboard](https://dash.cloudflare.com/) -> **Workers & Pages** -> **Create Application** -> **Pages**.
3. Connect your GitHub repository.
4. Set settings:
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Build Output Directory**: `dist`
5. Add Environment Variable:
   - `VITE_API_URL`: `https://your-backend-api.onrender.com/api`
6. Deploy!
