# Wealthline for Android

A small app that opens https://wealthline-kappa.vercel.app full screen, using Google's
Trusted Web Activity. Anything published to the website shows up in the app by itself.
It asks for no permissions.

- The "Android app" action builds it and puts the unsigned file on the `android-build` branch.
- It is signed outside this repository. Never commit the signing key.
- `public/.well-known/assetlinks.json` ties the website to the signing key. Without it,
  Chrome shows an address bar at the top of the app.
- To release an update, raise `versionCode` in `build.gradle` and sign with the same key.
