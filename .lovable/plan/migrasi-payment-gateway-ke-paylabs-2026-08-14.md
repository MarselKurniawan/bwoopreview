# Migrasi Payment Gateway ke Paylabs

Ganti gateway deposit dari WijayaPay ke Paylabs (API v4.8.1), dengan struktur siap untuk payout begitu docs disbursement dikirim. Kode WijayaPay tetap disimpan di project sebagai fallback, tapi tidak dipakai di UI.

## Yang akan dibangun

### 1. Kredensial
Buka form aman untuk mengisi:
- `PAYLABS_MERCHANT_ID`
- `PAYLABS_PRIVATE_KEY` (RSA private key milik merchant, PEM)
- `PAYLABS_PUBLIC_KEY` (public key Paylabs, untuk verifikasi notifikasi)
- `PAYLABS_ENV` (`sandbox` / `production`)

### 2. Payin (deposit)
- Modal deposit menampilkan channel Paylabs: QRIS, Virtual Account bank (BCA, BRI, Mandiri, BNI, Permata, CIMB, BSI), dan E-Wallet (DANA, OVO, ShopeePay, GoPay) — semua yang aktif di merchant.
- Alur: user pilih nominal + channel → dapat QR / nomor VA / link e-wallet di modal → bayar → saldo masuk otomatis dari notifikasi Paylabs.
- Tombol "Cek Status" tetap ada untuk sinkron manual.
- Riwayat tetap tampil "Deposit Via {metode}" tanpa nama gateway.

### 3. Notifikasi & status
- Endpoint notifikasi Paylabs memverifikasi signature, menandai transaksi `success`/`failed`, menambah saldo + `total_recharge` sekali saja (idempoten).
- Inquiry status untuk transaksi yang belum jelas.

### 4. Payout (menunggu docs)
- Aku siapkan lapisan fungsi payout terpisah dengan antarmuka yang jelas (buat payout, cek status, notifikasi payout) tapi belum aktif.
- Begitu kamu kirim docs disbursement Paylabs, tinggal isi endpoint + parameternya: klik "Setujui" di panel admin akan mengirim dana ke rekening user, saldo gateway berkurang, dan status WD update otomatis.
- Sampai itu, WD tetap manual seperti sekarang.

### 5. WijayaPay
- Function dan helper WijayaPay tidak dihapus; hanya dilepas dari UI deposit. Bisa diaktifkan kembali kalau Paylabs bermasalah.

## Detail teknis

- Helper baru `supabase/functions/_shared/paylabs.ts`: base URL per env, signature `SHA256withRSA` atas string `HTTP_METHOD:endpoint:minified_body_sha256_lowercase:timestamp`, header `X-TIMESTAMP`, `X-SIGNATURE`, `X-PARTNER-ID`, `X-REQUEST-ID`, plus verifikasi signature notifikasi memakai public key Paylabs (Web Crypto, `RSASSA-PKCS1-v1_5` + SHA-256).
- Edge functions baru:
  - `paylabs-channels` — daftar channel + limit nominal (dari config channel yang di-maintain di function, karena Paylabs tidak punya endpoint list-channel).
  - `paylabs-create-payment` — validasi JWT + input (Zod), pilih endpoint sesuai tipe channel (`/payment/v2/qris/create`, `/payment/v2/va/create`, `/payment/v2/ewallet/create`), insert `transactions` dengan `payment_reference = merchantTradeNo`, `payment_method`, `payment_metadata`.
  - `paylabs-notify` — handler notifikasi asinkron, verifikasi signature, update transaksi + saldo idempoten, balas format response yang diminta Paylabs.
  - `paylabs-check-status` — inquiry status per tipe channel.
  - `paylabs-payout` — placeholder terstruktur (return 501 sampai docs disbursement tersedia).
- `src/components/RechargeDialog.tsx` diarahkan ke function `paylabs-*`; field respons dinormalkan (`qrCode`/`qrImage`, `vaCode`, `paymentUrl`) supaya UI tidak berubah bentuk.
- Amount dikirim sebagai string 2 desimal sesuai format Paylabs, tetap disimpan integer rupiah di database.
- Nilai kredit saldo tetap memakai `amount` permintaan user, bukan total bayar termasuk fee.

## Yang aku butuh dari kamu

1. Nilai 4 secret Paylabs di atas.
2. Docs payout/disbursement Paylabs (link atau PDF) untuk menyelesaikan bagian payout otomatis.
