# Android App

Placeholder for the future Android application.

Planned flow:

1. Sign in through `/api/auth/signIn`.
2. Keep the returned `connect.sid` cookie in memory.
3. Call `/api/rest/publiccards/encryptCardData`.
4. Generate and display the QR code fullscreen.
