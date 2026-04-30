# Final (CRM) — run guide

## 1) Start backend (API + serves frontend build)

```powershell
cd .\\backend
npm install
npm start
```

Backend runs on `http://localhost:5050` (see `backend/.env`).

Health check: open `http://localhost:5050/api/health`.

## 2) Build + serve frontend from backend (recommended)

```powershell
cd ..\\front
npm install
npm run build
```

Then visit `http://localhost:5050` (the backend will serve `front/dist`).

## 3) Dev mode (frontend + backend separately)

- Start backend as in step 1
- In a second terminal:

```powershell
cd .\\front
npm install
npm run dev
```

If the UI shows “Cannot reach the API…”, the backend is not running or it crashed on startup (often due to MongoDB Atlas IP not being allowed).

## MongoDB Atlas note

If backend exits with “Atlas cluster unreachable”, add your current public IP in Atlas **Network Access** (or temporarily allow `0.0.0.0/0` for testing).

