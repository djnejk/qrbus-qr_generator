# QRBus QR Generator

Jednoduchy Node.js generator QR kodu pro `m.dpmhk.qrbus.me`.

Skript se prihlasi pres webove API, z odpovedi si vezme session cookie
`connect.sid`, zavola endpoint pro data do QR kodu a vysledek ulozi jako SVG
nebo PNG.

## Jak To Funguje

1. `POST /api/auth/signIn`
   - posle login, heslo a `organizationSystemEntityId`
   - server vrati `Set-Cookie: connect.sid=...`

2. `POST /api/rest/publiccards/encryptCardData`
   - posle `organizationSystemEntityId` a `cardSnr`
   - v hlavicce posle ziskanou cookie
   - server vrati string v `data`

3. Skript z vraceneho stringu vygeneruje bezny QR kod.

## Instalace

```powershell
npm install
```

## Konfigurace

Vytvor lokalni `.env` podle sablony:

```powershell
copy .env.example .env
```

Vypln:

```env
QRBUS_LOGIN=your@email.example
QRBUS_PASSWORD=your-password
QRBUS_CARD_SNR=100050116304
QRBUS_ORGANIZATION_SYSTEM_ENTITY_ID=3903132
QRBUS_OUTPUT=qrbus.svg
```

Soubor `.env` je ignorovany gitem, takze do repozitare nepatri hesla ani
session cookies.

## Spusteni

```powershell
npm run qr
```

Vystupem je soubor podle `QRBUS_OUTPUT`, napriklad `qrbus.svg`.

Parametry lze predat i bez `.env`:

```powershell
node getEncryptedData.js --login="email" --password="heslo" --card="100050116304" --out="qrbus.svg"
```

## Poznamky

- QR payload se generuje na serveru pres `encryptCardData`.
- Samotny QR kod je bezny QR kod z textoveho payloadu, zadne specialni
  kresleni na klientovi.
- `connect.sid` neni potreba rucne kopirovat z prohlizece. Skript ji ziska
  automaticky po prihlaseni.
