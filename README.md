# QRBus QR Generator

Project for generating QR codes from `m.dpmhk.qrbus.me`.

## Structure

- `node-prototype/` - Node.js prototype that signs in, gets `connect.sid`, calls `encryptCardData`, and generates a QR file.
- `android-app/` - Future Android application.

## Node Prototype

```powershell
cd node-prototype
copy .env.example .env
npm install
npm run qr
```

Keep real credentials only in `.env`.
