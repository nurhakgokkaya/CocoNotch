# CocoNotch v1.1.0 — Windows 10/11 Notch Bar

**CocoNotch**, Nectar ve modern Windows notch / Dynamic Island deneyimlerinden ilham alınarak geliştirilmiş; sade, yüksek performanslı, **28+ özelleştirilebilir temaya**, **çoklu monitör kenar Ses/Parlaklık çubuklarına**, **özel kontrol merkezine**, **canlı medya oynatıcısına** ve **Coco** adlı etkileşimli masaüstü arkadaşına sahip Windows 10/11 Notch Bar uygulamasıdır.

## Öne Çıkan Özellikler (v1.1.0)

- **Çoklu Monitör & Kenara Yapışık Ses/Parlaklık HUD**: Ses ve parlaklık çubukları bağımsız şeffaf overlay pencereleri olarak doğrudan seçili monitörün sol veya sağ kenarına sıfır boşlukla yapışır. Ayarlar > **`Ekranlar`** sekmesindeki etkileşimli yerleşim şeması üzerinden **Notch**, **Ses HUD** ve **Parlaklık HUD** için ayrı monitör ve **Sol / Sağ kenar** seçilebilir; harici monitörlerde DDC/CI, dizüstünde WMI parlaklık kontrolü uygulanır.

- **Coco (Kişisel Masaüstü Arkadaşı)**: Notch içinde yaşayan, fareyi takip eden, müzik çalarken ritme uyan ve özelleştirilebilir kafa karakteri.
  - Özelleştirilebilir **isim**, **4 kişilik modu** (`Neşeli`, `Sakin`, `Enerjik`, `Uykulu`), **8 görünüm** (`Coco Top`, `Neko`, `Pufi`, `Filiz`, `Siber Bot`, `Slime`, `Hoshi`, `Panda`) ve **8 aksesuar**.
  - **Kalp ve Bağ Sistemi**: Tek tıkla 5 kalplik açılım animasyonu, art arda 3+ tıkla **Süper Sevgi** (kalp gözler + gül hale + 9 kalp), çift tıkla 360° dönüş-zıplama ve **5 kademeli bağ seviyesi**.
- **Canlı Medya Kontrolü (WinRT SMTC)**: Chrome, Edge, Spotify, VLC ve diğer Windows medya kaynaklarını otomatik algılar. Albüm kapağı rengine göre dinamik tema vurgusu (`--music-accent`), 3D kapak çevirme geçişi, 5 çubuklu görselleştirici ve anlık ses çubuğu sunar.
- **Özel Kontrol Merkezi (`Kontrol`)**: Ayrı sekmeye sahip, 4 alt görünümlü yönetim paneli:
  - `Hızlı`: Wi-Fi, Bluetooth, Rahatsız Etme, Gece Işığı, Mikrofon, Uyanık Tut, Ekran Görüntüsü, Parlaklık ve Ses kontrolleri + son bildirim özeti.
  - `Bildirimler`: Okunmamış rozet sayacı, WinRT `UserNotificationListener` senkronizasyonu, okundu işaretleme, tek tek kapatma ve test bildirimi.
  - `Mikser`: Windows ses karıştırıcısına göre uygulama bazlı anlık ses ve sessize alma.
  - `Çıkış`: Aktif ses çıkış cihazları arasında hızlı geçiş.
- **Tema Uyumlu Ayrı Ayarlar Penceresi**: Seçtiğiniz 28 hazır temadan veya özel tema stüdyosundan herhangi birine geçtiğinizde (aydınlık/koyu dahil) `CocoNotch Ayarlar` penceresinin tüm yüzeyleri ve vurguları canlı olarak uyum sağlar.
- **Güç Tasarrufu & Sistem İyileştirmeleri**:
  - Uyarlanabilir polling (`700ms` aktif / `1600ms` bekleme), JSON değişim filtreleme (delta dedup), yavaş WMI/Wi-Fi aralıkları ve akıllı saat zamanlayıcısı (`1s` / `10s`).
  - `Davranışlar > Güç Tasarrufu Modu` açıldığında backdrop blur, ortam ışığı ve mevsimsel efektler kapatılır.
- **Windows 11 Beyaz Üst Çizgi Çözümü**: `Electron 40.10.6` (`roundedCorners: false`), `focusable: false` + `showInactive()` yaşam döngüsü, üst iç kenar çizgisinin kaldırılması ve native Win32 `StripWindowChrome` P/Invoke (`WS_CAPTION` temizliği ve DWM öznitelikleri `33/34/35`) ile tam çerçevesiz görünüm.
- **Diğer Modüller**: Takvim / Odak Zamanlayıcısı / Anımsatıcılar, Dosya Rafı ve Pano Geçmişi, Windows Emoji seçici, Hızlı Uygulama Başlatıcı, Sistem Durumu, TR / EN dil desteği.

## Kurulum & Çalıştırma (Windows 10/11)

1. **Hazır Portable Sürüm (Önerilen)**:
   - [Releases](https://github.com/nurhakgokkaya/CocoNotch/releases/tag/v1.0.0) sayfasından `CocoNotch-Windows-x64-Portable.zip` dosyasını indirin ve bir klasöre çıkartın.
   - `CocoNotch.exe` dosyasını çalıştırın (kurulum gerektirmez).
2. **Kaynak Koddan Çalıştırma**:
   ```bash
   npm install
   npm run build
   npm start
   ```
   Veya Windows üzerinde `run-windows.bat` dosyasını çalıştırabilirsiniz.
3. **Windows Portable Paket Oluşturma**:
   ```bash
   npm run build
   npm run package:win
   ```

## Geliştirici Modu (Önizleme)

```bash
npm run dev
```

Tarayıcı önizlemesinde etkileşimli masaüstü simülatörü, tema geçişleri, Coco animasyonları ve kontrol merkezi doğrudan test edilebilir. Native Windows medya/bildirim/ses köprüsü `electron/nativeHost.ps1` üzerinden yalnızca Windows ortamında devreye girer.
