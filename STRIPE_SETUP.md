# Stripe Ödeme Sistemi Kurulumu

Bu doküman Antre marketplace için Stripe ödeme sisteminin kurulumunu ve kullanımını açıklar.

## Özellikler

- **İlan Yayınlama Ücreti**: $50 (LISTING_FEE)
- **Başarı Komisyonu**: Satış tutarının %5'i (SUCCESS_FEE)
- Güvenli ödeme işlemleri (Payment Intents)
- Webhook desteği ile otomatik durum güncellemeleri
- Ödeme geçmişi ve fatura takibi

## Çevre Değişkenleri

`.env` dosyasına aşağıdaki değişkenleri ekleyin:

```env
# Stripe
STRIPE_PUBLIC_KEY=pk_test_...
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_PRICE_LISTING_FEE=price_...
STRIPE_COMMISSION_PERCENTAGE=5
```

### Test Kartları

Stripe test modunda aşağıdaki kartları kullanabilirsiniz:

| Kart Numarası | Sonuç |
|---------------|-------|
| `4242 4242 4242 4242` | Başarılı ödeme |
| `4000 0000 0000 9995` | Reddedilen ödeme (declined) |
| `4000 0000 0000 3220` | 3D Secure gerektiren ödeme |

- Geçerlilik tarihi: Herhangi bir gelecek tarih (örn: 12/25)
- CVC: Herhangi 3 haneli (örn: 123)

## Webhook Kurulumu

### 1. Stripe Dashboard'da Webhook Oluşturma

1. [Stripe Dashboard](https://dashboard.stripe.com/webhooks) gidin
2. "Add endpoint" butonuna tıklayın
3. Endpoint URL: `https://your-api.com/api/payments/webhook`
4. Events to listen:
   - `payment_intent.succeeded`
   - `payment_intent.payment_failed`
   - `checkout.session.completed`

### 2. Webhook Secret Alma

Webhook oluşturulduktan sonra "Signing secret" değerini kopyalayın ve `STRIPE_WEBHOOK_SECRET` olarak `.env` dosyanıza ekleyin.

### 3. Local Geliştirme (Stripe CLI)

Lokal geliştirme için Stripe CLI kullanabilirsiniz:

```bash
# Stripe CLI kurulumu
brew install stripe/stripe-cli/stripe

# Login
stripe login

# Webhook forwarding başlatma
stripe listen --forward-to localhost:3001/api/payments/webhook
```

Bu komut size bir webhook signing secret verecek, onu `.env` dosyanıza ekleyin.

## API Endpoints

### POST `/api/payments/create-listing-payment`
İlan yayınlama ücreti için ödeme başlatır.

**Body:**
```json
{
  "listingId": "uuid"
}
```

**Response:**
```json
{
  "clientSecret": "pi_xxx_secret_yyy",
  "paymentIntentId": "pi_xxx",
  "amount": 50
}
```

### POST `/api/payments/create-success-fee`
Başarı komisyonu için ödeme başlatır.

**Body:**
```json
{
  "offerId": "uuid",
  "amount": 100000
}
```

**Response:**
```json
{
  "clientSecret": "pi_xxx_secret_yyy",
  "paymentIntentId": "pi_xxx",
  "amount": 5000,
  "successFee": 5000
}
```

### POST `/api/payments/create-checkout-session`
Redirect tabanlı ödeme için checkout session oluşturur.

**Body:**
```json
{
  "listingId": "uuid",
  "successUrl": "https://app.com/success",
  "cancelUrl": "https://app.com/cancel"
}
```

### GET `/api/payments/my-payments`
Kullanıcının ödeme geçmişini getirir.

### POST `/api/payments/webhook`
Stripe webhook handler.

## Frontend Kullanımı

### Ödeme Formu

```tsx
import { ListingPaymentForm } from '@/components/payment';

function ListingPage() {
  return (
    <ListingPaymentForm
      listingId="listing-uuid"
      listingTitle="Şirket Adı"
      onSuccess={() => console.log('Ödeme başarılı')}
      onCancel={() => console.log('Ödeme iptal')}
    />
  );
}
```

### Ödeme Geçmişi

```tsx
import { PaymentHistory } from '@/components/payment';

function PaymentsPage() {
  return <PaymentHistory />;
}
```

## Ödeme Akışı

### 1. İlan Yayınlama Ücreti

1. Satıcı ilanını gönderir (`PENDING_REVIEW` durumuna geçer)
2. Admin onayladıktan sonra durum `PENDING_REVIEW` olarak kalır
3. Satıcı "Öde" butonuna tıklar
4. Payment Intent oluşturulur
5. Stripe Elements ile kart bilgileri alınır
6. Ödeme başarılı olunca webhook tarafından:
   - İlan durumu `ACTIVE` olur
   - Ödeme kaydı `COMPLETED` olarak işaretlenir
   - Satıcıya bildirim gönderilir

### 2. Başarı Komisyonu

1. Alıcı teklif yapar
2. Satıcı teklifi kabul eder
3. Başarı komisyonu ödemesi başlatılır
4. Ödeme tamamlandıktan sonra:
   - Teklif durumu `ACCEPTED` olur
   - İlan durumu `SOLD` olur

## Güvenlik

- Tüm ödeme işlemleri Stripe tarafından güvenli bir şekilde işlenir
- Kart bilgileri hiçbir zaman sunucularımıza ulaşmaz
- Webhook imzaları doğrulanır
- Yetkilendirme kontrolleri yapılır (kullanıcı sadece kendi ödemelerini görebilir)

## Hata Yönetimi

Ödeme hataları durumunda:
1. Kullanıcıya anlamlı hata mesajları gösterilir
2. Ödeme kaydı `FAILED` olarak işaretlenir
3. Kullanıcı tekrar deneyebilir

## Destek

Sorularınız için: support@antre.co
