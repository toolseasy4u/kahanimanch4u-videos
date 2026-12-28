# 🐘 KahaniManch4U — Kids Cartoon Studio — पूरी तरह फ्री, पूरी तरह ऑटोमैटिक

> **🔒 यह repo PUBLIC है (28 Dec 2026 से, GitHub Actions के फ्री मिनट के लिए)।** कहानियों की scripts, कहानियों की list,
> characters, quiz, character तस्वीरें और 3D वीडियो की scripts सिर्फ़ **encrypted** (`*.enc`) रखी जाती हैं — चाबी GitHub
> secret `SCRIPT_KEY` में है। Workflow शुरू में `python tools/kcrypt.py unlock` चलाता है और commit से पहले
> `python tools/kcrypt.py lock`; plain files `.gitignore` में हैं। बने हुए वीडियो repo/artifacts में नहीं रखे जाते
> (compilation वाले वीडियो "videos" release में भी encrypted हैं)। Secrets: YT_CLIENT_ID, YT_CLIENT_SECRET,
> YT_REFRESH_TOKEN, CF_ACCOUNT_ID, CF_API_TOKEN, META_TOKEN, SCRIPT_KEY।


हर 2 दिन में अपने-आप एक हिंदी कार्टून कहानी (3–4 मिनट) बनती है और आपके YouTube channel पर अपलोड होती है।
आपका PC बंद हो तो भी चलता है, क्योंकि सब कुछ GitHub के फ्री server पर होता है।

| काम | किससे | खर्चा |
|---|---|---|
| कहानी की script | Claude (हर हफ्ते अगली 4 scripts लिखता है) + Cloudflare AI (backup) | ₹0 |
| कार्टून तस्वीरें | Cloudflare Workers AI — FLUX.2 klein (रोज़ 10,000 फ्री neurons) | ₹0 |
| हिंदी आवाज़ | edge-tts (Microsoft की Swara/Madhur आवाज़) | ₹0 |
| वीडियो बनाना + schedule | GitHub Actions (private repo: 2,000 मिनट/महीना फ्री) | ₹0 |
| अपलोड | YouTube Data API | ₹0 |

150 कहानियाँ `data/stories.json` में तैयार हैं (≈10 महीने)। Characters हमारे अपने हैं:
चिंटू चूहा, गोलू हाथी, मीठू तोता, भोलू बंदर, रानी गिलहरी, दादी कछुआ — "हरियाली वन" में।

---

## सेटअप (एक बार, ~30 मिनट, कोई credit card नहीं)

### 1. Cloudflare (तस्वीरों के लिए)
1. https://dash.cloudflare.com खोलो → बाएँ menu में **AI → Workers AI**।
2. **Account ID** copy करो (उसी पेज पर या dashboard के दाएँ हिस्से में)।
3. ऊपर दाएँ profile → **My Profile → API Tokens → Create Token** → template **"Workers AI"** → Continue → Create → token copy करो।

### 2. Google Cloud (YouTube अपलोड के लिए — billing नहीं चाहिए)
1. https://console.cloud.google.com → **New Project** → नाम `KidsCartoon`।
2. **APIs & Services → Library → YouTube Data API v3 → Enable**।
3. **OAuth consent screen** → External → app का नाम, अपना email → Save।
   **Test users** में वही Gmail डालो जिससे channel चलता है।
4. ज़रूरी: consent screen पर **PUBLISH APP** दबाओ। (Testing में रहा तो हर 7 दिन में token खत्म हो जाएगा।)
5. **Credentials → Create credentials → OAuth client ID** → Type: **Web application**
   → Authorized redirect URIs में डालो: `https://developers.google.com/oauthplayground` → Create।
6. **Client ID** और **Client Secret** copy करो।

### 3. YouTube का Refresh Token (browser में ही)
1. https://developers.google.com/oauthplayground खोलो।
2. दाएँ ऊपर ⚙️ → **Use your own OAuth credentials** ✔ → Client ID और Secret paste करो।
3. बाएँ Step 1 के box में ये लिखो: `https://www.googleapis.com/auth/youtube.force-ssl` → **Authorize APIs**।
4. Channel वाले Gmail से login करो → "Google hasn't verified this app" आए तो **Advanced → Go to … (unsafe)** → Allow।
   (ये आपका अपना app है, इसलिए ठीक है।)
5. Step 2 में **Exchange authorization code for tokens** → **Refresh token** copy करो।

### 4. GitHub Secrets
इस repo में **Settings → Secrets and variables → Actions → New repository secret** — ये 5 डालो:

| नाम | क्या डालना है |
|---|---|
| `CF_ACCOUNT_ID` | Cloudflare Account ID |
| `CF_API_TOKEN` | Cloudflare API token |
| `YT_CLIENT_ID` | Google Client ID |
| `YT_CLIENT_SECRET` | Google Client Secret |
| `YT_REFRESH_TOKEN` | Playground वाला Refresh token |

### 5. पहला टेस्ट
1. **Actions** tab → **Make cartoon video** → **Run workflow** → `preview_story` में `s001` लिखो → Run।
2. ~15 मिनट बाद run खोलो → नीचे **Artifacts → video** डाउनलोड करो → वीडियो देखो।
3. पसंद आया? फिर **Run workflow** → `force` ✔ → पहला वीडियो YouTube पर चला जाएगा।
4. बस! अब हर दिन सुबह 9:37 बजे चेक होता है और हर 48 घंटे में नया वीडियो अपलोड होता है।

---

## ज़रूरी बातें
- **शुरू में वीडियो Private रहेंगे।** Google का नियम है: API से अपलोड हुए वीडियो तब तक private रहते हैं जब तक
  project का audit न हो। Audit फ्री है — Google में "YouTube API Services Audit and Quota Extension Form" खोजकर भरो।
  तब तक YouTube Studio में हर वीडियो को 1 click में **Public** कर दो।
- **Thumbnail** के लिए channel phone से verify करो: youtube.com/verify
- **Background music:** `music/` folder में YouTube Audio Library के copyright-free `.mp3` डालो
  (GitHub पर **Add file → Upload files**)। फ़िल्मी गाने कभी नहीं।
- **Made for Kids** अपने-आप लगता है (कानूनी ज़रूरत)।
- edge-tts Microsoft की फ्री सेवा का अनौपचारिक इस्तेमाल है; अगर कभी बंद हुई तो आवाज़ का दूसरा फ्री रास्ता लगाना पड़ेगा।
- फ्री limits: एक वीडियो में ~16 तस्वीरें लगती हैं, जो Cloudflare की रोज़ की फ्री limit के अंदर हैं।

## Settings बदलनी हों
Repo में `settings.json` बनाओ, जैसे:
```json
{"channel_name": "KahaniManch4U", "voice": "hi-IN-MadhurNeural", "privacy_status": "public", "interval_hours": 24, "max_per_run": 3, "daily_mix": "SSD", "images_per_video": 25}
```

## गड़बड़ हो तो
Actions में run खोलो → **Make video** step का log पढ़ो (हिंदी में लिखा होता है)। Log मुझे भेज दो, मैं ठीक कर दूँगा।
