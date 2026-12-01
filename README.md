# 3D Script Converter

Static web app untuk Vercel. Editor menjalankan HTML/CSS/JS di preview iframe. Three.js scene dapat diekspor menjadi OBJ+MTL, FBX, GLB, atau STL. Preview HTML dapat diambil sebagai PNG/JPG/WebP atau direkam menjadi WebM.

## Deploy ke Vercel

1. Ekstrak ZIP.
2. Upload folder project ke repository GitHub.
3. Di Vercel pilih Add New Project lalu import repository.
4. Framework Preset: Other.
5. Build Command: kosongkan.
6. Output Directory: `.`.
7. Deploy.

Tidak memerlukan server backend atau environment variable untuk fitur dasar.

## Jalankan lokal

Jalankan server statis dari folder ini, misalnya:

```bash
python -m http.server 8080
```

Buka `http://localhost:8080`.

## Cara export model 3D

Scene Three.js harus dibuat di tab JavaScript, lalu expose scene:

```js
window.exportScene = scene;
```

Tekan Render, lalu pilih format di Export Center.

## Cara export media

Render HTML/CSS/JS terlebih dahulu. Pilih PNG, JPG, atau WebP untuk gambar. Untuk video, pilih durasi dan FPS lalu tekan Record video. Video dibuat sebagai WebM melalui MediaRecorder.

## Batasan teknis

- HTML/CSS biasa tidak dikonversi menjadi geometri 3D. Export model hanya mengambil objek dari scene Three.js.
- OBJ/MTL tidak menyimpan semua fitur material PBR, shader, animasi, atau skeleton.
- FBX memakai exporter pihak ketiga @needle-tools/fbx-exporter yang dimuat saat format FBX dipilih. Dukungan fitur bergantung pada versi library dan jenis objek.
- GLB lebih cocok untuk mempertahankan material PBR dasar, tetapi shader khusus tetap tidak dijamin.
- STL hanya menyimpan geometri, bukan warna atau material.
- Screenshot memakai html2canvas. Konten lintas-origin, video, iframe lintas-origin, dan beberapa efek CSS/WebGL mungkin tidak tertangkap sempurna.
- Video WebM dibuat dengan mengambil frame preview berulang kali. Ini bukan perekam layar native dan performanya bergantung pada perangkat/browser.
- Browser harus mendukung WebGL, module imports, MediaRecorder, dan canvas captureStream.
- CDN eksternal digunakan untuk Three.js exporters, @needle-tools/fbx-exporter (khusus FBX), html2canvas, JSZip, Lucide, dan font. Internet diperlukan.
- Kode yang dimasukkan pengguna dijalankan dalam iframe sandbox. Jangan menjalankan kode sumber yang tidak dipercaya.
