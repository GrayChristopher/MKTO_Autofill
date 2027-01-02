/**
 * Minimal jQuery stand-in for the local demo.
 * src/mkto-autofill.js only calls $.post.
 */
(function () {
  function encode(data) {
    return Object.keys(data)
      .map(function (key) {
        return encodeURIComponent(key) + '=' + encodeURIComponent(data[key]);
      })
      .join('&');
  }

  function jquery() {}

  jquery.post = function (url, data, callback) {
    fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' },
      body: encode(data || {})
    })
      .then(function (response) {
        return response.text();
      })
      .then(function (text) {
        if (typeof callback === 'function') callback(text);
      });
    return jquery;
  };

  window.$ = window.jQuery = jquery;
})();
