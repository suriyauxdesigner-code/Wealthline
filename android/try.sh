#!/bin/bash
# Tries the app on an emulator. Signed with a throwaway key, so Chrome is told to trust the link.
cd out; D=shots-$1; mkdir -p $D; exec > $D/log.txt 2>&1
adb() { timeout 60 env adb "$@"; }
SITE=https://wealthline-kappa.vercel.app
APP=com.suriya.wealthline
keytool -genkeypair -keystore t.keystore -storepass throwaway -alias t -keyalg RSA -validity 9 -dname CN=t
java -jar apksigner.jar sign --ks t.keystore --ks-pass pass:throwaway --out t.apk unsigned.apk
shot() { sleep "$2"; adb exec-out screencap -p > "$D/$1.png"; echo "== $1"; adb shell dumpsys activity activities | grep -m1 ResumedActivity; curl -s localhost:9222/json | grep '"url"'; }
adb root; sleep 4; adb wait-for-device
adb shell dumpsys package com.android.chrome | grep -m1 versionName
adb shell "echo 'chrome --disable-features=Vulkan --disable-fre --no-first-run --no-default-browser-check --disable-digital-asset-link-verification-for-url=$SITE' > /data/local/tmp/chrome-command-line; chmod 644 /data/local/tmp/chrome-command-line"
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
adb logcat -b events -d | grep -E 'wm_(finish|destroy|relaunch|restart)|am_(crash|kill|proc_died)' | grep -E 'chrome|wealthline' | tail -12
adb shell am force-stop com.android.chrome; adb shell am force-stop $APP
adb shell am start -W -n $APP/com.google.androidbrowserhelper.trusted.LauncherActivity
shot dark-fresh 15
echo "== share a picture"
# A stand-in for GPay: saves a picture and shares it the way a real app does
BT=$(ls -d $ANDROID_HOME/build-tools/3[56]* | sort -V | tail -1); JAR=$(ls $ANDROID_HOME/platforms/android-3[56]*/android.jar | tail -1)
mkdir -p s/t && cat > s/t/S.java <<'J'
package t;
import android.content.*;
public class S extends android.app.Activity {
  public void onCreate(android.os.Bundle b) {
    super.onCreate(b);
    try {
      ContentValues v = new ContentValues();
      v.put("_display_name", "pay.png"); v.put("mime_type", "image/png");
      android.net.Uri u = getContentResolver().insert(android.provider.MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v);
      java.io.OutputStream o = getContentResolver().openOutputStream(u);
      android.graphics.Bitmap.createBitmap(300, 600, android.graphics.Bitmap.Config.ARGB_8888).compress(android.graphics.Bitmap.CompressFormat.PNG, 100, o);
      o.close();
      Intent i = new Intent(Intent.ACTION_SEND).setType("image/png").putExtra(Intent.EXTRA_STREAM, u).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
      startActivity(i.setPackage("com.suriya.wealthline"));
    } catch (Exception e) { throw new RuntimeException(e); }
  }
}
J
echo '<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="t.s"><uses-sdk android:minSdkVersion="30" android:targetSdkVersion="35"/><application><activity android:name="t.S" android:exported="true"/></application></manifest>' > s/m.xml
(cd s && javac --release 17 -cp $JAR t/S.java && $BT/d8 --min-api 30 --lib $JAR t/*.class && $BT/aapt2 link -o s.apk --manifest m.xml -I $JAR && zip -q s.apk classes.dex)
java -jar apksigner.jar sign --ks t.keystore --ks-pass pass:throwaway --out s/ok.apk s/s.apk && adb install -r s/ok.apk
# Watches the page, and keeps it from tidying the shared picture away before it's counted
cat > c.mjs <<'J'
const t = (await (await fetch('http://localhost:9222/json')).json()).find(x => x.type === 'page' && x.url.includes('wealthline'));
const w = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => w.onopen = r);
w.onmessage = e => { const m = JSON.parse(e.data); if (m.id === 9) { console.log(m.result.result.value); process.exit() } if (m.method === 'Page.frameNavigated') console.log('opened', m.params.frame.url); };
let n = 0; const send = (method, params, id) => w.send(JSON.stringify({ id: id || ++n, method, params }));
send('Page.enable'); send('Page.addScriptToEvaluateOnNewDocument', { source: 'Cache.prototype.delete = async () => true' });
const f = async () => { const o = { full: matchMedia('(display-mode: standalone)').matches, size: [innerWidth, innerHeight] }; const c = await caches.open('wl-share'); for (const r of await c.keys()) { const b = await (await c.match(r)).blob(); o[r.url] = [b.type, b.size]; } return JSON.stringify(o); };
setTimeout(() => send('Runtime.evaluate', { expression: '(' + f + ')()', awaitPromise: true, returnByValue: true }, 9), 22000);
setTimeout(() => process.exit(), 30000);
J
node c.mjs & sleep 3
adb shell am start -W -n t.s/t.S
shot shared-picture 15
wait
echo "== home screen"
adb shell input keyevent HOME; sleep 2; adb shell input swipe 500 1900 500 500 200
shot icon 4
adb logcat -d -s AndroidRuntime:E TWALauncherActivity TWALauncher | cut -c1-300 | tail -40
rm -rf s t.keystore t.apk* c.mjs
exit 0
