# Backend PHP — Monitoring QC ULTG Sawangan

Dua database SQLite **terpisah** (otomatis dibuat saat pertama diakses, tersimpan di `backend/data/`):

| Database | Tabel |
| --- | --- |
| `pelaksana.sqlite` | `akun`, `riwayat_login` |
| `pengawas.sqlite` | `akun`, `riwayat_login`, `sesi` |

Akun pengawas bawaan: **admin1234** / **admin4321** (disimpan sebagai hash bcrypt).
Akun pelaksana bawaan: **Joshua** / NIP **9021345ZY**.

## Persyaratan
- PHP 7.4 atau lebih baru dengan ekstensi `pdo_sqlite` (sudah aktif di XAMPP).
  Cek dengan `php -m` (harus ada `pdo_sqlite`).
- Windows tanpa XAMPP: unduh PHP dari https://windows.php.net/download lalu aktifkan
  `extension=pdo_sqlite` dan `extension=sqlite3` di `php.ini`.

## Menjalankan (2 terminal)
```
npm run api     # server PHP di http://127.0.0.1:8081  (php -S 127.0.0.1:8081 -t backend/public)
npm run dev     # frontend Vite; permintaan /api/* diteruskan otomatis ke server PHP
```

## Endpoint
- `POST /api/pelaksana.php?action=register` `{nip, nama}`
- `POST /api/pelaksana.php?action=login` `{nip, nama}`
- `GET  /api/pelaksana.php?action=list` *(pengawas)*
- `GET  /api/pelaksana.php?action=history` *(pengawas)*
- `POST /api/pengawas.php?action=login` `{username, password}` → `{token}`
- `POST /api/pengawas.php?action=logout`
- `GET  /api/pengawas.php?action=history` *(pengawas)*

Endpoint bertanda *(pengawas)* membutuhkan header `X-Auth-Token` dari hasil login pengawas (berlaku 8 jam).

## Deploy ke hosting (Apache/Nginx)
Arahkan `/api` ke folder `backend/public`. Folder `backend/data` dan `backend/src` **jangan** berada
di dalam folder publik (sudah dipisahkan dari `backend/public`).
