# YANKI: Enkaz Dinleme Ağı

> Geri satın alamadığımız tek şey zaman.

Enkaz altındaki sesleri yapay zekâ ile ayıklayan, sınıflandıran ve konumlandıran akustik sensör ağı için etkileşimli demo. GAZİ AI TECH 2026, AI-TECH-427-3.

**Canlı demo:** https://tugba250.github.io/yanki/

## Özellikler

- Sentetik enkaz sesleri (yetişkin, çocuk, SOS vurma, düşen moloz, kedi) ve saha gürültüsü (ekskavatör, jeneratör, kalabalık)
- STFT tabanlı gürültü ayıklama, önce/sonra spektrogram ve dinleme
- Ses sınıflandırma, çocuk sesi olasılığı ve vurma ritmi (SOS) analizi
- Kalabalık konuşması algılanınca güveni düşürüp ekip doğrulaması isteme
- Çağrı-cevap doğrulaması: sistem enkaza “Duyuyorsan üç kez vur” der, üç düzenli vuruşla gelen cevabı tanıyıp kişinin canlı ve bilinçli olduğunu doğrular; doğrulanan kişi öncelik listesinde en üste çıkar
- Nöbetçi mod: ekip ayrılınca düğümler enkazda kalır, dinlemeyi sürdürür ve 15 dakikada bir otomatik çağrı yapar; sesi çıkmayan, sonradan kendine gelen kişi cevap verirse ekibe alarm gider
- Varış zamanı farkıyla konumlandırma, belirsizlik bölgesi ve sonraki düğüm önerisi
- Senaryo modu: 1 dakikalık otomatik kullanım akışı

## Çalıştırma

Kurulum gerekmez. `index.html` dosyasını tarayıcıda açman yeterli. VS Code'da **Live Server** eklentisiyle de açabilirsin.

## Dosyalar

| Dosya | İçerik |
| --- | --- |
| `index.html` | Sayfa yapısı |
| `style.css` | Görünüm |
| `app.js` | Model, simülasyon ve arayüz mantığı |

## Not

Gürültü ayıklama demoda klasik spektral çıkarmayla yapılır; projede Conv-TasNet / U-Net ile yapılacaktır. Sınıflandırma ses özelliklerine dayalı bir demo modelidir. Sesler ve saha kurgusaldır.
