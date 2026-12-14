# DapurWawa Backend API (Home & Recipe Detail)

Backend REST API untuk aplikasi Android **DapurWawa** (fitur **Home Screen** & **Recipe Detail**), dibangun mengikuti struktur project hands-on backend (Express + TypeScript + Prisma + PostgreSQL + Zod + OpenAPI/Swagger).

Android tidak lagi mengakses TheMealDB secara langsung; semua request resep melewati backend ini sehingga data resep, kategori, dan langkah memasak tersimpan/ter-cache di PostgreSQL bersama riwayat `recently_viewed` milik user.

## Tabel Database (Sesuai ERD)
- `users`: data akun pengguna (`id`, `name`, `email`, `password_hash`, `bio`, `created_at`)
- `categories`: kategori resep (`id`, `name`)
- `recipes`: tabel inti resep (`id`, `user_id`, `mealdb_id`, `category_id`, `name`, `image_url`, `area`, `cook_time_minutes`, `servings`, `video_url`, `is_public`, `created_at`)
- `recipe_steps`: langkah memasak tiap resep (`id`, `recipe_id`, `step_number`, `instruction`)
- `recently_viewed`: riwayat resep yang pernah dibuka per user (`user_id`, `recipe_id`, `viewed_at`)

## Endpoint Utama
- `GET /docs` — Swagger UI dokumentasi API interaktif
- `GET /openapi.json` — OpenAPI 3.1 JSON spec
- `POST /auth/register` — Daftar akun baru
- `POST /auth/login` — Login untuk mendapatkan JWT `accessToken`
- `GET /auth/me` — Profil user yang sedang login
- `GET /home` — Data Home Screen (`user`, `todayRecipe`, `recentlyViewed`)
- `GET /home/recently-viewed` — Daftar riwayat resep yang pernah dibuka (maks. 10 terbaru)
- `POST /home/recently-viewed` — Catat resep ke riwayat (`{ "recipeId": 1 }` atau `{ "mealdbId": "52772" }`)
- `DELETE /home/recently-viewed/:recipeId` — Hapus satu resep dari riwayat
- `GET /recipes/today` — Ambil / acak "Ide Hari Ini" (proxy & cache dari TheMealDB; mendukung `?excludeId=...`)
- `GET /recipes/:id` — Ambil detail resep berdasarkan `id` lokal atau `mealdbId`
- `GET /categories` — Daftar kategori resep

## Cara Menjalankan
1. Salin `.env.example` menjadi `.env` dan sesuaikan `DATABASE_URL` serta `JWT_SECRET`.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Generate Prisma Client & jalankan migrasi database PostgreSQL:
   ```bash
   npm run prisma:generate
   npm run prisma:migrate
   ```
4. Jalankan server development:
   ```bash
   npm run dev
   ```
5. Jalankan unit test:
   ```bash
   npm test
   ```
