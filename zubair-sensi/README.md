# Zubair Sensi

Free Fire की headshot sensitivity बनाने वाला Android ऐप। फ़ोन का नाम लिखो, ऐप उसकी पूरी जानकारी और 3D मॉडल दिखाता है,
फ़ोन को analyse करता है और **default DPI** पर General, Red Dot, 2x, 4x, Sniper और Free Look के नंबर बनाता है।

यह unofficial fan ऐप है। Garena से इसका कोई संबंध नहीं है और यह गेम की कोई फ़ाइल नहीं बदलता।

## इंस्टॉल
[`release/ZubairSensi.apk`](release/ZubairSensi.apk) फ़ोन में खोलो और "Install unknown apps" की इजाज़त दो। Android 7 या नया चाहिए।
फ़ोन की लिस्ट और sensitivity बिना इंटरनेट चलती है। इंटरनेट सिर्फ़ असली फ़ोटो के लिए लगता है।

## नंबर कैसे बनते हैं (`web/js/engine.js`)
- शुरुआत उन नंबरों से होती है जो खिलाड़ी headshot के लिए बताते हैं (General 184, Red Dot 176, 0 से 200 वाले slider)।
- फिर screen size, pixel density, refresh rate, touch response, chip और RAM के हिसाब से नंबर बढ़ते या घटते हैं।
  ऐप हर बदलाव की वजह दिखाता है।
- लक्ष्य: करीब 10 mm का हल्का drag छाती से सिर तक जाए, उसके ऊपर नहीं।
- हर Refresh पर फ़ोन फिर से analyse होता है और पाँच में से अगला तरीका बनता है (Light Drag, Head Lock, One Tap, Spray Head, Long Range)।
- "Head ke upar gaya" / "Chest par ruk gaya" बटन और Drag Lab नंबरों को खिलाड़ी के हाथ के हिसाब से ठीक करते हैं।

ये हिसाब से निकले शुरुआती नंबर हैं। कोई भी setting 100% headshot की गारंटी नहीं देती।
Touch response कंपनियाँ कम ही बताती हैं, इसलिए वह अंदाज़ा है और ऐप में "andaza" लिखा आता है।

## फ़ोल्डर
| फ़ोल्डर | क्या है |
|---|---|
| `web/` | पूरा ऐप: HTML, CSS, JavaScript, 3D (three.js) और 7,992 फ़ोन की लिस्ट |
| `android/` | WebView वाला Android ऐप और `build.sh` |
| `tools/` | फ़ोन की लिस्ट, लोगो और आइकन बनाने वाली scripts |
| `test/` | `npm test` |

ब्राउज़र में देखने के लिए: `cd web && python3 -m http.server`, फिर `http://localhost:8000`

## APK बनाना
```bash
apt-get install -y aapt2 dalvik-exchange zipalign apksigner zip openjdk-21-jdk-headless
curl -LO https://repo1.maven.org/maven2/org/robolectric/android-all/13-robolectric-9030017/android-all-13-robolectric-9030017.jar
ANDROID_JAR=$PWD/android-all-13-robolectric-9030017.jar KEYSTORE=/path/zubair-sensi.jks KEYSTORE_PASS=... android/build.sh release/ZubairSensi.apk
```
Signing key इस repo में **नहीं** है और होनी भी नहीं चाहिए। पुराने ऐप के ऊपर update तभी इंस्टॉल होता है जब वही key लगे।
नया version बनाते समय `android/AndroidManifest.xml` में `versionCode` बढ़ाओ।

## Credits
- फ़ोन की जानकारी: [PhoneDB](https://phonedb.net), Hugging Face dataset [Nadirova/Phone_SpecsDataset_25K](https://huggingface.co/datasets/Nadirova/Phone_SpecsDataset_25K) से (dataset पर कोई licence नहीं लिखा है)
- [KotoPorbe](https://huggingface.co/datasets/kotoporbe/bangladesh-laptop-phone-tablet-prices), CC BY 4.0
- Model code: Google Play की supported devices लिस्ट
- फ़ोटो ऐप में PhoneDB, Wikipedia या Wikimedia Commons से सीधे आती है और नीचे उसका नाम लिखा रहता है। repo में कोई फ़ोटो नहीं है।
- [three.js](https://threejs.org) (MIT), फ़ॉन्ट [Teko](https://fonts.google.com/specimen/Teko) और [Mukta](https://fonts.google.com/specimen/Mukta) (OFL)
