# Stickman Reels: काम करने का तरीका (user की पसंद)

**शॉर्टकट:** user `/reel <टॉपिक>` लिखे तो `.claude/skills/reel/SKILL.md` वाला skill चलता है।

जब user कोई टॉपिक दे, तो **सिर्फ़ उसी टॉपिक** पर रील बनानी है, और हमेशा इसी क्रम में:

0. **पहले टॉपिक पूछो।** अगर user ने टॉपिक नहीं दिया, तो 4–5 अच्छे टॉपिक सुझाओ (हर एक के साथ एक लाइन का हुक) और पूछो कि कौन-सा लेना है। ख़ुद से टॉपिक मत चुनो।
1. **पहले स्क्रिप्ट दो, वीडियो नहीं।** स्क्रिप्ट हिंदी (देवनागरी) में हो, बिना नंबर, कहानी की तरह बहती हुई, 50–90 सेकंड की।
   पहली लाइन में हुक हो और आख़िर में कमेंट के लिए सवाल। फ़ैक्ट वाली रील में सिर्फ़ सही और जाँचे हुए तथ्य हों।
   स्क्रिप्ट `scripts/<topic-slug>.md` में सेव करो और चैट में भी दिखाओ।
2. **आवाज़ user ख़ुद देगा।** वह ElevenLabs की "Bunty – Punchy, Crisp and Reel King" आवाज़
   (voice_id `FZkK3TvQ0pjyDmT8fzIW`) में MP3 अपलोड करेगा। ख़ुद आवाज़ मत बनाओ: ElevenLabs खाते में क्रेडिट कम हैं
   और Edge TTS user नहीं चाहता।
3. **फिर रील बनाओ, वीडियो नहीं:**
   - 9:16 वर्टिकल, 1080×1920, 24fps, H.264 + AAC।
   - कैप्शन **Hinglish** में हों (रोमन लिपि में हिंदी, जैसे "Bas paanch minute aur bhai"), न पूरी इंग्लिश, न देवनागरी।
     शब्द-दर-शब्द, बड़े बोल्ड अक्षरों (Poppins ExtraBold) में, ख़ास शब्द पीले रंग में।
   - स्क्रीन पर आने वाले बड़े शब्द भी Hinglish में हों (Anton फ़ॉन्ट)।
   - रंगीन, साफ़-सुथरे ग्राफ़िक्स, स्टिकमैन कैरेक्टर, कैमरा ज़ूम और मूवमेंट, साउंड इफ़ेक्ट, हल्का म्यूज़िक।
   - बनने के बाद फ़्रेम निकालकर जाँचो, फिर फ़ाइल user को भेजो।
4. Kevin MacLeod का म्यूज़िक (CC BY 4.0) इस्तेमाल हो तो description वाला क्रेडिट user को बताओ
   और `reels/<slug>/CREDITS.txt` में लिखो।
5. तैयार रील, आवाज़, transcript और स्क्रिप्ट इसी repo में `reels/<slug>/` और `scripts/` में commit करके push करो।

## कंटेंट का दायरा (ज़रूरी)
- **हर रील इस्लामी इतिहास से जुड़ी हो**, ख़ासकर मशहूर जंगें और ग़ज़वात (जैसे बद्र, उहुद, ख़ंदक़, यरमूक, हत्तीन, ऐन जालूत, क़ुस्तुनतुनिया की फ़तह)
  और इस्लामी इतिहास की बड़ी शख़्सियतें और घटनाएँ। टॉपिक सुझाते समय भी इसी दायरे में सुझाओ।
- लहजा इज़्ज़त वाला हो। तथ्य सिर्फ़ मानी हुई और भरोसेमंद ऐतिहासिक जानकारी से लो। जहाँ बात पक्की न हो या रिवायतें अलग हों, वहाँ "कहा जाता है" लिखो।
- **नबियों (ख़ासकर नबी ﷺ), सहाबा और अहले-बैत को कभी किसी कैरेक्टर, चेहरे या स्टिकमैन के रूप में मत दिखाओ।**
  उनकी जगह नक्शे, तीर, झंडे, सेनाओं की परछाइयाँ, बिना चेहरे की भीड़, रेत, तलवार और ढाल के आइकन, किले, जहाज़ और लिखा हुआ टेक्स्ट दिखाओ।
  नाम के साथ ﷺ / (रज़ि.) / (अलै.) जैसे अदब वाले शब्द लिखो। बाद के सुल्तान या सिपहसालार (जैसे सलाहुद्दीन, सुल्तान मेहमद) भी
  बिना चेहरे के सिल्हूट में ही दिखाओ।
- मज़ाक़िया कॉमेडी अंदाज़ नहीं। जोशीला, कहानी वाला और प्रेरणा देने वाला अंदाज़ रखो।

## Setup (नई मशीन पर)
```bash
git clone --depth 1 https://github.com/kaomei/stickman-video-director /home/user/stickman-video-director
apt-get install -y fonts-noto-core libcairo2-dev pkg-config
pip install pycairo faster-whisper numpy pillow
```
- `stickman-video-director` (MIT) से फ़ॉन्ट (`assets/fonts/`) और लाइसेंस वाली SFX/म्यूज़िक लाइब्रेरी
  (`assets/b-audio-library/`) आती है। कोड में ये paths `/home/user/stickman-video-director/...` पर hard-coded हैं।
- Pillow में `raqm` होना चाहिए (`python3 -c "from PIL import features; print(features.check('raqm'))"`)।

## Pipeline (`engine/`)
काम एक project फ़ोल्डर में करो, जिसमें user की आवाज़ `voice.mp3` नाम से रखी हो।
1. **टाइमिंग:** `faster-whisper` (model `medium`, `language="hi"`, `word_timestamps=True`)। audio को पहले
   16 kHz mono float32 में बदलो (`ffmpeg ... -f f32le`) और numpy array दो, क्योंकि यहाँ PyAV का file-open काम नहीं करता।
2. **सीन:** `engine/render.py` में ड्रॉइंग helpers हैं: `stick()` (स्टिकमैन, IK वाले हाथ), `alarm()`, `face()`, `room()`,
   `speech()`, `cloud_bubble()`, `burst()`, `sun()`, `bird()`, `text()` (raqm के साथ)। "Subah Ki Jung" के सीन
   `sA1…sK` भी इसी फ़ाइल में हैं, जो 1920×1080 के "world" coords में बने हैं। नए टॉपिक के लिए नए सीन फ़ंक्शन लिखो।
3. **रील:** `engine/render_reel.py` इन सीन को 9:16 कैमरे (`reelcam(t)`) से फ़्रेम करता है। साथ में Hinglish
   मैपिंग (`MAP`), बेहतर सेट (दीवार, फ़र्श, पर्दे, दरी, पौधा), नाइट-कैप, vignette, ऊपर का टैग, progress bar और
   शब्द-दर-शब्द कैप्शन (`CAPS` → `build_chunks()`) जोड़ता है।
   `python3 engine/render_reel.py --stills 3.5 18.2 ...` से टेस्ट फ़्रेम `stills_reel/` में बनते हैं।
   `python3 engine/render_reel.py reel_video_only.mp4` से पूरी रील रेंडर होती है।
4. **ऑडियो:** `python3 engine/mix_audio.py` आवाज़, म्यूज़िक और SFX मिलाकर `final_audio.wav` बनाता है (-15 LUFS)।
5. **Mux:** `ffmpeg -i reel_video_only.mp4 -i final_audio.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart <slug>-reel.mp4`

## Repo layout
- `scripts/`: हर टॉपिक की स्क्रिप्ट (देवनागरी)।
- `engine/`: renderer और audio mixer।
- `reels/<slug>/`: user की आवाज़, transcript, बनी हुई रील और क्रेडिट।
