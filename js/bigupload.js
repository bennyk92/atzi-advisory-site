/* ATZI Advisory - large file uploads straight to Google Drive.
   The backend creates a one-time resumable upload link for the right deal folder; the browser then sends the file
   directly to Google Drive (no 50 MB Apps Script limit). Files up to 5 GB. */
(function () {
  var SMALL = 20 * 1024 * 1024;          // smaller files keep the regular path
  var MAX = 5 * 1024 * 1024 * 1024;      // 5 GB per file
  function send(file, ctx, post, onProgress) {
    if (file.size > MAX) return Promise.reject(new Error(file.name + ' is over 5 GB.'));
    var body = { action: 'uploadSession', fileName: file.name, mimeType: file.type || 'application/octet-stream', size: file.size, origin: location.origin };
    for (var k in ctx) body[k] = ctx[k];
    return post(body).then(function (r) {
      if (!r || !r.success || !r.url) throw new Error((r && r.error) || 'The upload could not start.');
      return new Promise(function (res, rej) {
        var x = new XMLHttpRequest();
        x.open('PUT', r.url, true);
        x.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
        x.upload.onprogress = function (e) { if (onProgress && e.lengthComputable) onProgress(e.loaded / e.total); };
        x.onload = function () { (x.status === 200 || x.status === 201) ? res({ name: r.name }) : rej(new Error('Upload of ' + file.name + ' failed (' + x.status + ').')); };
        x.onerror = function () { rej(new Error('Upload of ' + file.name + ' was interrupted. Please try again.')); };
        x.send(file);
      });
    });
  }
  window.ATZIUpload = { SMALL: SMALL, MAX: MAX, send: send, isLarge: function (f) { return f.size > SMALL; } };
})();
