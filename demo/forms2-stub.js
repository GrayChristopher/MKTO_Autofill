/**
 * Local stub of the Marketo Forms 2.0 browser API.
 * Enough for mkto-autofill.js and mkto-prefill-webflow.js to run
 * against the mock form on demo/index.html.
 */
(function () {
  var readyQueue = [];
  var formApi = null;

  function fieldMap(formEl) {
    var map = {};
    var fields = formEl.querySelectorAll('[name]');
    for (var i = 0; i < fields.length; i++) {
      map[fields[i].name] = fields[i];
    }
    return map;
  }

  function buildForm(formEl) {
    return {
      getFormElem: function () {
        return formEl;
      },
      vals: function (values) {
        var fields = fieldMap(formEl);
        if (typeof values === 'undefined') {
          var current = {};
          Object.keys(fields).forEach(function (name) {
            current[name] = fields[name].value;
          });
          return current;
        }
        Object.keys(values).forEach(function (name) {
          if (!fields[name]) return;
          fields[name].value = values[name] == null ? '' : String(values[name]);
          fields[name].dispatchEvent(new Event('input', { bubbles: true }));
          fields[name].dispatchEvent(new Event('change', { bubbles: true }));
        });
        formEl.dispatchEvent(new CustomEvent('mkto-prefill', { detail: values }));
        return values;
      }
    };
  }

  function flushReady() {
    var formEl = document.querySelector('form.mktoForm');
    if (!formEl) return;
    formApi = buildForm(formEl);
    while (readyQueue.length) {
      readyQueue.shift()(formApi);
    }
  }

  window.MktoForms2 = {
    whenReady: function (callback) {
      if (formApi) {
        callback(formApi);
        return;
      }
      readyQueue.push(callback);
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', flushReady);
      } else {
        flushReady();
      }
    }
  };
})();
