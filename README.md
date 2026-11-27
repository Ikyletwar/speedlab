<img src="assets/banner.svg" alt="Speedlab — slowed, sped up, pitch-lock, dan reverb audio langsung di browser" width="1200">

<p align="center">
  <a href="https://Ikyletwar.github.io/speedlab/"><strong>LANJUTKAN KE LIVE DEMO →</strong></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/stack-vanilla%20JS-f7df1e?style=flat-square&amp;logo=javascript&amp;logoColor=000" alt="Stack: vanilla JavaScript">
  <img src="https://img.shields.io/badge/audio-Web%20Audio%20API-c64f2e?style=flat-square" alt="Web Audio API">
  <img src="https://img.shields.io/badge/privacy-100%25%20local-171817?style=flat-square" alt="100% lokal">
  <img src="https://img.shields.io/badge/build-none-66645f?style=flat-square" alt="Tanpa build step">
  <img src="https://img.shields.io/badge/GitHub%20Pages-live-0a66c2?style=flat-square&amp;logo=github" alt="GitHub Pages live">
</p>

# SPEEDLAB

> **Musikmu, di tempo mana pun.** Pelambat, percepat, atau ubah tempo tanpa menggeser nada. Dengarkan hasilnya secara realtime, lalu unduh sebagai MP3 atau WAV — seluruhnya terjadi di browser, tanpa unggah berkas ke server mana pun.

Speedlab adalah studio audio minimalis yang berjalan sepenuhnya di sisi klien. Tidak ada framework, tidak ada bundler, tidak ada backend, tidak ada akun, tidak ada cookie, tidak ada telemetri. Yang ada hanyalah `index.html`, stylesheet, satu berkas JavaScript, dan encoder MP3 vendored.

---

## Daftar isi

- [Ringkasan](#ringkasan)
- [Fitur](#fitur)
- [Cara pakai](#cara-pakai)
- [Tiga langkah](#tiga-langkah)
- [Preset & shortcut](#preset--shortcut)
- [Arsitektur audio](#arsitektur-audio)
- [Bedah implementasi](#bedah-implementasi)
- [Peta fungsi](#peta-fungsi)
- [Desain UI & motion](#desain-ui--motion)
- [Aksesibilitas](#aksesibilitas)
- [Performa](#performa)
- [Verifikasi](#verifikasi)
- [Kompatibilitas](#kompatibilitas)
- [Struktur proyek](#struktur-proyek)
- [Deploy & GitHub Pages](#deploy--github-pages)
- [Troubleshooting](#troubleshooting)
- [FAQ](#faq)
- [Roadmap](#roadmap)
- [Kontribusi](#kontribusi)
- [Catatan teknis](#catatan-teknis)

---

## Ringkasan

| Aspek | Keterangan |
|---|---|
| **Apa** | Editor tempo audio: slowed, sped up, nightcore, pitch-lock, dan reverb |
| **Di mana** | Browser modern (desktop + mobile), termasuk lewat `file://` |
| **Input** | MP3, WAV, M4A, AAC, OGG, FLAC, WebM, Opus |
| **Output** | WAV PCM 16-bit atau MP3 128/192/320 kbps |
| **Rentang tempo** | `0.50×` sampai `2.00×`, resolusi `0.01×` |
| **Privasi** | Berkas tidak pernah meninggalkan perangkat |
| **Instalasi** | Tidak ada — buka `index.html` atau hosting statis mana pun |
| **Ukuran kode** | ~976 bar `app.js`, ~404 bar `styles.css`, ~215 bar `index.html` |

**Prinsip desain:** satu berkas audio masuk, satu berkas audio keluar, dengan kontrol yang terasa langsung — bukan form yang perlu "Apply" dulu.

---

## Fitur

| Fitur | Detail teknis |
|---|---|
| Input audio | Klik untuk memilih atau drag & drop ke seluruh halaman; validasi berdasarkan `file.type` dan ekstensi |
| Kontrol kecepatan | Slider `0.5–2.0`, tombol `−`/`+` (`0.05×`), input angka presisi, dan output `<output>` yang sinkron |
| Preset | `0.5× Very slow`, `0.7× Slowed + reverb`, `1.0× Normal`, `1.3× Sped up`, `1.6× Nightcore` |
| Mode nada | **Ikut kecepatan** (resampling, efek slowed/nightcore) atau **Tetap sama** (phase vocoder) |
| Reverb | `0–100%`, impulse response stereo yang dibangkitkan saat runtime |
| Pratinjau | Putar/jeda, stop, seek dengan klik pada waveform, volume, indikator waktu `m:ss` |
| Visualisasi | Dua lapis waveform: puncak audio asli vs hasil, dengan playhead dan grid tengah |
| Update realtime | Kecepatan & reverb langsung terdengar tanpa render ulang atau restart playback |
| Render cerdas | Mode pitch-lock dirender dengan debounce 140 ms dan buffer lama dipakai sampai versi baru siap |
| Ekspor | WAV PCM 16-bit little-endian atau MP3 via lamejs; nama berkas deskriptif otomatis |
| Shortcut | `Space` = putar/jeda, `←`/`→` = mengubah kecepatan `0.05×` |
| Responsive | Breakpoint `980px`, `720px`, `460px` — tanpa horizontal overflow |
| Motion | Reveal saat masuk, transisi halus, `prefers-reduced-motion` dihormati |
| Aksesibilitas | `skip-link`, `aria-live`, `radiogroup`, label form, fokus terlihat, kontras tinggi |

---

## Cara pakai

<details open>
<summary><strong>⚡ Jalankan dalam 10 detik</strong></summary>

Buka langsung berkasnya di browser:

```text
/home/nihongo/Dokumen/Default Project/speedlab/index.html
```

Atau, untuk perilaku yang paling mirip dengan produksi:

```bash
cd "Default Project/speedlab"
python3 -m http.server 8765
```

Lalu buka <http://localhost:8765>. Alternatif lain:

```bash
npx serve .
# atau
php -S localhost:8765
```

Tidak ada `npm install`, tidak ada variabel lingkungan, tidak ada API key. Semua aset — termasuk encoder MP3 — sudah ada di dalam folder proyek.

</details>

<details>
<summary><strong>🌐 Memakai versi GitHub Pages</strong></summary>

Buka <https://Ikyletwar.github.io/speedlab/> di browser apa pun. Tidak perlu mengunduh apa pun: halaman dan asetnya sudah disajikan sebagai situs statis.

</details>

<details>
<summary><strong>⌨️ Papan ketik & interaksi langsung</strong></summary>

| Aksi | Cara |
|---|---|
| Memilih berkas | Klik area gelombang kosong atau tekan tombol "Taruh audio di sini" |
| Drag & drop | Tarik berkas audio dari file manager ke halaman mana pun |
| Putar / jeda | Tombol **Putar** atau tekan `Space` |
| Mengubah tempo saat diputar | Geser slider — perubahan langsung terdengar, playback tidak restart |
| Pindah posisi | Klik di mana pun pada waveform |
| Preset cepat | Klik salah satu chip preset; status aktif ditandai with border aksen |
| Nada tetap | Pilih radio **Tetap sama**; render phase vocoder berjalan otomatis |
| Unduh | Pilih MP3/WAV + bitrate, lalu klik **Proses & unduh** |

</details>

---

## Tiga langkah

| Langkah | Judul | Detail |
|:---:|---|---|
| **01** | **Masukkan audio** | Seret berkas ke deck atau pilih dari perangkat. Audio didekode di browser dengan `decodeAudioData()` — tidak dikirim ke mana pun. |
| **02** | **Atur tempo** | Geser slider, pakai preset, atau ketik nilai. Putar pratinjau untuk mendengar hasil sebelum mengunduh. |
| **03** | **Unduh hasil** | Pilih MP3 atau WAV. Berkas dibuat di browser dan langsung masuk folder unduhanmu. |

---

## Preset & shortcut

### Matriks preset

| Preset | Speed | Reverb | Mode nada | Karakter |
|---|:---:|:---:|---|---|
| Very slow | `0.50×` | `0%` | Ikut | Setengah kecepatan, nada turun satu oktaf |
| Slowed + reverb | `0.70×` | `28%` | Ikut | Suara "slowed" khas dengan ekor ruang |
| Normal | `1.00×` | `0%` | Ikut | Audio sumber apa adanya |
| Sped up | `1.30×` | `0%` | Ikut | Lebih cepat, nada sedikit naik |
| Nightcore | `1.60×` | `0%` | Ikut | Cepat dan nada naik ~8 semitone |

> Perubahan semitone mengikuti rumus `12 × log2(speed)`. Jadi `0.5×` = `−12` semitone, `1.6×` ≈ `+8.14` semitone.

### Shortcut papan ketik

| Tombol | Efek | Catatan |
|---|---|---|
| `Space` | Putar / jeda | Diabaikan saat fokus ada di input, select, textarea, atau button |
| `←` | Kecepatan `−0.05×` | Nilai dibatasi rentang `0.50–2.00` |
| `→` | Kecepatan `+0.05×` | Nilai dibatasi rentang `0.50–2.00` |

---

## Arsitektur audio

<img src="assets/architecture.svg" alt="Diagram alur pemrosesan audio Speedlab dari berkas hingga unduhan" width="1200">

```text
Berkas → ArrayBuffer → decodeAudioData() → AudioBuffer
                                              │
                    ┌─────────────────────────┴──────────────────────────┐
                    │ Mode "ikut kecepatan"       │ Mode "nada tetap"    │
                    │ playbackRate = speed        │ phase vocoder        │
                    └─────────────────────────┬──────────────────────────┘
                                              │
                                    OfflineAudioContext
                                    ├─ dry gain
                                    └─ convolver → wet gain (reverb)
                                              │
                                    AudioBuffer hasil
                                    ├─ encodeWav() → Blob audio/wav
                                    └─ encodeMp3() → Blob audio/mpeg
```

---

## Bedah implementasi

<details open>
<summary><strong>1. Pratinjau realtime — mengapa tidak ada jeda</strong></summary>

Saat audio sedang diputar, slider kecepatan dan reverb langsung diterapkan pada graph Web Audio yang hidup:

- `playbackRate` → `setTargetAtTime(speed, now, 0.015)`
- `dry gain` → `setTargetAtTime(1 − 0.45 × amount, now, 0.02)`
- `wet gain` → `setTargetAtTime(0.85 × amount, now, 0.02)`
- `master gain` → `setTargetAtTime(volume, now, 0.015)`

Tidak ada `OfflineAudioContext` yang dijalankan ulang, tidak ada `source.stop()` / `source.start()`. Karena itu tidak ada click, tidak ada restart, dan posisi putar tetap kontinu.

Posisi disimpan dalam **detik buffer sumber**, lalu dipetakan ke timeline hasil dengan `posisi / speed`. Playhead waveform tetap mulus karena `ratio = posisi_buffer / durasi_buffer`.

</details>

<details>
<summary><strong>2. Mode "ikut kecepatan" — resampling murni</strong></summary>

`AudioBufferSourceNode.playbackRate` melakukan resampling:

```text
durasi_akhir = durasi_asli / speed
pergeseran_nada = 12 × log2(speed) semitone
```

Ini adalah suara khas slowed (nada turun) dan nightcore/sped up (nada naik). Kualitas tidak terkompromi karena tidak ada time-stretch — sampel dibaca lebih cepat atau lebih lambat dari clock aslinya.

</details>

<details>
<summary><strong>3. Mode "nada tetap" — phase vocoder</strong></summary>

Implementasi FFT radix-2 1024 titik di `fft()`:

| Parameter | Nilai |
|---|---|
| FFT size | `1024` |
| Jendela | Hann |
| `analysisHop` | `128` |
| `synthesisHop` | `round(128 / speed)` |
| Tracking phase | Akumulasi per-bin `delta`, di-unwrap, lalu diterapkan pada hop sintesis |
| Rekonstruksi | IFFT + overlap-add |

Hasilnya: tempo berubah, tinggi nada dipertahankan. Mode ini lebih berat secara komputasi karena berjalan per frame di main thread.

Saat mode ini aktif dan pengaturan berubah:

1. Render dijadwalkan ulang dengan **debounce 140 ms** (`scheduleRender()`).
2. Buffer lama tetap dipakai sementara.
3. Setelah render selesai, posisi relatif dipetakan ke buffer baru.
4. Playback dilanjutkan tanpa kehilangan posisi.

Selama menunggu, pratinjau terdengar sebagai resampling biasa, lalu "dikoreksi" menjadi pitch-preserved begitu buffer baru tersedia.

</details>

<details>
<summary><strong>4. Reverb — impulse response sintetis</strong></summary>

Impulse response stereo dua kanal dibangkitkan saat runtime oleh `createImpulseResponse()`:

- Noise putih dengan peluruhan eksponensial `decay = 2.8`
- Panjang `1,7 detik × amount`
- Dua kanal sedikit berbeda agar terasa luas
- Dicampur di `OfflineAudioContext` lewat `ConvolverNode`

Rasio jalur:

```text
dry = 1 − 0.45 × amount
wet = 0.85 × amount
tail = 1,7 detik × amount
```

</details>

<details>
<summary><strong>5. Waveform — dua lapis puncak</strong></summary>

`computePeaks()` mereduksi buffer menjadi `900` bin puncak (max absolut per bin). `drawWaveform()` menggambar:

- garis asli (tipis, warna netral),
- garis hasil (aksen merah bata),
- grid tengah,
- playhead mengikuti posisi relatif,
- empty state saat puncak belum siap.

Canvas digambar ulang pada `ResizeObserver` (fallback `resize`) dan setiap frame playback via `requestAnimationFrame`.

</details>

<details>
<summary><strong>6. Encoder & penamaan berkas</strong></summary>

**WAV** — `encodeWav()`: header RIFF 44 byte, PCM 16-bit little-endian, interleave per channel, konversi dari float dengan `floatToInt16()`.

**MP3** — `encodeMp3()`:

```js
new lamejs.Mp3Encoder(channelCount, sampleRate, bitrate)
```

- blok `1152` sample per channel,
- setiap potongan `encodeBuffer()` disalin ke `Uint8Array` baru sebelum dikumpulkan, karena encoder menggunakan ulang buffer internalnya,
- `flush()` dipanggil di akhir.

Semua `AudioContext` dan `OfflineAudioContext` dibuat dengan `sampleRate: 44100` agar cocok dengan tabel sample rate lamejs.

**Pola nama unduhan:**

```text
<nama-asli>-<slowed|sped-up|normal>-<nilai>x[-pitch][-rvN>.<ekstensi>
```

Contoh: `lagu-slowed-0.70x-rv28.mp3`, `beat-sped-up-1.60x-pitch.wav`.

</details>

---

## Peta fungsi

<details>
<summary><strong>Lihat daftar fungsi utama di <code>app.js</code></strong></summary>

| Grup | Fungsi | Peran |
|---|---|---|
| Util | `getCtx`, `formatTime`, `formatBytes`, `clampSpeed`, `speedTag` | Inisialisasi audio context, format tampilan, normalisasi nilai |
| State | `settingsKey`, `isPreviewCurrent`, `previewBuffer`, `previewRate`, `wetAmount` | Menentukan apakah pratinjau memakai buffer asli atau hasil render |
| UI | `setStatus`, `updateRangeFill`, `updateDurationHint`, `updateTransport`, `updateTime` | Sinkronisasi DOM dengan state |
| Input | `loadFile`, `computePeaks`, `drawWaveform` | Dekode, ekstraksi puncak, visualisasi canvas |
| Playback | `startSource`, `stopSource`, `applyLiveSettings`, `tick`, `togglePlay`, `stopPlayback`, `seekTo` | Graph audio, pratinjau realtime, loop `requestAnimationFrame` |
| DSP | `fft`, `timeStretchBuffer`, `createImpulseResponse` | Phase vocoder, reverb sintetis |
| Render | `buildProcessedBuffer`, `scheduleRender`, `refreshPreview` | Offline render + debounce + migrasi posisi |
| Ekspor | `floatToInt16`, `encodeWav`, `encodeMp3`, `buildFilename`, `triggerDownload`, `handleDownload` | Encoding dan unduhan |
| Kontrol | `setSpeed`, `setReverb`, `markPreset`, `bindEvents`, `init` | Event binding dan inisialisasi |

Seluruh logika dibungkus dalam IIFE dengan `'use strict'` — tidak ada variabel global yang bocor.

</details>

---

## Desain UI & motion

| Prinsip | Implementasi |
|---|---|
| **Editorial minimalis** | Palet kertas hangat `#f4f1ea`, tinta `#171817`, aksen hemat `#c64f2e` |
| **Tipografi** | Serif untuk judul, sans untuk antarmuka, monospace untuk data teknis — semuanya font sistem, tanpa request eksternal |
| **Whitespace** | Hero lapang, grid disiplin, ritme vertikal teratur, divider tipis |
| **Deck kontras** | Panel gelap `#171817` untuk area pratinjau sebagai fokus visual |
| **State interaktif** | Hover, focus-visible (`outline` aksen), active, disabled (fieldset & tombol unduh), loading (status line), empty (`wave-empty`), error (`setStatus(..., true)`) |
| **Motion** | `@keyframes rise` untuk reveal, `cubic-bezier(.22, 1, .36, 1)` untuk transisi, durasi `0.15–0.7s` |
| **Reduced motion** | `@media (prefers-reduced-motion: reduce)` mematikan reveal/scroll behavior; SVG aset juga mengikuti preferensi yang sama |
| **Responsive** | `980px` (grid dua kolom), `720px` (tumpuk), `460px` (kontrol ringkas) |
| **Biaya animasi** | Hanya `transform` dan `opacity`; tanpa layout thrash pada loop playback |

> Animasi di README (spanduk dan diagram alur) memakai SVG + CSS keyframes, bukan GIF atau JavaScript. Keduanya otomatis diam jika pengguna mengaktifkan *reduce motion*.

---

## Aksesibilitas

<details open>
<summary><strong>Checklist yang sudah dipenuhi</strong></summary>

- [x] `lang="id"` pada `<html>`
- [x] `<a class="skip-link">` untuk lompat ke studio
- [x] `aria-labelledby` pada setiap `<section>` dan `<fieldset>`
- [x] `aria-live="polite"` untuk status deck, render note, export note, dan status line
- [x] `role="radiogroup"` untuk mode nada dan format unduhan
- [x] `role="img"` + `aria-label` pada canvas waveform
- [x] Label eksplisit pada semua input, select, dan output
- [x] `aria-label` pada tombol ikon (play, stop, step `−`/`+`)
- [x] Fokus terlihat dengan `:focus-visible`
- [x] Kontras teks memenuhi AA pada palet terang dan gelap
- [x] `disabled` sungguhan pada `<fieldset>` dan tombol unduh sebelum ada berkas
- [x] `<noscript>` fallback
- [x] Tidak ada dependensi font atau ikon eksternal

</details>

---

## Performa

| Strategi | Dampak |
|---|---|
| Resampling untuk mode "ikut" | Tanpa FFT — hampir instan, bahkan untuk berkas panjang |
| Pratinjau realtime | `setTargetAtTime()` menghindari restart source dan alokasi buffer baru |
| Debounce render 140 ms | Satu render untuk serangkaian perubahan slider |
| Token render (`renderToken`) | Render lama yang sudah kedaluwarsa dibuang hasilnya |
| `900` bin puncak | Waveform ringan, digambar ulang tanpa menyimpan semua sampel visual |
| Canvas + `requestAnimationFrame` | Playhead halus tanpa menyentuh DOM layout tiap frame |
| Encoder vendored | Tidak ada round-trip CDN; bekerja offline dan dari `file://` |
| Pemuatan font sistem | Nol FOIT/FOUT dan nol request jaringan tambahan |

**Trade-off yang disadari:** mode "nada tetap" memproses frame di main thread. Untuk berkas sangat panjang, ini dapat memakan waktu beberapa detik. Mode "ikut kecepatan" adalah jalur cepat yang disarankan untuk pratinjau eksploratif.

---

## Verifikasi

| Pengujian | Hasil |
|---|---|
| Sine 440 Hz 8 s, `0.50×`, mode ikut → MP3 | durasi `16.04 s`, nada `220 Hz` |
| Sine 440 Hz 8 s, `0.50×`, mode tetap → WAV | durasi `16.00 s`, nada `440 Hz` |
| Sine 440 Hz 8 s, `1.60×` + reverb `30%` → MP3 | durasi `5.54 s` (termasuk tail `0.51 s`), nada `704 Hz` |
| Slider `0.80×` saat diputar (mode ikut) | `playbackRate.setTargetAtTime(0.8, …, 0.015)` dipanggil, status tetap `is-playing`, tanpa restart |
| Slider reverb `40%` saat diputar | `dry 0.82 / wet 0.34` via `setTargetAtTime(…, 0.02)`, playback tidak restart |
| Pindah mode saat diputar | Posisi relatif terjaga, render selesai ~`1,1 s` untuk berkas 8 s |
| Sine 440 Hz 8 s, `0.80×`, mode tetap + reverb `40%` → WAV | durasi `10.68 s`, nada `439–440 Hz` |
| Sine 440 Hz 8 s, `0.80×`, mode ikut + reverb `40%` → WAV | durasi `10.68 s`, nada `352 Hz` |
| Input stereo 3 s → MP3 | `2` channel, `44.1 kHz` |
| Lighthouse | Accessibility `1.00` · Best Practices `1.00` · SEO `1.00`, `0` failure |
| Responsive `390 / 768 / 1440 px` | Tidak ada horizontal overflow |
| Akses dari `file://` | Berhasil, encoder MP3 termuat |
| Console browser | `0` error |

---

## Kompatibilitas

| Platform | Status |
|---|---|
| Chrome / Chromium | ✅ |
| Edge | ✅ |
| Firefox | ✅ |
| Safari desktop | ✅ |
| iOS Safari | ✅ |
| Android Chrome | ✅ |

Bergantung pada Web Audio API + `OfflineAudioContext`, yang tersedia di semua browser modern. Service worker **tidak** dipakai — aplikasi sudah sepenuhnya lokal sehingga tidak perlu cache.

---

## Struktur proyek

```text
speedlab/
├── index.html            # Struktur UI, dropzone, deck, konsol kontrol
├── styles.css            # Sistem desain editorial, state, responsive, reduced-motion
├── app.js                # Dekode, time-stretch, reverb, pratinjau, encoder WAV/MP3
├── vendor/
│   └── lame.min.js       # Encoder MP3 lamejs 1.2.1 (vendored, bukan CDN)
├── assets/
│   ├── banner.svg        # Spanduk README dengan waveform beranimasi
│   └── architecture.svg  # Diagram alur dengan connector beranimasi
└── README.md             # Dokumentasi ini
```

---

## Deploy & GitHub Pages

Repository: [`Ikyletwar/speedlab`](https://github.com/Ikyletwar/speedlab) · Branch: `main` · Source: `/ (root)`

| Langkah | Perintah / tindakan |
|---|---|
| 1. Clone | `git clone https://github.com/Ikyletwar/speedlab.git` |
| 2. Edit | Ubah file mana pun di folder tersebut |
| 3. Commit | `git add . && git commit -m "deskripsi perubahan"` |
| 4. Push | `git push origin main` |
| 5. Deploy | Pages otomatis rebuild dari branch `main`, root folder |

URL produksi: **<https://Ikyletwar.github.io/speedlab/>**

Untuk memeriksa status Pages lewat CLI:

```bash
gh api repos/Ikyletwar/speedlab/pages --jq '.status + " → " + .html_url'
```

Karena situs ini murni statis, tidak ada workflow Actions, tidak ada environment variable, dan tidak ada biaya hosting.

---

## Troubleshooting

<details>
<summary><strong>Berkas tidak bisa dibuka / decoder gagal</strong></summary>

Pastikan ekstensinya termasuk `mp3`, `wav`, `m4a`, `aac`, `ogg`, `oga`, `flac`, `webm`, atau `opus`. Sebagian codec (khususnya FLAC dan ALAC di M4A) bergantung pada dukungan decoder bawaan browser. Jika gagal, coba konversi ke MP3 atau WAV lalu muat ulang.

</details>

<details>
<summary><strong>Pratinjau terdengar tapi tidak berubah saat slider digeser</strong></summary>

Pada mode **Tetap sama**, perubahan memicu render phase vocoder. Saat render berjalan, dengarkan hasil sementara berupa resampling; setelah selesai, status akan berubah dan audio dikoreksi. Pada mode **Ikut kecepatan**, perubahan bersifat instant.

</details>

<details>
<summary><strong>MP3 gagal dibuat</strong></summary>

Pastikan `vendor/lame.min.js` ikut ter-copy saat deploy dan termuat sebelum `app.js`. Cek panel Network/Console: skrip harus berstatus `200` dan `lamejs` harus tersedia. Ekspor WAV tidak membutuhkan encoder ini.

</details>

<details>
<summary><strong>Audio terputus di akhir</strong></summary>

Jika reverb aktif, akhir audio memang sengaja diperpanjang tail hingga `1,7 detik × amount`. Ini perilaku normal, bukan bug.

</details>

<details>
<summary><strong>Halaman kosong saat dibuka dari GitHub Pages</strong></summary>

Tunggu beberapa detik setelah push pertama — build Pages biasanya selesai dalam 1–2 menit. Pastikan URL mengarah ke `/speedlab/` (dengan slash di akhir) agar path relatif `styles.css`, `app.js`, dan `assets/` resolving dengan benar.

</details>

---

## FAQ

<details>
<summary><strong>Apakah berkas saya diunggah ke server?</strong></summary>

Tidak. `decodeAudioData()`, DSP, dan encoding seluruhnya terjadi di browser. Tidak ada `fetch()` yang mengirim audio ke mana pun.

</details>

<details>
<summary><strong>Apakah bisa dipakai offline?</strong></summary>

Ya. Buka `index.html` dari disk, atau hosting statis lokal. Semua aset tersimpan di repository, termasuk encoder MP3.

</details>

<details>
<summary><strong>Apa beda "Ikut kecepatan" dan "Tetap sama"?</strong></summary>

"Ikut kecepatan" mengubah tempo **dan** nada — inilah suara slowed/nightcore. "Tetap sama" mengubah tempo saja; nada dipertahankan lewat phase vocoder, mirip *time-stretch* di DAW.

</details>

<details>
<summary><strong>Mengapa MP3 320 kbps tidak otomatis dipilih?</strong></summary>

Default adalah `192 kbps` sebagai keseimbangan ukuran dan kualitas. Pilih `320 kbps` untuk hasil final jika ukuran berkas bukan masalah.

</details>

<details>
<summary><strong>Apakah bisa dipakai untuk podcast atau audio panjang?</strong></summary>

Bisa. Untuk berkas sangat panjang dengan mode "Tetap sama", proses render lebih lama. Mode "Ikut kecepatan" jauh lebih ringan.

</details>

---

## Roadmap

- [ ] Export FLAC / OGG lewat encoder vendored tambahan
- [ ] Batch processing beberapa berkas sekaligus
- [ ] Loop-region dan fade in/out sebelum ekspor
- [ ] Preset yang bisa disimpan ke `localStorage`
- [ ] Detail spektrum (FFT view) di samping waveform
- [ ] Worker thread untuk phase vocoder agar main thread tetap responsif
- [ ] Unduhan lewat File System Access API

---

## Kontribusi

1. Fork repository ini.
2. Buat branch: `git checkout -b fitur/nama-fitur`.
3. Jaga gaya kode yang ada: IIFE, `'use strict'`, `const`/`let`, CSS custom properties.
4. Uji di minimal Chrome dan Firefox, pada viewport `390px` dan `1440px`.
5. Pastikan tidak ada request jaringan baru tanpa alasan yang jelas.
6. Buat pull request dengan deskripsi perubahan dan hasil verifikasi.

Laporan bug sebaiknya menyertakan: browser + versi, format & durasi berkas, mode nada, nilai speed/reverb, dan pesan di console.

---

## Catatan teknis

- File sangat panjang dengan mode "nada tetap" membutuhkan waktu pemrosesan lebih lama karena phase vocoder berjalan per frame di main thread.
- Reverb menambah tail di akhir audio sesuai besaran yang dipilih.
- `AudioContext` dibuat sekali dan dipakai ulang; `sampleRate` dipaksa `44100` untuk kompatibilitas lamejs, dengan fallback jika browser menolak.
- Encoder MP3 menyalin tiap potongan hasil `encodeBuffer()` karena buffer internal encoder dipakai ulang.
- Tidak ada framework, tidak ada bundler, tidak ada telemetri — sengaja.

---

<p align="center">
  <strong>Speedlab</strong> · Dibuat untuk slowed, sped up, dan segala tempo di antaranya.<br>
  <a href="https://Ikyletwar.github.io/speedlab/">Live demo</a> ·
  <a href="https://github.com/Ikyletwar/speedlab">Repository</a>
</p>
