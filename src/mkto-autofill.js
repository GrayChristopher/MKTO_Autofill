/**
 * MKTO_Autofill: sitewide autofill for embedded Marketo forms
 *
 * When a Marketo form is ready, this script reads the _mkto_trk cookie
 * and posts that value to a WordPress AJAX action named marketo_api.
 * The matching PHP handler looks up the lead in Marketo and returns
 * JSON. The script then prefills Email, FirstName, LastName, Company,
 * Phone, and Title on the form.
 *
 * Requires: MktoForms2, jQuery, and the WordPress handler in
 * wordpress-marketo-ajax.php. readCookie() is used from the site
 * when it is already defined. This file includes a fallback helper
 * so it can also run standalone.
 *
 * Author: Christopher Gray
 * License: MIT
 */

if (typeof readCookie !== 'function') {
  readCookie = function (name) {
    var nameEQ = name + '=';
    var ca = document.cookie.split(';');
    for (var i = 0; i < ca.length; i++) {
      var c = ca[i].trim();
      if (c.indexOf(nameEQ) === 0) {
        return c.substring(nameEQ.length, c.length);
      }
    }
    return null;
  };
}

MktoForms2.whenReady(function (form) {

    var value = readCookie('_mkto_trk');

    if (readCookie('_mkto_trk')) {

      $.post( theme_ajax_object.ajax_url, {

          action: "marketo_api",

          value: value

        }, function( response ) {

          console.log(response);

          var marketovalues = JSON.parse(response);

          var prefill = {

            "Email" : marketovalues.email,

            "FirstName" : marketovalues.firstName,

            "LastName" : marketovalues.lastName,

            "Company" : marketovalues.company,

            "Phone" : marketovalues.phone,

            "Title" : marketovalues.title

          };

          form.vals(prefill);

      });

    }

  });
