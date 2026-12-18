/* ---------- ضغط الميديا قبل الرفع (صور + فيديو) ---------- */
(function () {
  'use strict';

  var IMG_MAX = 1600;        // أطول ضلع للصورة بعد الضغط
  var IMG_Q = 0.75;          // جودة الضغط
  var VID_MAX_BYTES = 20 * 1024 * 1024;  // أقصى حجم فيديو مسموح
  var VID_MAX_SEC = 60;                  // أقصى مدة فيديو مسموحة
  var VID_EDGE = 1280;                   // أطول ضلع للفيديو بعد إعادة الترميز
  var VID_BITRATE = 2200000;             // ~2.2 ميجابت/ث
  var VID_TRY_ABOVE = 5 * 1024 * 1024;   // نحاول نعيد ترميز الفيديو لو أكبر من كده

  var webp = null;
  function webpOK() {
    if (webp !== null) return webp;
    try {
      var c = document.createElement('canvas');
      c.width = c.height = 1;
      webp = c.toDataURL('image/webp').indexOf('data:image/webp') === 0;
    } catch (e) { webp = false; }
    return webp;
  }

  function extFor(type) {
    if (!type) return 'bin';
    if (type.indexOf('webp') >= 0) return 'webp';
    if (type.indexOf('jpeg') >= 0 || type.indexOf('jpg') >= 0) return 'jpg';
    if (type.indexOf('png') >= 0) return 'png';
    if (type.indexOf('mp4') >= 0) return 'mp4';
    if (type.indexOf('webm') >= 0) return 'webm';
    if (type.indexOf('quicktime') >= 0) return 'mov';
    return 'bin';
  }

  /* ---------- الصور ---------- */
  function compressImage(file) {
    return new Promise(function (resolve) {
      var before = file.size || 0;
      var type = file.type || '';
      if (type.indexOf('image/') !== 0) return resolve({blob: file, before: before, after: before, skipped: 'not-image'});
      if (/gif|svg/.test(type)) return resolve({blob: file, before: before, after: before, skipped: 'animated'});

      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        try {
          var w = img.naturalWidth, h = img.naturalHeight;
          var scale = Math.min(1, IMG_MAX / Math.max(w, h));
          var tw = Math.max(1, Math.round(w * scale));
          var th = Math.max(1, Math.round(h * scale));
          var c = document.createElement('canvas');
          c.width = tw; c.height = th;
          var ctx = c.getContext('2d');
          if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, tw, th);
          var out = webpOK() ? 'image/webp' : 'image/jpeg';
          c.toBlob(function (b) {
            try { URL.revokeObjectURL(url); } catch (e) {}
            if (!b) return resolve({blob: file, before: before, after: before, skipped: 'encode'});
            if (b.size >= before && scale === 1) {
              return resolve({blob: file, before: before, after: before, skipped: 'already-small', width: w, height: h, type: type});
            }
            resolve({blob: b, before: before, after: b.size, width: tw, height: th, type: out, resized: scale < 1});
          }, out, IMG_Q);
        } catch (e) {
          try { URL.revokeObjectURL(url); } catch (e2) {}
          resolve({blob: file, before: before, after: before, skipped: 'error'});
        }
      };
      img.onerror = function () {
        try { URL.revokeObjectURL(url); } catch (e) {}
        resolve({blob: file, before: before, after: before, skipped: 'decode'});
      };
      img.src = url;
    });
  }

  /* ---------- الفيديو ---------- */
  function videoMeta(file) {
    return new Promise(function (resolve) {
      var url = URL.createObjectURL(file);
      var v = document.createElement('video');
      var done = function (o) {
        try { URL.revokeObjectURL(url); } catch (e) {}
        resolve(o);
      };
      v.preload = 'metadata';
      v.muted = true;
      v.playsInline = true;
      v.onloadedmetadata = function () {
        done({duration: v.duration || 0, width: v.videoWidth || 0, height: v.videoHeight || 0});
      };
      v.onerror = function () { done({duration: 0, width: 0, height: 0}); };
      v.src = url;
    });
  }

  function pickVideoMime() {
    var list = ['video/webm;codecs=vp8,opus', 'video/webm;codecs=vp9,opus', 'video/webm', 'video/mp4'];
    for (var i = 0; i < list.length; i++) {
      try { if (window.MediaRecorder && MediaRecorder.isTypeSupported(list[i])) return list[i]; } catch (e) {}
    }
    return '';
  }

  /* إعادة ترميز داخل المتصفح: نرسم الفيديو على كانفس بمقاس أصغر ونسجله من جديد.
     بنشترط وجود captureStream على عنصر الفيديو عشان نحافظ على الصوت. */
  function reencodeVideo(file, meta) {
    return new Promise(function (resolve) {
      if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) return resolve(null);
      var v0 = document.createElement('video');
      if (typeof v0.captureStream !== 'function' && typeof v0.mozCaptureStream !== 'function') return resolve(null);
      var mime = pickVideoMime();
      if (!mime) return resolve(null);

      var url = URL.createObjectURL(file);
      var v = document.createElement('video');
      v.src = url;
      v.muted = true;
      v.playsInline = true;
      v.setAttribute('playsinline', '');

      var w = meta.width || 1280, h = meta.height || 720;
      var scale = Math.min(1, VID_EDGE / Math.max(w, h));
      var c = document.createElement('canvas');
      c.width = Math.max(2, Math.round(w * scale));
      c.height = Math.max(2, Math.round(h * scale));
      var ctx = c.getContext('2d');

      var stream = null, mr = null, chunks = [], finished = false;
      var timer = setTimeout(function () { finish(null); }, 150000);

      function finish(res) {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        try { v.pause(); } catch (e) {}
        try { if (stream) stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
        try { URL.revokeObjectURL(url); } catch (e) {}
        resolve(res);
      }

      v.onloadeddata = function () {
        try {
          var vStream = (typeof v.captureStream === 'function') ? v.captureStream()
                    : (typeof v.mozCaptureStream === 'function' ? v.mozCaptureStream() : null);
          var cStream = c.captureStream(24);
          var tracks = cStream.getVideoTracks();
          if (vStream) tracks = tracks.concat(vStream.getAudioTracks());
          stream = new MediaStream(tracks);
          mr = new MediaRecorder(stream, {mimeType: mime, videoBitsPerSecond: VID_BITRATE});
          mr.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
          mr.onstop = function () {
            var blob = new Blob(chunks, {type: mime.split(';')[0]});
            finish(blob.size ? {blob: blob, type: mime.split(';')[0], width: c.width, height: c.height} : null);
          };
          v.onended = function () { try { mr.stop(); } catch (e) { finish(null); } };
          mr.start(1000);
          var draw = function () {
            if (finished || v.paused || v.ended) return;
            try { ctx.drawImage(v, 0, 0, c.width, c.height); } catch (e) {}
            requestAnimationFrame(draw);
          };
          var p = v.play();
          if (p && p.then) p.then(function () { requestAnimationFrame(draw); }, function () { finish(null); });
          else requestAnimationFrame(draw);
        } catch (e) { finish(null); }
      };
      v.onerror = function () { finish(null); };
      v.load();
    });
  }

  function prepareVideo(file) {
    var before = file.size || 0;
    return videoMeta(file).then(function (meta) {
      if (meta.duration && meta.duration > VID_MAX_SEC) {
        return {blob: null, before: before, error: 'too_long', duration: meta.duration};
      }
      if (before > VID_MAX_BYTES) {
        return {blob: null, before: before, error: 'too_big', duration: meta.duration};
      }
      if (before < VID_TRY_ABOVE) {
        return {blob: file, before: before, after: before, duration: meta.duration, reencoded: false,
                width: meta.width, height: meta.height, type: file.type};
      }
      return reencodeVideo(file, meta).then(function (re) {
        if (re && re.blob && re.blob.size < before) {
          return {blob: re.blob, before: before, after: re.blob.size, duration: meta.duration,
                  reencoded: true, width: re.width, height: re.height, type: re.type};
        }
        return {blob: file, before: before, after: before, duration: meta.duration, reencoded: false,
                width: meta.width, height: meta.height, type: file.type};
      });
    });
  }

  function fmtBytes(n) {
    n = Number(n) || 0;
    if (n >= 1048576) return (n / 1048576).toFixed(1) + ' ميجا';
    if (n >= 1024) return Math.round(n / 1024) + ' كيلو';
    return n + ' بايت';
  }

  window.MC = {
    compressImage: compressImage,
    prepareVideo: prepareVideo,
    videoMeta: videoMeta,
    extFor: extFor,
    fmtBytes: fmtBytes,
    limits: {imgMax: IMG_MAX, imgQuality: IMG_Q, videoMaxBytes: VID_MAX_BYTES, videoMaxSec: VID_MAX_SEC}
  };
})();
