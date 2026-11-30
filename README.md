# Birthday surprise 💗

- `/`       the gift: lock screen → title → photo gallery → message
- `/admin`  your private dashboard: upload/reorder/delete photos, change passcode, hint and message

## Run locally
```
npm install
npm run dev
```
Site: http://localhost:3000 — dashboard: http://localhost:3000/admin (local password `admin123`).
Locally, photos are saved in `.data/`. Default passcode: `2911`.

## Deploy on Netlify
```
npx netlify-cli login
npx netlify-cli sites:create
npx netlify-cli env:set ADMIN_PASSWORD "your-strong-password"
npx netlify-cli deploy --prod --build
```
Photos and settings are stored in Netlify Blobs (no extra setup).

## Deploy on Vercel instead
1. Import the GitHub repo in Vercel and deploy.
2. Project → **Storage → Create → Blob**, choose **Public**, and connect it to the project (adds `BLOB_READ_WRITE_TOKEN`).
3. Project → **Settings → Environment Variables**: add `ADMIN_PASSWORD`.
4. **Redeploy**. The storage backend is chosen automatically.
