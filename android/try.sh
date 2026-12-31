#!/bin/bash
# Tries the app on an emulator. Signed with a throwaway key, so Chrome is told to trust the link.
cd out; mkdir -p shots; exec > shots/log.txt 2>&1
SITE=https://wealthline-kappa.vercel.app
APP=com.suriya.wealthline
keytool -genkeypair -keystore t.keystore -storepass throwaway -alias t -keyalg RSA -validity 9 -dname CN=t
java -jar apksigner.jar sign --ks t.keystore --ks-pass pass:throwaway --out t.apk unsigned.apk
shot() { sleep "$2"; adb exec-out screencap -p > "shots/$1.png"; echo "== $1"; adb shell dumpsys activity activities | grep -m1 ResumedActivity; curl -s localhost:9222/json | grep '"url"'; }
adb root; sleep 4; adb wait-for-device
adb shell dumpsys package com.android.chrome | grep -m1 versionName
adb shell "echo 'chrome --disable-fre --no-first-run --no-default-browser-check --disable-digital-asset-link-verification-for-url=$SITE' > /data/local/tmp/chrome-command-line; chmod 644 /data/local/tmp/chrome-command-line"
adb shell am set-debug-app --persistent com.android.chrome
adb shell settings put secure navigation_mode 2
adb shell cmd overlay enable-exclusive --category com.android.internal.systemui.navbar.gestural
adb install -r t.apk
adb forward tcp:9222 localabstract:chrome_devtools_remote
adb shell cmd uimode night no
adb shell am start -W -n $APP/com.google.androidbrowserhelper.trusted.LauncherActivity
shot splash 1
shot light 25
adb shell cmd uimode night yes
shot dark 8
adb shell am force-stop com.android.chrome; adb shell am force-stop $APP
adb shell am start -W -n $APP/com.google.androidbrowserhelper.trusted.LauncherActivity
shot dark-fresh 15
echo "== share a picture"
adb push shots/light.png /sdcard/Pictures/pay.png
adb shell content call --method scan_volume --uri content://media --arg external_primary
ID=$(adb shell content query --uri content://media/external/images/media --projection _id | grep -o '_id=[0-9]*' | tail -1 | cut -d= -f2)
adb shell am start -W -a android.intent.action.SEND -t image/png --eu android.intent.extra.STREAM content://media/external/images/media/$ID --grant-read-uri-permission -n $APP/com.google.androidbrowserhelper.trusted.LauncherActivity
shot shared-picture 15
cat > c.mjs <<'J'
const t = (await (await fetch('http://localhost:9222/json')).json()).find(x => x.type === 'page' && x.url.includes('wealthline'));
const w = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => w.onopen = r);
const expression = `(async()=>{const o={url:location.href,mode:matchMedia('(display-mode: standalone)').matches,full:matchMedia('(display-mode: fullscreen)').matches,size:[innerWidth,innerHeight],caches:{}};for(const k of await caches.keys()){const c=await caches.open(k);for(const r of await c.keys())if(/shar/i.test(r.url+k)){const b=await(await c.match(r)).blob();o.caches[k+' '+r.url]=[b.type,b.size]}}return JSON.stringify(o)})()`;
w.onmessage = e => { console.log(e.data); process.exit() };
w.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true } }));
setTimeout(() => process.exit(), 9000);
J
node c.mjs
echo "== home screen"
adb shell input keyevent HOME; sleep 2; adb shell input swipe 500 1900 500 500 200
shot icon 4
adb logcat -d -s AndroidRuntime:E TWALauncherActivity TWALauncher | tail -40
rm -f t.keystore t.apk c.mjs
exit 0
