# CTF GIS Frontend + Backend

## Backend (Go) - folder `lemes`
1. Jalankan: `cd lemes`
2. Start server: `go run .`
3. Endpoint yang tersedia dari backend contoh dosen:
   - `GET /ping` -> `{"status":"meriang","time":"<rfc3339>"}` (health check JSON)
   - `GET /hello?name=Nama` -> plain text "Hello, Nama!"
   - `POST /echo` body JSON `{ "message": "..." }` -> balikan `{ "message": "...", "timestamp": "..." }`
   - `POST /form` form-urlencoded `username`, `age` -> balikan JSON `{"username":...,"age":...,"received_at":...}`

> Catatan: Frontend mencoba memuat `GET /flags` dan `POST /flags/{id}/submit`. Jika endpoint itu belum ada, frontend otomatis memakai data dummy dan fallback submit ke `/echo`.

## Frontend (Vanilla JS + Leaflet) - folder `public`
1. Jalankan: `cd public`
2. Start static server dengan proxy ke backend agar tidak perlu CORS di backend:
   - opsi cepat: `npx http-server -p 8081 -P http://localhost:8080`
   - atau Python tanpa proxy (butuh flag no-CORS di browser): `python -m http.server 8000`
3. Buka di browser sesuai alamat server statis (contoh `http://localhost:8081`).

## DNS dengan alodek
1. Buat / pilih domain di alodek.
2. Point A/AAAA record ke IP server tempat pingbox berjalan.
3. Jika pakai reverse proxy, arahkan ke port pingbox yang aktif.

## Struktur
- `public/index.html` : entry, load Leaflet + module JS.
- `public/js/config.js` : base URL backend dan endpoint helper.
- `public/js/controller.js` : logika peta, load flag via `getJSON`, submit via `postJSON` (fallback `/echo`).
- `public/js/main.js` : bootstrap app.
- `public/css/style.css` : styling peta dan popup.

Pastikan backend dan frontend berjalan di host/port yang sama atau aktifkan CORS bila beda origin.
