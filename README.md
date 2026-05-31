# FinTracker - Open Banking Finance Tracker

## Огляд

FinTracker — це веб-додаток для трекінгу особистих фінансів з інтеграцією **Open Banking API ПриватБанку (MVP0)**. Додаток реалізує повний PSD2 Consent flow, отримує дані про рахунки, баланси та транзакції, автоматично категоризує витрати та візуалізує фінансові дані через інтерактивні графіки.

**Деплой**: https://6htvlfjzdzhvc.kimi.page

---

## Функціональність

### 1. Consent Flow (PSD2)
- **Створення Consent** — POST `/v2/consents/account-access`
- **SCA Авторизація** — POST `/v2/consents/account-access/{consentId}/authorisations` (Decoupled SCA)
- **Перевірка статусу** — GET `/v2/consents/account-access/{consentId}/status`
- **Відкликання Consent** — DELETE `/v2/consents/account-access/{consentId}`

### 2. Account Information
- **Список рахунків** — GET `/v2/accounts?withBalance=false`
- **Баланс рахунку** — GET `/v2/accounts/{account-id}/balances`
- **Історія транзакцій** — GET `/v2/accounts/{account-id}/transactions?bookingStatus=booked`

### 3. Категоризація транзакцій
Автоматична категоризація за ключовими словами:
| Категорія | Ключові слова |
|-----------|--------------|
| Продукти | продукти, атб, сільпо, супермаркет, novus, fozzy |
| Транспорт | таксі, uber, uklon, метро, автобус, бензин, заправка |
| Комунальні | комунальні, світло, газ, вода, інтернет, квартплата |
| Розваги | кіно, ресторан, кафе, steam, netflix |
| Здоров'я | аптека, ліки, лікарня, медицина, стоматолог |
| Інше | (за замовчуванням) |

### 4. Візуалізація
- **Pie Chart (doughnut)** — витрати за категоріями
- **Bar Chart** — динаміка доходів/витрат по місяцях
- **Line Chart** — тренд балансу

### 5. Локальне збереження
Всі дані зберігаються в `localStorage`:
- Рахунки, баланси, транзакції
- Налаштування API
- Consent ID та статус
- Користувацькі категорії транзакцій

---

## Технології

- **React 19** + TypeScript + Vite
- **Tailwind CSS** + shadcn/ui компоненти
- **Recharts** — графіки та діаграми
- **Lucide React** — іконки

---

## Запуск проєкту

### Вимоги
- Node.js 20+
- npm

### Локальний запуск

```bash
# 1. Перейдіть у директорію проєкту
cd app

# 2. Встановіть залежності
npm install

# 3. Запустіть dev-сервер
npm run dev

# 4. Відкрийте у браузері
# http://localhost:5173
```

### Production збірка

```bash
npm run build
```

Результат збірки буде у папці `dist/`.

---

## Як користуватися (Покрокова інструкція)

### Крок 1: Налаштування API

1. Перейдіть у вкладку **"Налаштування"**
2. Заповніть поле **PSU-ID** — ваш IBAN рахунку в ПриватБанку (формат: UA123456789000000000000000000)
3. Поле **PSU-IP-Address** зазвичай `127.0.0.1`
4. **API Base URL** для тестового середовища: `https://test.openbanking.privatbank.ua/api/mvp0`
5. Натисніть **"Зберегти налаштування"**

### Крок 2: Створення Consent (згоди)

1. У блоці **"Управління Consent"** натисніть **"Створити Consent"**
2. У діалозі налаштуйте:
   - **Тип згоди**: `detailed` (детальний доступ)
   - **Дійсний до**: оберіть дату (макс. 90 днів)
   - **Частота запитів**: 1-4 на день
   - **Recurring Indicator**: увімкніть для регулярного доступу
3. Натисніть **"Створити"**
4. Consent створено! Статус буде `received`

### Крок 3: SCA Авторизація

1. Після створення Consent натисніть **"Старт SCA"**
2. Це запускає Decoupled SCA Approach — користувач отримує push-повідомлення в Privat24 для підтвердження
3. Натисніть **"Перевірити статус"** для оновлення статусу
4. Коли статус стане `valid` — доступ активовано!

### Крок 4: Отримання даних

1. Перейдіть у вкладку **"Рахунки"** та натисніть **"Оновити рахунки"**
   - Отримаєте список рахунків з IBAN та валютами
2. Для кожного рахунку натисніть **🔄** для отримання балансу
3. Перейдіть у вкладку **"Транзакції"** та натисніть **"Оновити"**
   - Отримаєте всю історію транзакцій
4. Натисніть **"Авто-категоризація"** для розподілу транзакцій по категоріях

### Крок 5: Аналітика

Перейдіть у вкладку **"Дашборд"** для перегляду:
- Загальної статистики (баланс, доходи, витрати)
- Кругової діаграми витрат за категоріями
- Стовпчикового графіка динаміки
- Лінійного графіка тренду балансу

---

## Що потрібно витягнути з банку

Для підключення до Open Banking API ПриватБанку (MVP0) вам потрібні наступні дані:

### Обов'язкові (які треба отримати від банку):

| Дані | Де отримати | Опис |
|------|-------------|------|
| **IBAN (PSU-ID)** | Privat24 → Рахунки | Ваш номер рахунку у форматі IBAN (UA...) |
| **TPP сертифікат** | НБУ (реєстрація TPP) | Для MVP0 може не знадобитись на тестовому середовищі |

### Заголовки запитів (Headers):

| Header | Опис | Заповнення |
|--------|------|------------|
| `X-Request-ID` | UUID запиту | Генерується автоматично |
| `PSU-ID` | Ідентифікатор клієнта | Ваш IBAN |
| `PSU-IP-Address` | IP-адреса | 127.0.0.1 (локально) або ваш IP |
| `Consent-ID` | ID згоди | Отримується після створення Consent |

### Послідовність запитів:

```
1. POST /v2/consents/account-access
   → Отримуємо consentId

2. POST /v2/consents/account-access/{consentId}/authorisations
   → Отримуємо authorisationId, SCA push у Privat24

3. GET /v2/consents/account-access/{consentId}/status
   → Перевіряємо: чекаємо статус "valid"

4. GET /v2/accounts?withBalance=false
   → Отримуємо список рахунків

5. GET /v2/accounts/{account-id}/balances
   → Баланс по конкретному рахунку

6. GET /v2/accounts/{account-id}/transactions?bookingStatus=booked
   → Історія транзакцій
```

---

## Структура проєкту

```
app/
├── src/
│   ├── types/
│   │   └── openbanking.ts    # TypeScript типи з OpenAPI
│   ├── lib/
│   │   ├── api.ts            # API-клієнт (Consent + Account Info)
│   │   ├── categorization.ts # Двигун категоризації
│   │   └── storage.ts        # Локальне сховище
│   ├── sections/
│   │   ├── Sidebar.tsx       # Бокова навігація
│   │   ├── Dashboard.tsx     # Дашборд з графіками
│   │   ├── AccountsScreen.tsx # Рахунки
│   │   ├── TransactionsScreen.tsx # Транзакції
│   │   └── SettingsScreen.tsx # Налаштування + Consent Flow
│   ├── App.tsx               # Кореневий компонент
│   └── main.tsx              # Точка входу
├── dist/                     # Production збірка
└── README.md
```

---

## API Endpoints (з OpenAPI специфікації)

### Робота зі згодами (Consents)

| Метод | Endpoint | Опис |
|-------|----------|------|
| POST | `/v2/consents/account-access` | Створити згоду |
| POST | `/v2/consents/account-access/{consentId}/authorisations` | Старт SCA |
| GET | `/v2/consents/account-access/{consentId}` | Інформація про згоду |
| GET | `/v2/consents/account-access/{consentId}/status` | Статус згоди |
| DELETE | `/v2/consents/account-access/{consentId}` | Відкликання згоди |

### Рахунки (Accounts)

| Метод | Endpoint | Опис |
|-------|----------|------|
| GET | `/v2/accounts?withBalance=false` | Список рахунків |
| GET | `/v2/accounts/{account-id}/balances` | Баланс рахунку |
| GET | `/v2/accounts/{account-id}/transactions?bookingStatus=booked` | Транзакції |

### Можливі помилки:

| Код | Опис |
|-----|------|
| `header_format_error` | Header не заповнено |
| `TPP_error` | Помилка TPP провайдера |
| `consent_unknown` | Згоду не знайдено |
| `consent_invalid` | Згода не валідна/протермінована |
| `no_PB_client` | Клієнт не є клієнтом ПриватБанку |
| `temporarily_unavailable` | Open Banking тимчасово недоступний |

---

## Автор

Розроблено для курсової роботи: **"Розробка мобільного додатка для трекінгу особистих фінансів з візуалізацією витрат"**
