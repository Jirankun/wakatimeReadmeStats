# Environment Variables di Vercel

Semua kredensial dibaca dari environment variable. API key **tidak perlu**
ditulis di URL README atau di workflow GitHub Actions.

| Variable | Wajib | Default | Keterangan |
|---|---|---|---|
| `HACKATIME_API_KEY` | Ya | – | User API key Hackatime. Ambil di https://hackatime.hackclub.com/api-key |
| `HACKATIME_API_URL` | Tidak | `https://hackatime.hackclub.com` | Base URL instance Hackatime lain (self-host). Tanpa trailing slash. |

Tidak ada environment variable lain yang dibutuhkan. `GITHUB_TOKEN` sudah tidak
dipakai karena kartu `rank` dihapus.

## Kenapa hanya API key

Endpoint yang dipakai kartu (`/api/hackatime/v1/.../summaries` dan
`/statusbar/today`) hanya menerima **User API key**. OAuth2 access token tidak
diterima di sana, jadi API key adalah satu-satunya kredensial yang dipakai.
Endpoint `/api/v1/users/{u}/stats` memang menerima keduanya, tetapi memakai satu
jenis kredensial untuk semuanya jauh lebih sederhana.

## Urutan prioritas kredensial

1. `HACKATIME_API_KEY`
2. query `?api_key=...` (fallback lokal / request sekali jalan)

Env di server selalu menang atas query. Jadi kalau Vercel sudah punya API key,
`?api_key=` di URL diabaikan.

## Mendapatkan API key

1. Buka https://hackatime.hackclub.com/api-key
2. Salin **User API key** (bukan token OAuth)
3. Simpan sebagai `HACKATIME_API_KEY` di Vercel (lihat bawah)

## Mengisi di dashboard Vercel

1. Buka project di [Vercel Dashboard](https://vercel.com/dashboard) → pilih project.
2. **Settings → Environment Variables**.
3. Tambahkan:
   - **Key:** `HACKATIME_API_KEY` → **Value:** API key dari `/api-key`
   - **Environments:** centang **Production** (centang Preview/Development jika perlu)
   - Biarkan **Sensitive** aktif.
4. (Opsional) Tambahkan `HACKATIME_API_URL` bila bukan instance resmi.
5. **Save**, lalu **Deployments → … → Redeploy**. Environment variable baru
   hanya terpakai pada deployment berikutnya.

## Mengisi lewat Vercel CLI

```bash
npx vercel env add HACKATIME_API_KEY production

# opsional
npx vercel env add HACKATIME_API_URL production

npx vercel --prod
```

Mengubah atau menghapus:

```bash
npx vercel env rm HACKATIME_API_KEY production
```

## Verifikasi setelah deploy

```bash
curl -fsSL "https://<project-kamu>.vercel.app/api/hackatimeStats" -o stats.svg
head -c 120 stats.svg   # harus mulai dengan <svg
```

Tanpa query apa pun, endpoint mengembalikan kartu `basic` untuk pemilik API key
(`my`). Kalau muncul `Missing Hackatime credentials`, env belum terpasang pada
deployment aktif — redeploy setelah menyimpan env. Kalau muncul
`Hackatime API error (401)`, API key salah atau sudah dicabut.

## Development lokal

```bash
cp .env.example .env.local
```

```dotenv
HACKATIME_API_KEY=isi_api_key_kamu

# HACKATIME_API_URL=https://hackatime.hackclub.com
```

- `vercel dev` membaca `.env.local`.
- `npm start` / `node` membaca `.env` (lewat `dotenv`). Buat `.env` dengan isi yang sama.

File `.env`, `.env.local`, dan turunannya sudah di-ignore oleh git. Jangan pernah
commit nilai key asli; hanya `.env.example` yang boleh masuk repo.

## Catatan keamanan

- Kredensial tersimpan di server Vercel, jadi URL card cukup berisi `?username=...` (opsional).
- Rotasi API key: buat key baru di Hackatime → ubah `HACKATIME_API_KEY` → redeploy.
- Jika endpoint dipakai publik, siapa pun yang tahu URL-nya bisa melihat card-mu
  (datanya memang untuk README publik). Kredensial tetap tidak ikut terkirim.
- Untuk membaca akun Hackatime lain lewat `?username=...`, akun tersebut harus
  mengaktifkan public stats lookup.
