# Birthday surprise 💗

- `/`       the gift: lock screen → title → photo gallery → message
- `/admin`  your private dashboard: upload/reorder/delete photos, change passcode, hint and message

## Run locally
```
npm install
npm run dev
```
Open http://localhost:3000 (site) and http://localhost:3000/admin (dashboard, local password: `admin123`).
Locally, photos are saved in `.data/` (no setup needed). Default passcode: `2911`.

## Deploy on Vercel
1. Push this folder to a GitHub repo (or run `npx vercel` in this folder).
2. In Vercel: **Add New → Project**, import the repo, deploy.
3. In the project: **Storage → Create → Blob**, pick **Public**, connect it to the project
   (this adds `BLOB_READ_WRITE_TOKEN` automatically).
4. **Settings → Environment Variables**: add `ADMIN_PASSWORD` = your own strong password.
5. **Redeploy** (Deployments → ⋯ → Redeploy), then open `https://<your-site>.vercel.app/admin`.
