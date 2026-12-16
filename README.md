# 🌳 Sejuk Timur — Urban Heat Simulator

Selamat datang di **Sejuk Timur!**

Di game ini, kamu berperan sebagai petugas Dinas Lingkungan Hidup (DLH) yang bertugas mengurangi panas di wilayah Surabaya Timur.

Gunakan anggaran yang tersedia untuk menanam pohon, membangun taman, memasang atap hijau, dan menempatkan sensor. Pastikan setiap kecamatan mencapai target lingkungan tanpa menghabiskan anggaran secara berlebihan!

## 🎮 Cara Memulai

1. Buka `index.html` melalui browser.
2. Masuk ke halaman simulator melalui dashboard.
3. Pilih salah satu skenario yang tersedia.
4. Baca misi dan target yang harus dicapai.
5. Mulai lakukan intervensi pada peta kota!

Game dapat dimainkan langsung melalui browser tanpa instalasi tambahan. Disarankan menggunakan laptop atau desktop.

## 🕹️ Kontrol Permainan

| Aksi | Kontrol |
|---|---|
| Menggerakkan petugas | `W`, `A`, `S`, `D` atau tombol panah |
| Membangun intervensi | `Spasi` atau `E` |
| Memilih alat | Tombol `1` sampai `4` |
| Memilih petak | Klik petak pada peta |
| Membatalkan aksi terakhir | `Z` |
| Memulai ulang skenario | Tombol Mulai Ulang |

**Tips:** Kamu juga bisa langsung klik petak yang ingin dibangun. Petugas akan berjalan menuju lokasi tersebut secara otomatis.

## 🏗️ Jenis Intervensi

Ada empat alat yang bisa digunakan. Setiap alat memiliki fungsi, biaya, dan lokasi pembangunan yang berbeda.

### 1. 🌳 Pohon Peneduh
- Biaya: **Rp100 juta**
- Hanya dapat ditanam pada petak jalan.
- Menambah 25% vegetasi pada petak.
- Meningkatkan RTH publik dan memberikan efek naungan lokal.

### 2. 🏢 Atap Hijau (Green Roof)
- Biaya: **Rp200 juta**
- Hanya dapat dipasang pada petak bangunan.
- Menambah 30% cakupan vegetasi atap setiap pemasangan.
- Membantu mengurangi panas bangunan.
- Tidak menambah RTH publik.

### 3. 🌲 Taman Kota
- Biaya: **Rp450 juta**
- Hanya dapat dibangun pada petak bangunan.
- Mengubah satu petak menjadi RTH publik penuh.
- Memberikan bonus pendinginan kawasan.

### 4. 📡 Node Sensor
- Biaya: **Rp100 juta**
- Dapat dipasang pada petak yang tersedia.
- Memantau petak tempat sensor dipasang beserta delapan petak di sekitarnya.
- Membantu memverifikasi kondisi wilayah.

**Penting:** Sensor hanya memantau kondisi lingkungan, bukan mendinginkan wilayah secara langsung.

## 🎯 Target Permainan

Untuk memenangkan setiap skenario, kecamatan yang menjadi target harus memenuhi tiga kondisi:

1. **RTH publik minimal 20%.**
2. **Humidex maksimal 41.**
3. **Cakupan sensor minimal 50%.**

Ketiga target tersebut harus tercapai secara bersamaan.

### Apa itu Humidex?

Humidex merupakan indikator yang menggambarkan tingkat ketidaknyamanan akibat kombinasi suhu dan kelembapan udara.

Dalam game ini, semakin rendah nilai Humidex, semakin baik kondisi kenyamanan termal wilayah tersebut.

## 🗺️ Pilihan Skenario

| Skenario | Wilayah | Anggaran |
|---|---|---:|
| 1 | Mulyorejo | Rp4.000 juta |
| 2 | Gubeng | Rp4.800 juta |
| 3 | Tambaksari, Gubeng, dan Mulyorejo | Rp12.500 juta |

## ⭐ Strategi Mendapatkan Bintang

Strategi berikut merupakan rekomendasi kombinasi intervensi untuk mencapai target sekaligus mendapatkan bintang. Jumlah pohon, taman, dan sensor menjadi strategi dasar; atap hijau ditambahkan sesuai target bintang.

### Skenario 1 — Mulyorejo

<escape>**Anggaran: Rp4.000 juta**</escape>

Strategi dasar:
- 19 pohon peneduh.
- 1 taman kota.
- 3 node sensor.
- Biaya dasar: Rp2.650 juta.

| Target | Atap Hijau | Total Biaya | Sisa Anggaran |
|---|---:|---:|---:|
| ⭐⭐⭐ 3 bintang | 2 pemasangan | Rp3.050 juta | Rp950 juta |
| ⭐⭐ 2 bintang | 4 pemasangan | Rp3.450 juta | Rp550 juta |
| ⭐ 1 bintang | 6 pemasangan | Rp3.850 juta | Rp150 juta |

**Strategi:** Gunakan pohon untuk meningkatkan RTH, satu taman untuk bonus pendinginan, dan tiga sensor untuk memenuhi monitoring. Tambahkan atap hijau untuk meningkatkan pendinginan bangunan.

### Skenario 2 — Gubeng

**Anggaran: Rp4.800 juta**

Strategi dasar:
- 23 pohon peneduh.
- 1 taman kota.
- 3 node sensor.
- Biaya dasar: Rp3.050 juta.

| Target | Atap Hijau | Total Biaya | Sisa Anggaran |
|---|---:|---:|---:|
| ⭐⭐⭐ 3 bintang | 2 pemasangan | Rp3.450 juta | Rp1.350 juta |
| ⭐⭐ 2 bintang | 4 pemasangan | Rp3.850 juta | Rp950 juta |
| ⭐ 1 bintang | 8 pemasangan | Rp4.650 juta | Rp150 juta |

**Strategi:** Gubeng memiliki kondisi awal Humidex paling tinggi. Prioritaskan peningkatan RTH melalui pohon dan taman, kemudian gunakan atap hijau sebagai intervensi tambahan untuk pendinginan bangunan.

### Skenario 3 — Tiga Kecamatan

**Anggaran: Rp12.500 juta**

Strategi dasar untuk ketiga kecamatan:
- Tambaksari: 27 pohon, 1 taman, dan 3 sensor.
- Gubeng: 23 pohon, 1 taman, dan 3 sensor.
- Mulyorejo: 19 pohon, 1 taman, dan 3 sensor.
- Biaya dasar keseluruhan: Rp9.150 juta.

| Target | Atap Hijau | Total Biaya | Sisa Anggaran |
|---|---:|---:|---:|
| ⭐⭐⭐ 3 bintang | 2 per kecamatan (6 total) | Rp10.350 juta | Rp2.150 juta |
| ⭐⭐ 2 bintang | 3 per kecamatan (9 total) | Rp10.950 juta | Rp1.550 juta |
| ⭐ 1 bintang | 4 per kecamatan (12 total) | Rp11.550 juta | Rp950 juta |

**Strategi:** Jangan menghabiskan anggaran hanya untuk satu kecamatan. Bagi intervensi secara merata agar ketiga wilayah mencapai target. Gunakan kombinasi pohon, taman, atap hijau, dan sensor.

**Catatan strategi:**
- Satu pemasangan atap hijau menambah 30% cakupan pada satu petak bangunan.
- Beberapa pemasangan dapat dilakukan pada petak atap yang sama sampai cakupannya penuh.
- Angka strategi merupakan panduan awal. Tetap periksa indikator RTH, Humidex, dan cakupan sensor di dalam game.
- Sisa anggaran menentukan bintang setelah seluruh target kemenangan terpenuhi.

## 💡 Tips Bermain

- Pasang sensor agar cakupan monitoring mencapai minimal 50%.
- Kombinasikan pohon dan taman untuk meningkatkan RTH publik.
- Gunakan atap hijau untuk menambah efek pendinginan tanpa mengorbankan RTH publik.
- Perhatikan lokasi pembangunan: pohon hanya bisa ditanam di jalan, sedangkan taman dan atap hijau hanya bisa dibangun di bangunan.
- Pantau anggaran sebelum melakukan intervensi.
- Pada skenario tiga kecamatan, usahakan kemajuan yang seimbang di seluruh wilayah.
- Gunakan tombol `Z` jika ingin membatalkan pembangunan terakhir.

## 📊 Membaca Informasi pada Dashboard

Selama permainan, kamu dapat memantau:

- **Anggaran tersisa:** dana yang masih tersedia.
- **Humidex:** rata-rata tingkat panas wilayah.
- **Target tercapai:** jumlah kecamatan yang sudah memenuhi seluruh persyaratan.
- **Skor dampak:** hasil intervensi berdasarkan penurunan Humidex dan kepadatan penduduk.
- **Efisiensi kebijakan:** informasi RTH, cakupan atap hijau, jumlah taman, dan penurunan Humidex.

## ⚠️ Catatan

Sejuk Timur merupakan simulator edukasi untuk memperkenalkan strategi pengurangan panas perkotaan.

Perhitungan biaya, pendinginan, dan perubahan kondisi lingkungan merupakan penyederhanaan untuk kebutuhan simulasi, bukan prediksi teknis atau hasil kalibrasi lapangan.

---

**Selamat bermain, dan bantu buat Surabaya Timur lebih sejuk! 🌱**