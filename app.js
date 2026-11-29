/* Dead Air: the receiver for a missing address.
 * Plain JavaScript, no dependencies, no network requests.
 * The typed path is only ever written with textContent, never innerHTML.
 */
(function () {
  'use strict';

  var BAND_MIN = 880, BAND_MAX = 1080;      // tenths of a MHz: 88.0 to 108.0
  var HOME_F = 1043;                         // the clean signal that leads home
  var SECRET_F = 909;                        // a hidden channel for people who poke
  var ROUTES = ['/', '/weather/moon', '/kit'];
  var LOCK = 0.93;                           // signal level that counts as "message recovered"

  var $ = function (id) { return document.getElementById(id); };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- small helpers ---------- */
  function fnv1a(str) {
    var h = 0x811c9dc5;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h >>> 0;
  }
  function rng(seed) {                       // mulberry32
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function fmt(f) { return (f / 10).toFixed(1); }
  function store(key, val) { try { localStorage.setItem(key, val); } catch (e) { /* private mode: fine */ } }
  function load(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }

  /* ---------- what the visitor typed ---------- */
  function readPath() {
    var raw = location.pathname || '/';
    var dec;
    try { dec = decodeURIComponent(raw); } catch (e) { dec = raw; }   // a bad %E0 must not throw
    return dec;
  }
  var path = readPath();
  var shown = path.length > 80 ? path.slice(0, 77) + '...' : path;
  var asked = path.replace(/^\/+|\/+$/g, '').replace(/[-_\/.+]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (asked.length > 40) asked = asked.slice(0, 40).trim();
  if (!asked) asked = 'the empty address';

  /* ---------- the frequency this address died on ---------- */
  var seed = fnv1a(path.toLowerCase().replace(/\/+$/, '') || '/');
  var F = BAND_MIN + (seed % (BAND_MAX - BAND_MIN + 1));
  (function keepClear() {
    for (var n = 0; n < 6; n++) {
      if (Math.abs(F - HOME_F) < 30 || Math.abs(F - SECRET_F) < 30) {
        F = BAND_MIN + ((F - BAND_MIN + 67) % (BAND_MAX - BAND_MIN + 1));
      }
    }
  })();

  /* ---------- the operator's fragments (written for this project) ---------- */
  var FRAGMENTS = [
    'Mara, night desk. Somebody keeps asking for "{p}". That signal went dark when the tower failed. If you hear this, the lights are still on. Follow the clean signal home.',
    'Log, 3:14 AM. Caller wanted "{p}". Nothing on this frequency but wind and one old song. I left the door unlocked for you. The way back is on the dial.',
    'This is the last thing I will send. "{p}" is gone, and so is the rest of the schedule. Keep tuning. There is one station still on the air.',
    'To whoever is listening: we had a place for "{p}" once. I moved the file cabinet myself. The new address is the clean signal. Come in from the cold.',
    'Night operator, 4:02 AM. The moon report ran long and "{p}" never aired. If you can read this, you are not as lost as you think. Home is one click away.',
    'I kept the beam on for "{p}" until the oil ran out. Nobody came. You did. Turn toward the steady light.',
    'Static again. They asked for "{p}" and I had nothing to give. So here is something else: you are on the right frequency for getting home.',
    'Mara here, reading the final log. Item: "{p}", not found. Item: coffee, cold. Item: you, still listening. Signing off. Home is the clean signal.',
    'We never closed the file on "{p}". We only lost the key. Hold the dial still and listen. There is a door at the end of the band.',
    'Broadcast notes: "{p}" was last heard here. It left no forwarding address. I do. It is the one frequency with no static.',
    'If this reaches you, the station is still standing. "{p}" is not. I am sorry. Take the clean signal and I will see you on the other side.',
    'Final entry. A visitor asked for "{p}" and the whole building went quiet. I turned the dial anyway. Here is what I found: a way home.'
  ];
  var rand = rng(seed ^ 0x9e3779b9);
  var fragIndex = Math.floor(rand() * FRAGMENTS.length);
  var message = FRAGMENTS[fragIndex].replace('{p}', asked);
  var SECRET_TEXT = 'Hidden channel 90.9. You found the operator\'s private line. She left the moon report running for whoever came looking. The lunar forecast is a real page, and the last entry is for you.';
  var logNo = 'LOG ' + String(100 + (seed % 900)) + ' / ' + fmt(F) + ' MHz';

  /* per-character thresholds: the clearer the signal, the more letters survive */
  var charR = rng(seed ^ 0x85ebca6b);
  var thresholds = [];
  (function () { for (var i = 0; i < message.length; i++) thresholds.push(0.06 + charR() * 0.85); })();
  var GLYPHS = '.:;+=*#%~';

  /* ---------- language ---------- */
  var I18N = {
    en: { title: 'Page not found', plain: 'This address could not be found.', asked: 'You asked for:', home: 'Back to the station (home)',
          rx: 'Last transmission', hint: 'Tune the dial. A message from the night operator is hiding in the static.',
          skip: 'Skip to the message', slip: 'Save transmission slip', soundOn: 'Sound: on', soundOff: 'Sound: off',
          maybe: 'Did you mean', known: 'Other frequencies on this station:',
          foot: 'Every missing address is a different dead frequency. Same address, same transmission.', idx: 'Station index', moon: 'Lunar forecast',
          exh: 'From the operator', refFrom: 'You arrived from', refSame: 'A page on this site linked here.', refBack: 'Back to', refcopy: 'Copy a broken-link report',
          refDone: 'Report copied. Send it to whoever runs that page.', refManual: 'Copy this report by hand:', speakOff: 'Read it to me', speakOn: 'Reading aloud: on',
          knowBefore: 'You have been lost on this exact frequency before.', knowN: 'Frequencies you have been lost on so far: {n}.', knowSameHour: 'Same hour as your last visit.',
          knowNight: 'It is the middle of the night. The operator is still here.', knowMorning: 'Good morning. Early to be lost.', knowDay: 'Afternoon static is the quiet kind.', knowEve: 'Evening. The station is warming up.',
          tbh: 'Toolbox', tbReport: 'Broken-link report', tbMorse: 'Morse code', tbKit: 'Use Dead Air on your site', reportIntro: 'Send this to whoever runs the page that linked here. The text stays in your browser until you paste it somewhere.',
          tbGame: 'Find the ghost station', gIntro: 'A ghost station is hiding on this dial. Tune until the meter says hot, then lock it in. Arrow keys tune, Enter or Space locks.', gStart: 'Start', gAgain: 'Play again', gLock: 'Lock this frequency', gSkip: 'Skip and show me',
          gTime: 'Time left: {s} s', gStarted: 'Started. Tune with the arrow keys. Enter or Space locks.', gCold: 'cold', gCool: 'cool', gWarm: 'warm', gHot: 'hot', gOn: 'right on it, lock it in',
          gMiss: 'Not that one. Keep tuning.', gWin: 'Locked at {f} MHz. That is the ghost station. The operator whispers: "I was never alone out here. Thank you."', gLost: 'The signal drifted away. The ghost was at {f} MHz. Try again.', gSkipped: 'The ghost station was at {f} MHz.',
          morseh: 'Your address in Morse code', morsePlay: 'Hear it in Morse (sound)', morseStop: 'Stop Morse' },
    ta: { title: 'பக்கம் கிடைக்கவில்லை', plain: 'இந்த முகவரி கிடைக்கவில்லை.', asked: 'நீங்கள் கேட்டது:', home: 'முகப்புக்குத் திரும்பு',
          rx: 'கடைசி ஒலிபரப்பு', hint: 'டயலைத் திருப்புங்கள். இரவு நேர அறிவிப்பாளரின் செய்தி இரைச்சலுக்குள் ஒளிந்திருக்கிறது.',
          skip: 'செய்திக்குச் செல்', slip: 'ஒலிபரப்புச் சீட்டைச் சேமி', soundOn: 'ஒலி: ஆன்', soundOff: 'ஒலி: ஆஃப்',
          maybe: 'நீங்கள் கேட்டது இதுவா', known: 'இந்த நிலையத்தின் மற்ற அலைவரிசைகள்:',
          foot: 'கிடைக்காத ஒவ்வொரு முகவரியும் ஒரு தனி இறந்த அலைவரிசை. அதே முகவரி, அதே ஒலிபரப்பு.', idx: 'நிலைய முகப்பு', moon: 'நிலவு முன்னறிவிப்பு',
          exh: 'அறிவிப்பாளரிடமிருந்து', refFrom: 'நீங்கள் வந்தது:', refSame: 'இந்தத் தளத்தின் ஒரு பக்கம் இங்கே இணைத்திருந்தது.', refBack: 'திரும்பிச் செல்:', refcopy: 'உடைந்த இணைப்பு அறிக்கையை நகலெடு',
          refDone: 'அறிக்கை நகலெடுக்கப்பட்டது. அந்தப் பக்கத்தை நடத்துபவருக்கு அனுப்புங்கள்.', refManual: 'இந்த அறிக்கையைக் கையால் நகலெடுங்கள்:', speakOff: 'எனக்குப் படித்துக் காட்டு', speakOn: 'சத்தமாகப் படிக்கிறது: ஆன்',
          knowBefore: 'இதே அலைவரிசையில் நீங்கள் முன்பே தொலைந்திருக்கிறீர்கள்.', knowN: 'நீங்கள் தொலைந்த அலைவரிசைகள்: {n}.', knowSameHour: 'கடந்த முறை வந்த அதே மணி நேரம்.',
          knowNight: 'நடு இரவு. அறிவிப்பாளர் இன்னும் இங்கே இருக்கிறார்.', knowMorning: 'காலை வணக்கம். தொலைவதற்கு இது ஆரம்ப நேரம்.', knowDay: 'மதிய நேர இரைச்சல் அமைதியான வகை.', knowEve: 'மாலை. நிலையம் சூடாகிக் கொண்டிருக்கிறது.',
          tbh: 'கருவிப்பெட்டி', tbReport: 'உடைந்த இணைப்பு அறிக்கை', tbMorse: 'மோர்ஸ் குறியீடு', tbKit: 'உங்கள் தளத்தில் Dead Air', reportIntro: 'இங்கே இணைத்த பக்கத்தை நடத்துபவருக்கு இதை அனுப்புங்கள். நீங்கள் எங்காவது ஒட்டும் வரை இந்த உரை உங்கள் உலாவியிலேயே இருக்கும்.',
          tbGame: 'பேய் நிலையத்தைக் கண்டுபிடி', gIntro: 'இந்த டயலில் ஒரு பேய் நிலையம் ஒளிந்திருக்கிறது. மீட்டர் "சூடு" என்று காட்டும் வரை திருப்பி, பின் பூட்டுங்கள். அம்புக்குறிகள் திருப்பும், Enter அல்லது Space பூட்டும்.', gStart: 'தொடங்கு', gAgain: 'மீண்டும் விளையாடு', gLock: 'இந்த அலைவரிசையைப் பூட்டு', gSkip: 'தவிர்த்து காட்டு',
          gTime: 'மீதமுள்ள நேரம்: {s} வி', gStarted: 'தொடங்கியது. அம்புக்குறிகளால் திருப்புங்கள். Enter அல்லது Space பூட்டும்.', gCold: 'குளிர்', gCool: 'இளம் குளிர்', gWarm: 'வெதுவெதுப்பு', gHot: 'சூடு', gOn: 'சரியான இடம், பூட்டுங்கள்',
          gMiss: 'இது இல்லை. தொடர்ந்து திருப்புங்கள்.', gWin: '{f} மெகா ஹெர்ட்ஸில் பூட்டப்பட்டது. அதுதான் பேய் நிலையம். அறிவிப்பாளர் கிசுகிசுக்கிறார்: "நான் இங்கே தனியாக இல்லை. நன்றி."', gLost: 'சிக்னல் விலகிப் போனது. பேய் நிலையம் {f} மெகா ஹெர்ட்ஸில் இருந்தது. மீண்டும் முயலுங்கள்.', gSkipped: 'பேய் நிலையம் {f} மெகா ஹெர்ட்ஸில் இருந்தது.',
          morseh: 'உங்கள் முகவரி மோர்ஸ் குறியீட்டில்', morsePlay: 'மோர்ஸில் கேள் (ஒலி)', morseStop: 'மோர்ஸை நிறுத்து' },
    hi: { title: 'पेज नहीं मिला', plain: 'यह पता नहीं मिला।', asked: 'आपने माँगा था:', home: 'होम पर वापस जाएँ',
          rx: 'आख़िरी प्रसारण', hint: 'डायल घुमाइए। शोर के बीच रात के ऑपरेटर का संदेश छिपा है।',
          skip: 'सीधे संदेश पर जाएँ', slip: 'प्रसारण पर्ची सहेजें', soundOn: 'आवाज़: चालू', soundOff: 'आवाज़: बंद',
          maybe: 'क्या आपका मतलब यह था', known: 'इस स्टेशन की और फ़्रीक्वेंसी:',
          foot: 'हर गुम पता एक अलग मृत फ़्रीक्वेंसी है। वही पता, वही प्रसारण।', idx: 'स्टेशन सूची', moon: 'चंद्र पूर्वानुमान',
          exh: 'ऑपरेटर की ओर से', refFrom: 'आप यहाँ से आए:', refSame: 'इसी साइट के एक पेज ने यहाँ का लिंक दिया था।', refBack: 'वापस जाएँ:', refcopy: 'टूटे लिंक की रिपोर्ट कॉपी करें',
          refDone: 'रिपोर्ट कॉपी हो गई। जो इस पेज को चलाता है उसे भेज दें।', refManual: 'यह रिपोर्ट हाथ से कॉपी करें:', speakOff: 'मुझे पढ़कर सुनाओ', speakOn: 'पढ़कर सुना रहा है: चालू',
          knowBefore: 'आप पहले भी इसी फ़्रीक्वेंसी पर खो चुके हैं।', knowN: 'जिन फ़्रीक्वेंसी पर आप खोए: {n}।', knowSameHour: 'पिछली बार के ही घंटे में।',
          knowNight: 'आधी रात है। ऑपरेटर अभी भी यहीं है।', knowMorning: 'सुप्रभात। खोने के लिए जल्दी है।', knowDay: 'दोपहर का शोर शांत किस्म का होता है।', knowEve: 'शाम है। स्टेशन गरम हो रहा है।',
          tbh: 'औज़ार-पेटी', tbReport: 'टूटे लिंक की रिपोर्ट', tbMorse: 'मोर्स कोड', tbKit: 'अपनी साइट पर Dead Air', reportIntro: 'जिस पेज ने यहाँ का लिंक दिया, उसे चलाने वाले को यह भेजें। आप इसे कहीं चिपकाएँ, तब तक यह टेक्स्ट आपके ब्राउज़र में ही रहता है।',
          tbGame: 'भूत स्टेशन खोजें', gIntro: 'इस डायल पर एक भूत स्टेशन छिपा है। मीटर "गरम" कहे तब तक घुमाएँ, फिर लॉक करें। तीर वाले बटन घुमाते हैं, Enter या Space लॉक करता है।', gStart: 'शुरू करें', gAgain: 'फिर खेलें', gLock: 'यह फ़्रीक्वेंसी लॉक करें', gSkip: 'छोड़ें और दिखाएँ',
          gTime: 'बचा समय: {s} सेकंड', gStarted: 'शुरू। तीर वाले बटनों से घुमाएँ। Enter या Space से लॉक करें।', gCold: 'ठंडा', gCool: 'थोड़ा ठंडा', gWarm: 'गुनगुना', gHot: 'गरम', gOn: 'बिल्कुल सही, लॉक करें',
          gMiss: 'यह नहीं। घुमाते रहें।', gWin: '{f} मेगाहर्ट्ज़ पर लॉक। यही भूत स्टेशन है। ऑपरेटर फुसफुसाती है: "मैं यहाँ कभी अकेली नहीं थी। शुक्रिया।"', gLost: 'सिग्नल बह गया। भूत स्टेशन {f} मेगाहर्ट्ज़ पर था। फिर कोशिश करें।', gSkipped: 'भूत स्टेशन {f} मेगाहर्ट्ज़ पर था।',
          morseh: 'आपका पता मोर्स कोड में', morsePlay: 'मोर्स में सुनें (आवाज़)', morseStop: 'मोर्स रोकें' }
  };
  var lang = load('deadair.lang');
  if (!I18N[lang]) lang = 'en';

  function t(key) { return (I18N[lang] && I18N[lang][key]) || I18N.en[key]; }

  function applyLang() {
    var nodes = document.querySelectorAll('[data-i18n]');
    for (var i = 0; i < nodes.length; i++) {
      var k = nodes[i].getAttribute('data-i18n');
      nodes[i].textContent = t(k);
      nodes[i].setAttribute('lang', lang);
    }
    var chips = document.querySelectorAll('.chip[data-lang]');
    for (var j = 0; j < chips.length; j++) {
      chips[j].setAttribute('aria-pressed', chips[j].getAttribute('data-lang') === lang ? 'true' : 'false');
    }
    document.title = (lang === 'en' ? 'Page not found' : I18N[lang].title) + ' | Station 404 FM, off the air';
    var ft = $('foot-links');
    if (ft) { ft.firstChild.textContent = t('foot') + ' '; ft.querySelector('.fi').textContent = t('idx'); ft.querySelector('.fm').textContent = t('moon'); ft.setAttribute('lang', lang); }
    soundLabel();
    renderMaybe();
    if (typeof renderExtras === 'function') renderExtras();
  }

  /* ---------- did you mean ---------- */
  function lev(a, b) {
    var m = a.length, n = b.length, d = [], i, j;
    for (i = 0; i <= m; i++) { d[i] = [i]; }
    for (j = 1; j <= n; j++) { d[0][j] = j; }
    for (i = 1; i <= m; i++) {
      for (j = 1; j <= n; j++) {
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
    }
    return d[m][n];
  }
  function bestGuess() {
    var p = path.toLowerCase().replace(/\/+$/, '') || '/';
    var best = null, bestD = 99;
    for (var i = 0; i < ROUTES.length; i++) {
      var d = lev(p, ROUTES[i]);
      if (/moon|weather|forecast/.test(p) && ROUTES[i] === '/weather/moon') d = Math.min(d, 1);
      if (d < bestD) { bestD = d; best = ROUTES[i]; }
    }
    return (best && bestD <= 4 && best !== '/') ? best : null;
  }
  function renderMaybe() {
    var box = $('maybe');
    if (!box) return;
    while (box.firstChild) box.removeChild(box.firstChild);
    var guess = bestGuess();
    if (guess) {
      box.appendChild(document.createTextNode(t('maybe') + ' '));
      var a = document.createElement('a');
      a.href = guess; a.textContent = guess;
      box.appendChild(a);
      box.appendChild(document.createTextNode('?'));
    } else {
      box.appendChild(document.createTextNode(t('known') + ' '));
      var a1 = document.createElement('a'); a1.href = '/'; a1.textContent = t('idx');
      var a2 = document.createElement('a'); a2.href = '/weather/moon'; a2.textContent = t('moon');
      box.appendChild(a1); box.appendChild(document.createTextNode('  ')); box.appendChild(a2);
    }
    box.hidden = false;
  }

  /* ---------- the dial ---------- */
  var tuner = $('tuner'), scale = $('scale'), freqEl = $('freq'), bar = $('meter-bar'), word = $('signal-word');
  var msgEl = $('msg'), fullEl = $('msg-full'), live = $('live'), homeLink = $('home'), noise = $('noise');
  var forced = !!reduce;                    // reduced motion: show the whole message, no scrambling
  var locked = false, lastWord = '', liveTimer = null, visited = [];

  function signalAt(v, target) { return clamp(1 - Math.abs(v - target) / 25, 0, 1); }

  function buildScale() {
    while (scale.firstChild) scale.removeChild(scale.firstChild);
    for (var v = 88; v <= 108; v++) {
      var pct = (v - 88) / 20 * 100;
      var tick = document.createElement('i');
      tick.className = 'tick' + (v % 4 === 0 ? ' mid' : '');
      tick.style.left = pct + '%';
      scale.appendChild(tick);
      if (v % 4 === 0) {
        var n = document.createElement('span');
        n.className = 'num'; n.textContent = String(v); n.style.left = pct + '%';
        scale.appendChild(n);
      }
    }
    for (var k = 0; k < visited.length; k++) {   // frequencies you have already been lost on wear smooth
      var w = document.createElement('i');
      w.className = 'worn';
      w.style.left = ((visited[k] - BAND_MIN) / (BAND_MAX - BAND_MIN) * 100) + '%';
      scale.appendChild(w);
    }
  }

  function wordFor(s) {
    if (s >= LOCK) return 'locked';
    if (s >= 0.6) return 'strong';
    if (s >= 0.3) return 'getting clearer';
    if (s > 0.03) return 'faint';
    return 'no signal';
  }

  function drawNoise(strength) {
    if (!noise || reduce) return;
    var ctx = noise.getContext('2d');
    var w = noise.width, h = noise.height;
    var img = ctx.createImageData(w, h), d = img.data;
    for (var i = 0; i < d.length; i += 4) {
      var g = Math.random() * 255;
      d[i] = d[i + 1] = d[i + 2] = g; d[i + 3] = 255 * strength;
    }
    ctx.putImageData(img, 0, 0);
  }

  function renderMessage(s, v) {
    var secret = Math.abs(v - SECRET_F) <= 1;
    var text = secret ? SECRET_TEXT : message;
    var sig = secret ? 1 : s;
    while (msgEl.firstChild) msgEl.removeChild(msgEl.firstChild);
    var head = document.createElement('span');
    head.className = 'redink';
    head.textContent = (secret ? 'HIDDEN CHANNEL / 90.9 MHz' : logNo) + '\n';
    msgEl.appendChild(head);
    var run = '', runFound = null;
    function flush() {
      if (!run) return;
      var sp = document.createElement('span');
      sp.className = runFound ? 'found' : 'lost-glyph';
      sp.textContent = run;
      msgEl.appendChild(sp);
      run = '';
    }
    for (var i = 0; i < text.length; i++) {
      var ch = text.charAt(i);
      var th = secret ? 0 : (thresholds[i] === undefined ? 0.5 : thresholds[i]);
      var ok = forced || sig >= th || ch === ' ' || ch === '\n';
      var out = ok ? ch : GLYPHS.charAt(Math.floor(Math.random() * GLYPHS.length));
      if (runFound !== ok) { flush(); runFound = ok; }
      run += out;
    }
    flush();
    fullEl.textContent = (secret ? SECRET_TEXT : message);
  }

  function announce(text) {
    clearTimeout(liveTimer);
    liveTimer = setTimeout(function () { live.textContent = text; }, 600);
  }

  function update() {
    var v = parseInt(tuner.value, 10);
    var s = signalAt(v, F);
    var homeS = signalAt(v, HOME_F);
    freqEl.textContent = fmt(v);
    bar.style.width = Math.round(Math.max(s, homeS) * 100) + '%';
    var w = homeS >= 0.85 ? 'station on air' : wordFor(s);
    word.textContent = w;
    tuner.setAttribute('aria-valuetext', fmt(v) + ' megahertz, signal ' + w);
    homeLink.classList.toggle('on-air', homeS >= 0.85);
    renderMessage(s, v);
    drawNoise(forced ? 0 : (1 - Math.max(s, homeS)) * 0.9);
    if (w !== lastWord) {
      lastWord = w;
      if (w === 'locked') announce('Message recovered. The full text is in the page, below the dial.');
      else if (w === 'station on air') announce('The station is on air. The home link is highlighted.');
      else announce('Signal: ' + w + '.');
    }
    if (s >= LOCK) locked = true;
    audioUpdate(s, homeS);
    if (gState === 'running') gameUpdate(v);
  }

  /* ---------- sound (off until asked, mute always visible) ---------- */
  var actx = null, nodes = null, soundOn = false;
  function soundLabel() {
    var l = $('sound-label');
    if (l) l.textContent = soundOn ? t('soundOn') : t('soundOff');
  }
  function startAudio() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    if (!actx) {
      actx = new AC();
      var master = actx.createGain(); master.gain.value = 0.5; master.connect(actx.destination);
      var len = actx.sampleRate * 2, buf = actx.createBuffer(1, len, actx.sampleRate), data = buf.getChannelData(0);
      for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      var src = actx.createBufferSource(); src.buffer = buf; src.loop = true;
      var bp = actx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1800; bp.Q.value = 0.6;
      var gN = actx.createGain(); gN.gain.value = 0.05;
      src.connect(bp); bp.connect(gN); gN.connect(master); src.start();
      var hum = actx.createOscillator(); hum.type = 'sine'; hum.frequency.value = 55;
      var gH = actx.createGain(); gH.gain.value = 0.02; hum.connect(gH); gH.connect(master); hum.start();
      var car = actx.createOscillator(); car.type = 'sine'; car.frequency.value = 660;
      var gC = actx.createGain(); gC.gain.value = 0; car.connect(gC); gC.connect(master); car.start();
      nodes = { master: master, noise: gN, car: gC };
    }
    if (actx.state === 'suspended') actx.resume();
    return true;
  }
  function audioUpdate(s, homeS) {
    if (!soundOn || !nodes) return;
    var now = actx.currentTime;
    nodes.noise.gain.setTargetAtTime(0.05 * (1 - Math.max(s, homeS)), now, 0.05);
    nodes.car.gain.setTargetAtTime(homeS >= 0.5 ? 0.04 * homeS : 0, now, 0.08);
  }
  function toggleSound() {
    if (!soundOn) { if (!startAudio()) return; soundOn = true; }
    else { soundOn = false; if (nodes) nodes.master.gain.setTargetAtTime(0, actx.currentTime, 0.02); }
    if (soundOn && nodes) nodes.master.gain.setTargetAtTime(0.5, actx.currentTime, 0.02);
    $('sound').setAttribute('aria-pressed', soundOn ? 'true' : 'false');
    soundLabel();
    update();
  }

  /* ---------- the transmission slip (shareable PNG) ---------- */
  function wrap(ctx, text, x, y, maxW, lh) {
    var words = text.split(' '), line = '';
    for (var i = 0; i < words.length; i++) {
      var test = line ? line + ' ' + words[i] : words[i];
      if (ctx.measureText(test).width > maxW && line) { ctx.fillText(line, x, y); line = words[i]; y += lh; }
      else line = test;
    }
    if (line) { ctx.fillText(line, x, y); y += lh; }
    return y;
  }
  function makeSlip() {
    var c = document.createElement('canvas'); c.width = 1080; c.height = 1350;
    var x = c.getContext('2d');
    x.fillStyle = '#0d0c0b'; x.fillRect(0, 0, 1080, 1350);
    x.strokeStyle = '#3a352b'; x.lineWidth = 4; x.strokeRect(40, 40, 1000, 1270);
    x.fillStyle = '#ff5a4a'; x.font = '600 34px ui-monospace, Menlo, Consolas, monospace';
    x.fillText('STATION 404 FM  /  OFF AIR', 90, 130);
    x.fillStyle = '#ebe6d6'; x.font = '700 150px Georgia, serif';
    x.fillText('Lost at', 90, 330);
    x.fillStyle = '#ff5a4a'; x.font = '700 230px Georgia, serif';
    x.fillText(fmt(F), 90, 560);
    x.fillStyle = '#aaa392'; x.font = '40px ui-monospace, Menlo, Consolas, monospace';
    x.fillText('MHz  /  ' + logNo.split(' / ')[0], 90, 620);
    x.fillStyle = '#ebe6d6'; x.font = '44px ui-monospace, Menlo, Consolas, monospace';
    var y = wrap(x, message, 90, 740, 900, 62);
    x.fillStyle = '#aaa392'; x.font = '34px ui-monospace, Menlo, Consolas, monospace';
    x.fillText('Asked for: ' + shown.slice(0, 40), 90, Math.min(y + 40, 1150));
    x.fillText(location.host, 90, 1235);
    x.fillText('every typo is a dead frequency', 90, 1280);
    return c;
  }
  function saveSlip() {
    var note = $('slip-note');
    var c = makeSlip();
    c.toBlob(function (blob) {
      if (!blob) { note.textContent = 'Could not make the slip on this browser.'; note.hidden = false; return; }
      var file = null;
      try { file = new File([blob], 'transmission-' + fmt(F) + '.png', { type: 'image/png' }); } catch (e) { file = null; }
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], title: 'Lost at ' + fmt(F) + ' MHz' }).catch(function () {});
        note.textContent = 'Slip ready to share.';
      } else {
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = 'transmission-' + fmt(F) + '.png';
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
        note.textContent = 'Slip saved as transmission-' + fmt(F) + '.png';
      }
      note.hidden = false;
    }, 'image/png');
  }


  /* ---------- from the operator: referrer help, memory, read-aloud ---------- */
  var seenBefore = false, lastHour = null, extrasReady = false;
  function refInfo() {
    var r = document.referrer, u;
    if (!r) return null;
    try { u = new URL(r); } catch (e) { return null; }
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    return { href: u.href, host: u.host, same: u.host === location.host };
  }
  function reportText(info) {
    return 'Broken link: ' + location.href + '\nLinked from: ' + (info ? info.href : 'unknown (the browser sent no referrer)') + '\nSeen: ' + new Date().toISOString();
  }
  function knowText() {                         // one short line: at most one memory note, then the time of day
    var parts = [], h = new Date().getHours();
    if (seenBefore) parts.push(t('knowBefore'));
    else if (visited.length >= 3) parts.push(t('knowN').replace('{n}', String(visited.length)));
    else if (lastHour !== null && Math.abs(lastHour - h) <= 1) parts.push(t('knowSameHour'));
    parts.push(h < 5 ? t('knowNight') : h < 12 ? t('knowMorning') : h < 17 ? t('knowDay') : t('knowEve'));
    return parts.join(' ');
  }
  function speechOK() {
    if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') return false;
    var v = window.speechSynthesis.getVoices();
    for (var i = 0; i < v.length; i++) if (/^en/i.test(v[i].lang)) return true;
    return false;
  }
  var speaking = false;
  function speakLabel() {
    var l = $('speak-label');
    if (l) l.textContent = speaking ? t('speakOn') : t('speakOff');
    var b = $('speak');
    if (b) b.setAttribute('aria-pressed', speaking ? 'true' : 'false');
  }
  function toggleSpeak() {
    if (speaking) { window.speechSynthesis.cancel(); speaking = false; speakLabel(); return; }
    var u = new SpeechSynthesisUtterance(message);
    u.lang = 'en'; u.rate = 0.9; u.volume = 0.8;
    u.onend = u.onerror = function () { speaking = false; speakLabel(); };
    speaking = true; speakLabel();
    window.speechSynthesis.speak(u);
  }
  var PANELS = ['report', 'morse', 'game'];
  function setPanel(name) {                      // one panel open at a time; name null closes all
    for (var i = 0; i < PANELS.length; i++) {
      var btn = $('tb-' + PANELS[i]), pan = $('panel-' + PANELS[i]);
      var open = PANELS[i] === name;
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      pan.hidden = !open;
    }
    if (name !== 'game' && gState === 'running') endGame('closed');
  }
  function togglePanel(name) {
    setPanel($('panel-' + name).hidden ? name : null);
  }
  function renderExtras() {
    if (!extrasReady) return;
    $('know').textContent = knowText();
    var info = refInfo(), wrap = $('ref-wrap');
    if (info) {
      var back = $('ref-back');
      back.href = info.href;
      back.textContent = t('refBack') + ' ' + info.host;
      wrap.hidden = false;
    } else wrap.hidden = true;
    renderMorse();
    renderGame();
    speakLabel();
    $('speak').hidden = !speechOK();
    $('extras').hidden = false;
  }
  function copyReport() {
    var txt = reportText(refInfo()), note = $('ref-note'), rep = $('ref-report');
    rep.textContent = txt; rep.hidden = false;           // always show it, so it can be selected by hand
    note.textContent = t('refManual'); note.hidden = false;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(function () { note.textContent = t('refDone'); }, function () {});
    }
  }

  /* ---------- your address in Morse (audio only, on click, no flashing) ---------- */
  var MORSE = { A:'.-',B:'-...',C:'-.-.',D:'-..',E:'.',F:'..-.',G:'--.',H:'....',I:'..',J:'.---',K:'-.-',L:'.-..',M:'--',N:'-.',O:'---',P:'.--.',Q:'--.-',R:'.-.',S:'...',T:'-',U:'..-',V:'...-',W:'.--',X:'-..-',Y:'-.--',Z:'--..',
    '0':'-----','1':'.----','2':'..---','3':'...--','4':'....-','5':'.....','6':'-....','7':'--...','8':'---..','9':'----.' };
  var morseLetters = path.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  var morseCtx = null, morseOn = false, morseTimer = null;
  function morseLabel() {
    var b = $('morse'); if (!b) return;
    $('morse-label').textContent = morseOn ? t('morseStop') : t('morsePlay');
    b.setAttribute('aria-pressed', morseOn ? 'true' : 'false');
  }
  function stopMorse() {
    morseOn = false; clearTimeout(morseTimer);
    if (morseCtx) { try { morseCtx.close(); } catch (e) { /* already closed */ } morseCtx = null; }
    morseLabel();
  }
  function playMorse() {
    if (morseOn) { stopMorse(); return; }
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    morseCtx = new AC(); morseOn = true; morseLabel();
    var unit = 0.09, at = morseCtx.currentTime + 0.1, i, j;
    var g = morseCtx.createGain(); g.gain.value = 0; g.connect(morseCtx.destination);
    var o = morseCtx.createOscillator(); o.type = 'sine'; o.frequency.value = 640; o.connect(g); o.start();
    for (i = 0; i < morseLetters.length; i++) {
      var code = MORSE[morseLetters.charAt(i)];
      for (j = 0; j < code.length; j++) {
        var len = code.charAt(j) === '-' ? 3 * unit : unit;
        g.gain.setTargetAtTime(0.12, at, 0.006); g.gain.setTargetAtTime(0, at + len, 0.006);
        at += len + unit;
      }
      at += 2 * unit;
    }
    morseTimer = setTimeout(stopMorse, Math.ceil((at - morseCtx.currentTime + 0.3) * 1000));
  }
  function renderMorse() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!morseLetters || !AC) { $('tb-morse').hidden = true; setPanel(null); return; }
    $('tb-morse').hidden = false;
    var c = $('morse-code');
    while (c.firstChild) c.removeChild(c.firstChild);
    for (var i = 0; i < morseLetters.length; i++) {
      var sp = document.createElement('span');
      sp.className = 'mc';
      sp.textContent = morseLetters.charAt(i) + ' ' + MORSE[morseLetters.charAt(i)];
      c.appendChild(sp);
    }
    c.setAttribute('aria-label', t('morseh') + ': ' + morseLetters);
    $('morse-h').textContent = t('morseh');
    morseLabel();
  }

  /* ---------- find the ghost station (a small game on the same dial) ---------- */
  var GHOST_SECONDS = 20, GHOST_WIN = 2;
  var gState = 'idle', gLeft = 0, gTimer = null, gTone = null, gWordKey = '', gResultKey = '', gLastSay = 0, gLastWord = '';
  var G = (function () {                          // deterministic per address, kept clear of the message, home and hidden channels
    var h = fnv1a((path.toLowerCase().replace(/\/+$/, '') || '/') + '#ghost');
    var g = BAND_MIN + (h % (BAND_MAX - BAND_MIN + 1)), n = 0;
    while (n < 201 && (Math.abs(g - F) < 30 || Math.abs(g - HOME_F) < 25 || Math.abs(g - SECRET_F) < 25)) {
      g = BAND_MIN + ((g - BAND_MIN + 37) % (BAND_MAX - BAND_MIN + 1)); n++;
    }
    return g;
  })();
  function gSay(text) { var l = $('g-live'); if (l) l.textContent = text; gLastSay = Date.now(); }
  function gWord(d) { return d <= GHOST_WIN ? 'gOn' : d <= 8 ? 'gHot' : d <= 20 ? 'gWarm' : d <= 40 ? 'gCool' : 'gCold'; }
  function renderGame() {
    var start = $('g-start-label'); if (!start) return;
    start.textContent = (gState === 'won' || gState === 'ended') ? t('gAgain') : t('gStart');
    $('g-start').hidden = gState === 'running';
    $('g-run').hidden = gState !== 'running';
    $('g-word').textContent = gWordKey ? t(gWordKey) : '';
    var r = $('g-result');
    if (gResultKey) { r.textContent = t(gResultKey).replace('{f}', fmt(G)); r.hidden = false; } else r.hidden = true;
    var tm = $('g-time');
    tm.hidden = !(gState === 'running' && !reduce);
    tm.textContent = t('gTime').replace('{s}', String(gLeft));
  }
  function gTone_stop() {
    if (gTone && actx) { try { gTone.g.gain.setTargetAtTime(0, actx.currentTime, 0.03); gTone.o.stop(actx.currentTime + 0.3); } catch (e) { /* already stopped */ } }
    gTone = null;
  }
  function endGame(how) {                         // how: won, lost, skipped, closed
    clearInterval(gTimer); gTimer = null; gTone_stop();
    gState = how === 'won' ? 'won' : how === 'closed' ? 'idle' : 'ended';
    gWordKey = '';
    gResultKey = how === 'won' ? 'gWin' : how === 'lost' ? 'gLost' : how === 'skipped' ? 'gSkipped' : '';
    if (how === 'skipped') { tuner.value = String(G); update(); }
    renderGame();
    if (gResultKey) gSay(t(gResultKey).replace('{f}', fmt(G)));
  }
  function startGame() {
    stopAuto();
    gState = 'running'; gResultKey = ''; gWordKey = 'gCold'; gLastWord = '';
    gLeft = GHOST_SECONDS;
    tuner.value = String(G > 980 ? 890 : 1070);   // start on the far side from the ghost
    if (soundOn && actx && actx.state !== 'closed') {
      var o = actx.createOscillator(), g = actx.createGain();
      o.type = 'sine'; o.frequency.value = 260; g.gain.value = 0; o.connect(g); g.connect(actx.destination); o.start();
      gTone = { o: o, g: g };
    }
    renderGame();
    update();
    if (!reduce) {
      gTimer = setInterval(function () {
        gLeft -= 1;
        if (gLeft <= 0) { endGame('lost'); return; }
        $('g-time').textContent = t('gTime').replace('{s}', String(gLeft));
      }, 1000);
    }
    gSay(t('gStarted'));
    tuner.focus();
  }
  function gameUpdate(v) {
    var d = Math.abs(v - G), prox = clamp(1 - d / 70, 0, 1), key = gWord(d);
    $('g-bar').style.width = Math.round(prox * 100) + '%';
    if (key !== gWordKey) { gWordKey = key; $('g-word').textContent = t(key); }
    if (key !== gLastWord) {
      gLastWord = key;
      if (Date.now() - gLastSay > 1500) gSay(t(key));      // polite and rate-limited
    }
    if (gTone && actx) {
      gTone.o.frequency.setTargetAtTime(260 + 520 * prox, actx.currentTime, 0.05);
      gTone.g.gain.setTargetAtTime(0.045 * prox, actx.currentTime, 0.05);
    }
  }
  function gameLock() {
    if (gState !== 'running') return;
    var d = Math.abs(parseInt(tuner.value, 10) - G);
    if (d <= GHOST_WIN) endGame('won');
    else { $('g-result').textContent = t('gMiss'); $('g-result').hidden = false; gSay(t('gMiss')); }
  }
  function initGame() {
    $('g-start').addEventListener('click', startGame);
    $('g-lock').addEventListener('click', gameLock);
    $('g-skip').addEventListener('click', function () { endGame('skipped'); });
    tuner.addEventListener('keydown', function (e) {
      if (gState === 'running' && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); gameLock(); }
    });
  }
  function initExtras() {
    initGame();
    extrasReady = true;
    for (var i = 0; i < PANELS.length; i++) {
      (function (name) {
        $('tb-' + name).addEventListener('click', function () { togglePanel(name); });
        $('panel-' + name).addEventListener('keydown', function (e) {
          if (e.key === 'Escape') { setPanel(null); $('tb-' + name).focus(); }
        });
      })(PANELS[i]);
    }
    $('ref-copy').addEventListener('click', copyReport);
    $('morse').addEventListener('click', playMorse);
    $('speak').addEventListener('click', toggleSpeak);
    if ('speechSynthesis' in window && window.speechSynthesis.addEventListener) {
      window.speechSynthesis.addEventListener('voiceschanged', function () { $('speak').hidden = !speechOK(); });
    }
    renderExtras();
  }

  /* ---------- gentle auto-tune: the dial drifts onto the signal in about 4 seconds, any touch or key stops it ---------- */
  var autoWait = null, autoTimer = null;
  function stopAuto() { clearTimeout(autoWait); clearInterval(autoTimer); autoWait = autoTimer = null; }
  function startAuto() {
    if (reduce) return;                           // reduced motion: the message is already shown at once
    autoWait = setTimeout(function () {
      autoTimer = setInterval(function () {
        var v = parseInt(tuner.value, 10);
        if (document.hidden || gState === 'running') { stopAuto(); return; }
        if (v === F) { stopAuto(); return; }
        tuner.value = String(v + (F > v ? 1 : -1));
        update();
      }, 50);
    }, 1200);
  }

  /* ---------- wire it up ---------- */
  function init() {
    $('asked-path').textContent = shown;       // textContent only
    $('asked-line').hidden = false; $('lang-box').hidden = false;   // these need JavaScript, so they only appear with it
    try { var raw = load('deadair.visited'); visited = raw ? JSON.parse(raw) : []; } catch (e) { visited = []; }
    if (!Array.isArray(visited)) visited = [];
    buildScale();
    seenBefore = visited.indexOf(F) !== -1;
    var lh = load('deadair.lastHour'); lastHour = lh === null || lh === '' ? null : parseInt(lh, 10); if (isNaN(lastHour)) lastHour = null;
    store('deadair.lastHour', String(new Date().getHours()));
    if (visited.indexOf(F) === -1) { visited.push(F); store('deadair.visited', JSON.stringify(visited.slice(-60))); }

    var start = F + 80 <= BAND_MAX ? F + 80 : F - 80;     // start far from the signal
    if (Math.abs(start - HOME_F) < 30 || Math.abs(start - SECRET_F) < 30) {
      var alt = start === F + 80 ? F - 80 : F + 80;        // never start on the home or hidden channel
      if (alt >= BAND_MIN && alt <= BAND_MAX && Math.abs(alt - HOME_F) >= 30 && Math.abs(alt - SECRET_F) >= 30) start = alt;
      else start = clamp(F + 55, BAND_MIN, BAND_MAX);
    }
    tuner.value = String(start);
    $('receiver').hidden = false;
    initExtras();
    applyLang();

    tuner.addEventListener('input', function () { stopAuto(); update(); });
    ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) { tuner.addEventListener(ev, stopAuto); });
    $('skip').addEventListener('click', stopAuto);
    $('skip').addEventListener('click', function () {
      forced = true; tuner.value = String(F); update();
    });
    $('sound').addEventListener('click', toggleSound);
    $('slip').addEventListener('click', saveSlip);
    var chips = document.querySelectorAll('.chip[data-lang]');
    for (var i = 0; i < chips.length; i++) {
      chips[i].addEventListener('click', function (e) {
        lang = e.currentTarget.getAttribute('data-lang'); store('deadair.lang', lang); applyLang();
      });
    }
    update();
    startAuto();

    if (!reduce) {                              // slow static: about 4 frames a second, low contrast, off once locked
      setInterval(function () {
        if (document.hidden || forced || locked) return;
        update();
      }, 250);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
