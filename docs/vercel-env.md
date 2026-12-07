# Environment Variables di Vercel

Semua kredensial dibaca dari environment variable. Key/token **tidak perlu**
ditulis di URL README atau di workflow GitHub Actions.

| Variable | Wajib | Default | Keterangan |
|---|---|---|---|
| `HACKATIME_API_KEY` | Salah satu kredensial | – | User API key Hackatime. Paling simpel. Ambil di https://hackatime.hackclub.com/api-key |
| `HACKATIME_OAUTH_TOKEN` | Salah satu kredensial | – | OAuth2 access token dengan scope `read`. Ditukar otomatis ke API key (lihat bawah). |
| `HACKATIME_API_URL` | Tidak | `https://hackatime.hackclub.com` | Base URL instance Hackatime lain (self-host). Tanpa trailing slash. |

Isi **salah satu** dari `HACKATIME_API_KEY` atau `HACKATIME_OAUTH_TOKEN`.
Tidak ada environment variable lain yang dibutuhkan. `GITHUB_TOKEN` sudah tidak
dipakai karena kartu `rank` dihapus.

## Urutan prioritas kredensial

1. `HACKATIME_API_KEY`
2. `HACKATIME_OAUTH_TOKEN` (ditukar ke API key)
3. query `?api_key=...` (fallback lokal / request sekali jalan)

Env di server selalu menang atas query. Jadi kalau Vercel sudah punya kredensial,
`?api_key=` di URL diabaikan.

## Kenapa OAuth token ditukar ke API key?

Endpoint WakaTime-compatible yang dipakai kartu (`/api/hackatime/v1/.../summaries`
dan `/statusbar/today`) **hanya menerima API key**, bukan OAuth token. Endpoint
`/api/v1/users/{u}/stats` menerima keduanya. Supaya semua kartu tetap jalan,
token OAuth ditukar sekali ke API key milik user lewat:

```
GET https://hackatime.hackclub.com/api/v1/authenticated/api_keys
Authorization: Bearer <HACKATIME_OAUTH_TOKEN>
```

Responsnya `{ "token": "<api_key_user>" }`. API key itu:

- disimpan **di memori proses** (tidak ditulis ke disk/log), cache 6 jam;
- dipakai untuk seluruh request berikutnya;
- otomatis ditukar ulang jika suatu request mengembalikan `401` (mis. key dirotasi).

## Mendapatkan OAuth token

Hackatime memakai Authorization Code flow:

1. Buat app di https://hackatime.hackclub.com/oauth/applications
   - isi **Redirect URI** (mis. `http://localhost:3000/callback`)
   - centang scope **`read`**
   - centang **Confidential** jika app server-side
2. Buka:
   ```
   https://hackatime.hackclub.com/oauth/authorize?client_id=<CLIENT_ID>&redirect_uri=<REDIRECT_URI>&response_type=code&scope=read&state=<acak>
   ```
3. Tukar `code` dari callback:
   ```bash
   curl -sSL -X POST https://hackatime.hackclub.com/oauth/token \
     -d client_id=<CLIENT_ID> \
     -d client_secret=<CLIENT_SECRET> \
     -d code=<CODE> \
     -d redirect_uri=<REDIRECT_URI> \
     -d grant_type=authorization_code
   ```
   Salin `access_token` dari respons.
4. Isi `access_token` itu sebagai `HACKATIME_OAUTH_TOKEN` di Vercel.

Access token Hackatime berumur panjang (≈16 tahun) dan tidak memerlukan refresh,
jadi cukup disimpan sebagai env. Token bisa dicabut user di
**My Settings → Privacy → Authorized applications**.

## Mengisi di dashboard Vercel

1. Buka project di [Vercel Dashboard](https://vercel.com/dashboard) → pilih project.
2. **Settings → Environment Variables**.
3. Tambahkan salah satu (atau keduanya; API key yang dipakai lebih dulu):
   - **Key:** `HACKATIME_API_KEY` → **Value:** API key dari `/api-key`
   - atau **Key:** `HACKATIME_OAUTH_TOKEN` → **Value:** access token OAuth
   - **Environments:** centang **Production** (centang Preview/Development jika perlu)
   - Biarkan **Sensitive** aktif.
4. (Opsional) Tambahkan `HACKATIME_API_URL` bila bukan instance resmi.
5. **Save**, lalu **Deployments → … → Redeploy**. Environment variable baru
   hanya terpakai pada deployment berikutnya.

## Mengisi lewat Vercel CLI

```bash
npx vercel env add HACKATIME_API_KEY production
# atau
npx vercel env add HACKATIME_OAUTH_TOKEN production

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
curl -fsSL "https://<project-kamu>.vercel.app/api/wakatimeStats" -o stats.svg
head -c 120 stats.svg   # harus mulai dengan <svg
```

Tanpa query apa pun, endpoint mengembalikan kartu `basic` untuk pemilik
kredensial (`my`). Kalau muncul `Missing Hackatime credentials`, env belum
terpasang pada deployment aktif — redeploy setelah menyimpan env. Kalau muncul
`OAuth token was rejected`, token tidak valid atau tidak punya scope `read`.

## Development lokal

```bash
cp .env.example .env.local
```

```dotenv
# pilih salah satu
HACKATIME_API_KEY=isi_api_key_kamu
# HACKATIME_OAUTH_TOKEN=isi_access_token_oauth

# HACKATIME_API_URL=https://hackatime.hackclub.com
```

- `vercel dev` membaca `.env.local`.
- `npm start` / `node` membaca `.env` (lewat `dotenv`). Buat `.env` dengan isi yang sama.

File `.env`, `.env.local`, dan turunannya sudah di-ignore oleh git. Jangan pernah
commit nilai key/token asli; hanya `.env.example` yang boleh masuk repo.

## Catatan keamanan

- Kredensial tersimpan di server Vercel, jadi URL card cukup berisi `?username=...` (opsional).
- Rotasi API key: buat key baru di Hackatime → ubah `HACKATIME_API_KEY` → redeploy.
  Untuk OAuth, API key hasil tukar akan diambil ulang otomatis saat request `401`.
- Mencabut akses OAuth di Hackatime tidak otomatis menghapus API key hasil tukar.
  Jika ingin benar-benar memutus akses, rotasi API key di halaman Privacy.
- Jika endpoint dipakai publik, siapa pun yang tahu URL-nya bisa melihat card-mu
  (datanya memang untuk README publik). Kredensial tetap tidak ikut terkirim.
- Untuk membaca akun Hackatime lain lewat `?username=...`, akun tersebut harus
  mengaktifkan public stats lookup.
