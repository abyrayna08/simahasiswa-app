# SIMAHASISWA — Full-Stack (Backend + Frontend)

Aplikasi manajemen data mahasiswa dengan backend **Node.js asli** (tanpa
dependency npm apa pun) dan frontend yang berkomunikasi lewat REST API.

## Cara menjalankan

Syarat: **Node.js** sudah terpasang di komputer kamu (cek dengan `node -v`).
Tidak perlu `npm install` — server hanya memakai modul bawaan Node.js.

```bash
cd simahasiswa-app
node server.js
```

Lalu buka browser ke:

```
http://localhost:3000
```

Login dengan akun demo:
- **Username:** `abyrayna`
- **Password:** `abi1234`

Untuk berhenti, tekan `Ctrl + C` di terminal.

## Struktur folder

```
simahasiswa-app/
├── server.js          ← backend (HTTP server, REST API, OOP, validasi,
│                          search/sort, file I/O nyata)
├── data.json           ← "database" berbasis file, dibuat & diperbarui
│                          otomatis oleh server (sudah berisi 1 data awal:
│                          Raina Anatu Qalbii)
├── public/
│   └── index.html      ← frontend (UI + fetch ke REST API)
└── README.md
```

## Fitur backend (server.js)

- **OOP**: class `Mahasiswa` & `DataManager`.
- **Custom Exception**: `ValidasiError`, `NIMDuplikatError`, `DataTidakDitemukanError`.
- **Validasi Regex**: NIM (8–12 digit), email Gmail, no. HP (08xx, 10–13 digit), nama, IPK (0–4).
- **Searching**: Linear `O(n)`, Binary `O(log n)`, Sequential by nama `O(n)`.
- **Sorting**: Bubble, Selection, Insertion, Merge, Shell.
- **File I/O nyata**: setiap perubahan data (tambah/edit/hapus/impor) langsung
  ditulis ke `data.json` di server — data **tetap ada** walau server dimatikan
  dan dinyalakan ulang.
- **Login**: divalidasi di server lewat endpoint `/api/login`.

## Daftar REST API

| Method | Endpoint                        | Keterangan                          |
|--------|----------------------------------|--------------------------------------|
| POST   | `/api/login`                    | Login (username, password)           |
| GET    | `/api/mahasiswa`                | List semua data (`?search=&mode=` atau `?sort=`) |
| GET    | `/api/mahasiswa/:nim`           | Ambil satu data by NIM                |
| POST   | `/api/mahasiswa`                | Tambah data baru                      |
| PUT    | `/api/mahasiswa/:nim`           | Edit data                             |
| DELETE | `/api/mahasiswa/:nim`           | Hapus data                            |
| GET    | `/api/mahasiswa/export`         | Unduh seluruh data sebagai `.json`    |
| POST   | `/api/mahasiswa/import`         | Impor array data dari file `.json`    |

## Mengganti port

Jika port `3000` sudah dipakai aplikasi lain:

```bash
PORT=4000 node server.js
```

(Windows PowerShell: `$env:PORT=4000; node server.js`)
