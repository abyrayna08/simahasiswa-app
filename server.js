/* =====================================================================
   SIMAHASISWA — Backend Server
   Node.js murni (tanpa dependency npm apa pun — tinggal `node server.js`)

   Mencakup:
   - OOP: class Mahasiswa & DataManager
   - Custom Exception: ValidasiError, NIMDuplikatError, DataTidakDitemukanError
   - Validasi Regex (NIM, Email Gmail, No. HP, Nama, IPK)
   - Searching: Linear, Binary, Sequential
   - Sorting: Bubble, Selection, Insertion, Merge, Shell
   - File I/O nyata: data disimpan permanen di data.json di server
   - REST API + serve frontend statis dari folder /public
===================================================================== */

const http = require("http");
const fs = require("fs");
const path = require("path");
const url = require("url");

const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, "data.json");
const PUBLIC_DIR = path.join(__dirname, "public");

// ---------------------- 1. VALIDATOR (Regex) ----------------------
const Validator = {
  NIM: /^\d{8,12}$/,
  EMAIL_GMAIL: /^[a-zA-Z0-9](?:[a-zA-Z0-9._]*[a-zA-Z0-9])?@gmail\.com$/,
  NO_HP: /^08[0-9]{8,11}$/,
  NAMA: /^[A-Za-z\s.'-]{3,50}$/,
  ipkValid(v) {
    const n = parseFloat(v);
    return !isNaN(n) && n >= 0 && n <= 4;
  },
};

function validateInput(body) {
  const errors = {};
  if (!Validator.NIM.test(String(body.nim || ""))) errors.nim = true;
  if (!Validator.NAMA.test(String(body.nama || ""))) errors.nama = true;
  if (!Validator.EMAIL_GMAIL.test(String(body.email || ""))) errors.email = true;
  if (!String(body.jurusan || "").trim()) errors.jurusan = true;
  if (!Validator.ipkValid(body.ipk)) errors.ipk = true;
  if (!Validator.NO_HP.test(String(body.hp || ""))) errors.hp = true;
  return { valid: Object.keys(errors).length === 0, errors };
}

// ---------------------- 2. CUSTOM EXCEPTION ----------------------
class ValidasiError extends Error {}
class NIMDuplikatError extends Error {}
class DataTidakDitemukanError extends Error {}

// ---------------------- 3. OOP: Mahasiswa ----------------------
class Mahasiswa {
  constructor(nim, nama, email, jurusan, ipk, hp, status) {
    this.nim = String(nim);
    this.nama = nama;
    this.email = email;
    this.jurusan = jurusan;
    this.ipk = parseFloat(ipk);
    this.hp = hp;
    this.status = status || "Aktif";
  }
}

// ---------------------- 4. DATA MANAGER ----------------------
class DataManager {
  constructor() {
    this.data = [];
  }

  load() {
    try {
      if (fs.existsSync(DATA_FILE)) {
        const raw = fs.readFileSync(DATA_FILE, "utf-8");
        const arr = JSON.parse(raw);
        this.data = arr.map(
          (d) => new Mahasiswa(d.nim, d.nama, d.email, d.jurusan, d.ipk, d.hp, d.status)
        );
      } else {
        // Seed data awal
        this.data = [
          new Mahasiswa(
            "22010001",
            "Raina Anatu Qalbii",
            "abyrayna@gmail.com",
            "Teknik Informatika",
            "3.78",
            "0895365264108",
            "Aktif"
          ),
        ];
        this.save();
      }
    } catch (err) {
      console.error("Gagal memuat data.json, memulai dengan data kosong:", err.message);
      this.data = [];
    }
  }

  save() {
    fs.writeFileSync(DATA_FILE, JSON.stringify(this.data, null, 2), "utf-8");
  }

  tambah(mhs) {
    // O(n) — cek duplikasi NIM
    if (this.data.some((m) => m.nim === mhs.nim)) {
      throw new NIMDuplikatError(`NIM ${mhs.nim} sudah terdaftar.`);
    }
    this.data.push(mhs);
    this.save();
    return mhs;
  }

  hapus(nim) {
    const idx = this.data.findIndex((m) => m.nim === nim);
    if (idx === -1) throw new DataTidakDitemukanError("Data tidak ditemukan.");
    const removed = this.data.splice(idx, 1)[0];
    this.save();
    return removed;
  }

  edit(nimAsli, payload) {
    const idx = this.data.findIndex((m) => m.nim === nimAsli);
    if (idx === -1) throw new DataTidakDitemukanError("Data tidak ditemukan.");
    const nimBaru = String(payload.nim);
    if (nimBaru !== nimAsli && this.data.some((m) => m.nim === nimBaru)) {
      throw new NIMDuplikatError(`NIM ${nimBaru} sudah terdaftar.`);
    }
    const updated = new Mahasiswa(
      payload.nim,
      payload.nama,
      payload.email,
      payload.jurusan,
      payload.ipk,
      payload.hp,
      payload.status
    );
    this.data[idx] = updated;
    this.save();
    return updated;
  }

  // ---- SEARCHING ----
  linearSearch(nim) {
    // O(n)
    return this.data.find((m) => m.nim === nim) || null;
  }
  binarySearch(nim) {
    // O(log n) — butuh data terurut by NIM
    const arr = [...this.data].sort((a, b) => a.nim.localeCompare(b.nim));
    let lo = 0,
      hi = arr.length - 1;
    while (lo <= hi) {
      const mid = Math.floor((lo + hi) / 2);
      if (arr[mid].nim === nim) return arr[mid];
      if (arr[mid].nim < nim) lo = mid + 1;
      else hi = mid - 1;
    }
    return null;
  }
  sequentialSearchNama(keyword) {
    // O(n)
    const k = keyword.toLowerCase();
    return this.data.filter((m) => m.nama.toLowerCase().includes(k));
  }

  // ---- SORTING ----
  bubbleSort(key) {
    // O(n^2)
    const arr = [...this.data];
    for (let i = 0; i < arr.length - 1; i++) {
      let swapped = false;
      for (let j = 0; j < arr.length - 1 - i; j++) {
        if (arr[j][key] > arr[j + 1][key]) {
          [arr[j], arr[j + 1]] = [arr[j + 1], arr[j]];
          swapped = true;
        }
      }
      if (!swapped) break;
    }
    return arr;
  }
  selectionSort(key) {
    // O(n^2)
    const arr = [...this.data];
    for (let i = 0; i < arr.length - 1; i++) {
      let minIdx = i;
      for (let j = i + 1; j < arr.length; j++) if (arr[j][key] < arr[minIdx][key]) minIdx = j;
      [arr[i], arr[minIdx]] = [arr[minIdx], arr[i]];
    }
    return arr;
  }
  insertionSort(key) {
    // O(n^2) worst, O(n) best
    const arr = [...this.data];
    for (let i = 1; i < arr.length; i++) {
      const cur = arr[i];
      let j = i - 1;
      while (j >= 0 && arr[j][key] > cur[key]) {
        arr[j + 1] = arr[j];
        j--;
      }
      arr[j + 1] = cur;
    }
    return arr;
  }
  mergeSort(key, arr = [...this.data]) {
    // O(n log n)
    if (arr.length <= 1) return arr;
    const mid = Math.floor(arr.length / 2);
    const left = this.mergeSort(key, arr.slice(0, mid));
    const right = this.mergeSort(key, arr.slice(mid));
    const result = [];
    let i = 0,
      j = 0;
    while (i < left.length && j < right.length) {
      if (left[i][key] <= right[j][key]) result.push(left[i++]);
      else result.push(right[j++]);
    }
    return [...result, ...left.slice(i), ...right.slice(j)];
  }
  shellSort(key) {
    // ~O(n log^2 n)
    const arr = [...this.data];
    let gap = Math.floor(arr.length / 2);
    while (gap > 0) {
      for (let i = gap; i < arr.length; i++) {
        const temp = arr[i];
        let j = i;
        while (j >= gap && arr[j - gap][key] > temp[key]) {
          arr[j] = arr[j - gap];
          j -= gap;
        }
        arr[j] = temp;
      }
      gap = Math.floor(gap / 2);
    }
    return arr;
  }
}

const manager = new DataManager();
manager.load();

const sortKeyMap = { bubble: "nim", selection: "nim", insertion: "ipk", merge: "ipk", shell: "nama" };

// ---------------------- 5. LOGIN ----------------------
const AUTH = { username: "abyrayna", password: "abi1234" };

// ---------------------- 6. HTTP HELPERS ----------------------
function sendJSON(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => {
      const raw = Buffer.concat(chunks).toString("utf-8");
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch (err) {
        reject(new ValidasiError("Body JSON tidak valid."));
      }
    });
    req.on("error", reject);
  });
}

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
};

function serveStatic(req, res, pathname) {
  let filePath = pathname === "/" ? "/index.html" : pathname;
  filePath = path.join(PUBLIC_DIR, filePath);
  // cegah path traversal sederhana
  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    return res.end("Forbidden");
  }
  fs.readFile(filePath, (err, content) => {
    if (err) {
      // fallback ke index.html (single page app) untuk GET non-API
      fs.readFile(path.join(PUBLIC_DIR, "index.html"), (err2, idx) => {
        if (err2) {
          res.writeHead(404);
          return res.end("Not found");
        }
        res.writeHead(200, { "Content-Type": MIME[".html"] });
        res.end(idx);
      });
      return;
    }
    const ext = path.extname(filePath);
    res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
    res.end(content);
  });
}

// ---------------------- 7. ROUTER ----------------------
const server = http.createServer(async (req, res) => {
  const parsed = url.parse(req.url, true);
  const pathname = parsed.pathname;
  const query = parsed.query;

  try {
    // ---------- LOGIN ----------
    if (pathname === "/api/login" && req.method === "POST") {
      const body = await readBody(req);
      const u = String(body.username || "").trim();
      const p = String(body.password || "");
      if (!u || !p) return sendJSON(res, 400, { success: false, message: "Username/password tidak boleh kosong." });
      if (u !== AUTH.username || p !== AUTH.password) {
        return sendJSON(res, 401, { success: false, message: "Username atau password salah." });
      }
      return sendJSON(res, 200, { success: true, username: u });
    }

    // ---------- EXPORT (sebelum route /:nim agar tidak ketangkep sebagai NIM) ----------
    if (pathname === "/api/mahasiswa/export" && req.method === "GET") {
      const body = JSON.stringify(manager.data, null, 2);
      res.writeHead(200, {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": 'attachment; filename="data_mahasiswa.json"',
      });
      return res.end(body);
    }

    // ---------- IMPORT ----------
    if (pathname === "/api/mahasiswa/import" && req.method === "POST") {
      const body = await readBody(req);
      const arr = Array.isArray(body) ? body : Array.isArray(body.data) ? body.data : null;
      if (!arr) return sendJSON(res, 400, { message: "Format impor harus berupa array data mahasiswa." });
      let sukses = 0,
        gagal = 0;
      arr.forEach((d) => {
        const { valid } = validateInput(d);
        if (!valid) {
          gagal++;
          return;
        }
        try {
          manager.tambah(new Mahasiswa(d.nim, d.nama, d.email, d.jurusan, d.ipk, d.hp, d.status || "Aktif"));
          sukses++;
        } catch (err) {
          gagal++;
        }
      });
      return sendJSON(res, 200, { sukses, gagal, total: manager.data.length });
    }

    // ---------- LIST / SEARCH / SORT ----------
    if (pathname === "/api/mahasiswa" && req.method === "GET") {
      let list = manager.data;
      if (query.sort) {
        const key = sortKeyMap[query.sort];
        if (!key) return sendJSON(res, 400, { message: "Mode sort tidak dikenal." });
        list = manager[
          query.sort === "bubble"
            ? "bubbleSort"
            : query.sort === "selection"
            ? "selectionSort"
            : query.sort === "insertion"
            ? "insertionSort"
            : query.sort === "merge"
            ? "mergeSort"
            : "shellSort"
        ](key);
      } else if (query.search) {
        const mode = query.mode || "linear";
        if (mode === "linear") {
          const hasil = manager.linearSearch(String(query.search));
          list = hasil ? [hasil] : [];
        } else if (mode === "binary") {
          const hasil = manager.binarySearch(String(query.search));
          list = hasil ? [hasil] : [];
        } else {
          list = manager.sequentialSearchNama(String(query.search));
        }
      }
      return sendJSON(res, 200, { data: list, total: manager.data.length });
    }

    // ---------- SINGLE RECORD ----------
    const singleMatch = pathname.match(/^\/api\/mahasiswa\/([^/]+)$/);
    if (singleMatch && req.method === "GET") {
      const nim = decodeURIComponent(singleMatch[1]);
      const m = manager.linearSearch(nim);
      if (!m) return sendJSON(res, 404, { message: "Data tidak ditemukan." });
      return sendJSON(res, 200, { data: m });
    }

    // ---------- CREATE ----------
    if (pathname === "/api/mahasiswa" && req.method === "POST") {
      const body = await readBody(req);
      const { valid, errors } = validateInput(body);
      if (!valid) return sendJSON(res, 400, { errors, message: "Periksa kembali isian yang ditandai merah." });
      try {
        const created = manager.tambah(
          new Mahasiswa(body.nim, body.nama, body.email, body.jurusan, body.ipk, body.hp, body.status)
        );
        return sendJSON(res, 201, { data: created, total: manager.data.length });
      } catch (err) {
        if (err instanceof NIMDuplikatError) {
          return sendJSON(res, 409, { errors: { nim: true }, message: err.message });
        }
        throw err;
      }
    }

    // ---------- UPDATE ----------
    if (singleMatch && req.method === "PUT") {
      const nimAsli = decodeURIComponent(singleMatch[1]);
      const body = await readBody(req);
      const { valid, errors } = validateInput(body);
      if (!valid) return sendJSON(res, 400, { errors, message: "Periksa kembali isian yang ditandai merah." });
      try {
        const updated = manager.edit(nimAsli, body);
        return sendJSON(res, 200, { data: updated, total: manager.data.length });
      } catch (err) {
        if (err instanceof NIMDuplikatError) {
          return sendJSON(res, 409, { errors: { nim: true }, message: err.message });
        }
        if (err instanceof DataTidakDitemukanError) {
          return sendJSON(res, 404, { message: err.message });
        }
        throw err;
      }
    }

    // ---------- DELETE ----------
    if (singleMatch && req.method === "DELETE") {
      const nim = decodeURIComponent(singleMatch[1]);
      try {
        const removed = manager.hapus(nim);
        return sendJSON(res, 200, { data: removed, total: manager.data.length });
      } catch (err) {
        if (err instanceof DataTidakDitemukanError) {
          return sendJSON(res, 404, { message: err.message });
        }
        throw err;
      }
    }

    // ---------- STATIC / FRONTEND ----------
    if (req.method === "GET" && !pathname.startsWith("/api/")) {
      return serveStatic(req, res, pathname);
    }

    return sendJSON(res, 404, { message: "Route tidak ditemukan." });
  } catch (err) {
    console.error(err);
    return sendJSON(res, 500, { message: "Terjadi kesalahan pada server: " + err.message });
  }
});

server.listen(PORT, () => {
  console.log("=================================================");
  console.log("  SIMAHASISWA backend berjalan!");
  console.log(`  Buka di browser: http://localhost:${PORT}`);
  console.log(`  Data tersimpan permanen di: ${DATA_FILE}`);
  console.log("=================================================");
});
