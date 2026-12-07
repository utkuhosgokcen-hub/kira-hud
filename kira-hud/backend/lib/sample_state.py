"""Editable sample data for KIRA — every module reads from this single JSON shape."""
from datetime import datetime, timedelta, timezone

from models.kira import (
    Draft, FeedItem, Indicators, KiraState, Mail, News, NewsItem, Phone, SystemAction, Weather,
)


def _ago(minutes: int) -> str:
    return (datetime.now(timezone.utc) - timedelta(minutes=minutes)).isoformat()


def build_sample_state() -> KiraState:
    return KiraState(
        core="idle",
        context_mode="normal",
        indicators=Indicators(),
        weather=Weather(
            city="İstanbul",
            temp_c=19,
            feels_like_c=17,
            high_c=22,
            low_c=14,
            condition="Parçalı bulutlu",
            condition_key="partly",
            precipitation_pct=30,
            wind_kmh=18,
            humidity_pct=64,
            advice="Akşama doğru serinliyor ve hafif rüzgâr var. Çıkarken ince bir ceket al, şemsiye şimdilik şart değil.",
        ),
        mails=[
            Mail(sender="Elif Kaya · Proje Ekibi", subject="Sunum son hali", summary="Cuma toplantısı için sunumun son hali ekte. Bütçe slaytına onay bekliyor.", priority="high", time=_ago(25)),
            Mail(sender="Garanti BBVA", subject="Kart ekstreniz hazır", summary="Mayıs dönemi ekstresi oluştu, son ödeme tarihi 12 Haziran.", priority="normal", time=_ago(90)),
            Mail(sender="Steam", subject="İstek listendeki oyun indirimde", summary="İstek listendeki bir oyun %40 indirimde, kampanya pazar gece bitiyor.", priority="normal", time=_ago(180)),
        ],
        news=News(
            city_name="İstanbul",
            general=[
                NewsItem(title="Merkez Bankası faiz kararını açıkladı", summary="Politika faizi sabit bırakıldı; piyasalar kararı sakin karşıladı.", tag="Ekonomi"),
                NewsItem(title="Yerli yapay zekâ modeline yeni sürüm", summary="Türkçe dil modeli daha hızlı ve daha az kaynakla çalışan sürümle güncellendi.", tag="Teknoloji"),
                NewsItem(title="Milli takım kadrosu belli oldu", summary="Hazırlık maçları için 26 kişilik kadro açıklandı, iki yeni isim var.", tag="Spor"),
                NewsItem(title="Hafta sonu yağış uyarısı", summary="Batı illerinde cumartesi öğleden sonra sağanak bekleniyor.", tag="Hava"),
            ],
            city=[
                NewsItem(title="Metroda yeni hat açılışı", summary="Kadıköy yönündeki yeni istasyon pazartesi sabahı hizmete giriyor.", tag="Ulaşım"),
                NewsItem(title="Boğaz'da sis nedeniyle trafik", summary="Sabah saatlerinde gemi geçişleri bir süre durduruldu, şimdi normal.", tag="Şehir"),
                NewsItem(title="Hafta sonu açık hava konseri", summary="Maçka Parkı'nda ücretsiz caz konseri cumartesi 19:00'da.", tag="Etkinlik"),
            ],
        ),
        actions=[
            SystemAction(title="Yedekleme tamamlandı", detail="Belgeler klasörü · 2,4 GB", status="success", source="pc", time=_ago(8)),
            SystemAction(title="Çalışma bağlamı yüklendi", detail="VS Code, Spotify Focus listesi açıldı", status="info", source="context", time=_ago(42)),
            SystemAction(title="GPU sıcaklığı yükseldi", detail="78°C · fan profili dengeli moda alındı", status="warning", source="pc", time=_ago(75)),
            SystemAction(title="Telefon köprüsü bağlandı", detail="Pixel 8 · yerel ağ", status="success", source="phone", time=_ago(130)),
        ],
        draft=Draft(
            platform="whatsapp",
            recipient="Annem",
            body="Akşam 8 gibi oradayım, bir şey almamı ister misin? 🙂",
            created_at=_ago(5),
        ),
        feed=[
            FeedItem(kind="note", text="Cuma'dan önce sunum bütçe slaytına bak.", created_at=_ago(15)),
            FeedItem(kind="command", text="Akşam 11'de gece moduna geç", created_at=_ago(60)),
        ],
        phone=Phone(device_name="Pixel 8", battery_pct=72, ping_ms=24),
    )
