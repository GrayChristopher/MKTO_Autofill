# MKTO_Autofill

Prefill embedded Marketo forms for returning visitors so they type less, convert faster, and submit cleaner records.

![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat&logo=javascript&logoColor=black)
![Marketo](https://img.shields.io/badge/Marketo-5C4C9F?style=flat&logo=adobe&logoColor=white)
![License: MIT](https://img.shields.io/badge/License-MIT-green?style=flat)

Marketing ops toolkit for two common Marketo form setups: a WordPress sitewide autofill that looks up a known lead from the `_mkto_trk` cookie, and a Webflow prefill script that reads the same cookie and maps values onto form fields.

![Returning visitor form fills from a known Marketo lead](docs/returning-visitor-prefill.gif)

A returning visitor with `_mkto_trk` lands on an empty demo request form. The lookup fills name, email, company, phone, and title.

| Before | After |
| --- | --- |
| ![Empty Marketo form for a returning visitor](docs/prefill-before.png) | ![Marketo form prefilled from the known lead](docs/prefill-after.png) |

The same visit, captured from the local demo: cookie present and fields empty, then the known lead written onto the form.

```mermaid
flowchart LR
  Cookie["_mkto_trk cookie"] --> Script["mkto-autofill.js"]
  Script --> Ajax["WordPress AJAX marketo_api"]
  Ajax --> Token["Marketo identity token"]
  Token --> Lookup["Lead lookup by cookie"]
  Lookup --> Lead["email, firstName, lastName, company, phone, title"]
  Lead --> Vals["form.vals()"]
  Vals --> Fields["Email, FirstName, LastName, Company, Phone, Title"]
```

Cookie to form fields on the WordPress path. The browser posts the tracking cookie, the server looks up the lead, and the form receives the mapped values.

## Why this exists

Returning visitors already live in Marketo. When every gated asset, demo request, and contact form still asks for name, email, company, phone, and title, three problems show up at once:

- **Form friction.** Extra fields slow completion, especially on mobile and on short landing pages.
- **Conversion.** Known leads abandon forms they have already filled out on earlier visits.
- **Data quality.** Retyped values drift: nicknames, old titles, personal emails, and incomplete company names.
- **Returning visitors.** Marketo already associates the browser with a lead through `_mkto_trk`. These scripts use that association to refill the form.

Both scripts are used in production. The WordPress path does the lookup on the server. The Webflow path reads the site cookie setup and maps the returned values onto form fields.

## Features

- Sitewide autofill for embedded Marketo forms through `MktoForms2.whenReady`
- WordPress AJAX lookup of a Marketo lead by cookie (`filterType=cookies`)
- Prefill of Email, FirstName, LastName, Company, Phone, and Title
- Webflow prefill of first name, last name, email address, and company name
- Cookie reader helper in the Webflow script, plus a `readCookie()` fallback in the WordPress autofill script
- Server-side Marketo REST credentials, kept out of the browser on the WordPress path

## Repository layout

```
src/mkto-autofill.js              Browser script for WordPress Marketo embeds
src/wordpress-marketo-ajax.php    WordPress AJAX handler and Marketo REST lookup
src/mkto-prefill-webflow.js       Browser script for Webflow Marketo embeds
demo/                             Local page with a stubbed Marketo form
docs/                             Prefill captures used in this README
```

## Local demo

`demo/index.html` loads `src/mkto-autofill.js` against a mock Marketo form. Forms 2.0, jQuery `$.post`, and the WordPress AJAX lookup are stubbed. Lead values are fictional. No Munchkin ID or live Marketo instance is used.

```bash
node demo/serve.js
```

Open `http://127.0.0.1:4173/demo/?visit=returning` to set a fake `_mkto_trk` cookie and watch the form fill. Open `http://127.0.0.1:4173/demo/` for a first visit with an empty form.

## How each script works

### WordPress sitewide autofill

`src/mkto-autofill.js` waits until a Marketo form is ready. It reads `_mkto_trk` with `readCookie()`. If the site already defines that helper, the script uses it. If not, the included fallback reads the cookie. When the cookie is present, the script posts the value to the WordPress AJAX action `marketo_api` at `theme_ajax_object.ajax_url`. The response is parsed as JSON and written onto the form with `form.vals()`.

`src/wordpress-marketo-ajax.php` handles that request for logged-in and logged-out visitors. It URL-encodes `&` in the cookie value, requests a Marketo client-credentials token, then calls the Lead API with `filterType=cookies`. When a lead is found, it returns `email`, `firstName`, `lastName`, `company`, `phone`, and `title`.

```mermaid
flowchart TD
  A[Visitor opens a page with an embedded Marketo form] --> B[MktoForms2.whenReady fires]
  B --> C[Read the _mkto_trk cookie]
  C --> D{Cookie present?}
  D -->|No| E[Leave the form empty]
  D -->|Yes| F[POST cookie value to WordPress action marketo_api]
  F --> G[Request Marketo REST access token]
  G --> H[Look up lead by cookie]
  H --> I{Lead found?}
  I -->|No| E
  I -->|Yes| J[Return email, name, company, phone, title]
  J --> K[form.vals prefills the Marketo form]
```

### Webflow prefill

`src/mkto-prefill-webflow.js` defines `readCookie`, reads `_mkto_trk`, and parses the cookie payload used by the site. On success it maps `firstName`, `lastName`, `email`, and `company` onto the Webflow field names `first name`, `last name`, `email address`, and `company name`.

This script is used in production and expects the site's cookie setup. Prefill runs when that cookie payload includes the mapped lead fields.

```mermaid
flowchart TD
  A[Webflow page loads Marketo form] --> B[MktoForms2.whenReady fires]
  B --> C[readCookie _mkto_trk]
  C --> D{Cookie present?}
  D -->|No| E[Leave the form empty]
  D -->|Yes| F[Parse the site cookie payload]
  F --> G{Lead fields available?}
  G -->|No| H[Leave the form empty]
  G -->|Yes| I[form.vals prefills Webflow field names]
```

## Installation

### WordPress and Marketo

1. In Marketo Admin, create a REST API client and note the instance host, client ID, and client secret.
2. Copy `src/wordpress-marketo-ajax.php` into the active theme or a small plugin. Replace `222-ENM-584.mktorest.com`, `client_id`, and `client_secret` with your values.
3. Make sure the front end exposes the AJAX URL as `theme_ajax_object.ajax_url`. A typical theme setup is:

```php
wp_enqueue_script('theme-ajax', get_template_directory_uri() . '/js/mkto-autofill.js', array('jquery'), null, true);
wp_localize_script('theme-ajax', 'theme_ajax_object', array(
  'ajax_url' => admin_url('admin-ajax.php'),
));
```

4. Load jQuery, the Marketo Forms 2.0 embed, and `src/mkto-autofill.js` on every page that renders a Marketo form. `readCookie()` is provided by the site when it is already defined globally, or by the fallback included in the autofill script.
5. Confirm the Marketo form field names are `Email`, `FirstName`, `LastName`, `Company`, `Phone`, and `Title`. Update the `prefill` object if your form uses different API names.

Config options on this path:

| Setting | Where | Role |
| --- | --- | --- |
| `_mkto_trk` | Browser cookie | Marketo tracking cookie sent to WordPress |
| `marketo_api` | AJAX `action` | WordPress handler name |
| `theme_ajax_object.ajax_url` | Localized script | WordPress AJAX endpoint |
| Marketo instance host | PHP | Identity and Lead API base URL |
| `client_id` / `client_secret` | PHP | Server-side REST credentials |
| Lead fields | PHP `fields=` list | Values requested from Marketo |
| Prefill keys | JavaScript `prefill` object | Marketo form field API names |

### Webflow and Marketo

1. Embed the Marketo form on the Webflow page so `MktoForms2` is available.
2. In Webflow, open Site settings or Page settings, then Custom Code, and paste `src/mkto-prefill-webflow.js` in the footer. You can also load the file from a hosted URL.
3. Match form field names to the keys in the script: `first name`, `last name`, `email address`, and `company name`. Update those keys if the Webflow or Marketo field names differ.
4. Publish the site and test with a browser that already has a `_mkto_trk` cookie from a prior Marketo visit.

### Google Tag Manager

Use a Custom HTML tag that runs after the Marketo form embed:

```html
<script src="https://example.com/path/to/mkto-autofill.js"></script>
```

Fire the tag on pages that contain a Marketo form. The WordPress autofill script still needs jQuery and `theme_ajax_object.ajax_url`. `readCookie()` comes from the site or from the fallback in the autofill file. Keep the PHP handler on the WordPress server. Place Marketo REST credentials in GTM only if you are serving a static file with no secrets in it.

## Code snippets

WordPress lookup from the browser:

```javascript
MktoForms2.whenReady(function (form) {
  var value = readCookie('_mkto_trk');

  if (readCookie('_mkto_trk')) {
    $.post(theme_ajax_object.ajax_url, {
      action: "marketo_api",
      value: value
    }, function (response) {
      var marketovalues = JSON.parse(response);
      form.vals({
        "Email": marketovalues.email,
        "FirstName": marketovalues.firstName,
        "LastName": marketovalues.lastName,
        "Company": marketovalues.company,
        "Phone": marketovalues.phone,
        "Title": marketovalues.title
      });
    });
  }
});
```

Webflow field map:

```javascript
const prefill = {
  "first name": data.firstName || '',
  "last name": data.lastName || '',
  "email address": data.email || '',
  "company name": data.company || ''
};

form.vals(prefill);
```

## Browser and privacy notes

- Both scripts depend on cookies. If the browser blocks `_mkto_trk`, the forms stay empty.
- The WordPress path sends the tracking cookie to your server, then Marketo returns lead fields to the browser so the form can be filled. Treat that response as personal data.
- The PHP handler currently places the access token and cookie value on the Marketo request URL. Keep that call on the server.
- Load these scripts after your consent manager allows marketing cookies. Skip the lookup when the visitor has declined tracking.
- Keep lead values in the form and in the AJAX response body. Leave PII out of page URLs, query strings, and analytics hits.
- Store Marketo client ID and client secret on the server. The sample PHP uses placeholder credentials.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| Cookie lookup does not start | Confirm `_mkto_trk` is present. `readCookie()` is provided by the site or by the fallback in `src/mkto-autofill.js`. |
| `MktoForms2 is not defined` | Load the Marketo Forms 2.0 embed before these scripts. |
| `$ is not defined` | The WordPress autofill script uses jQuery `$.post`. Enqueue jQuery first. |
| `theme_ajax_object is not defined` | Localize the script with `ajax_url` pointing at `admin-ajax.php`. |
| AJAX returns empty | Confirm the visitor has `_mkto_trk`, the REST credentials work, and Marketo finds a lead for that cookie. The PHP handler prints JSON only when a lead record is present. |
| `JSON.parse` fails | The handler returned an empty body or HTML. Check the PHP error log and the Marketo token response. |
| Fields stay blank after a successful lookup | Align `form.vals()` keys with the form field API names. |
| Webflow form stays empty | Confirm the site cookie setup matches what the Webflow script expects, and that the mapped field names match the form. |
| Prefill works on one page only | Load the script sitewide, or on every template that embeds a Marketo form. |

## Roadmap

- Gate both scripts on marketing cookie consent
- Make field maps and the Marketo instance host configurable
- Handle empty AJAX responses without throwing on `JSON.parse`
- Cache the Marketo access token for its lifetime

## License

MIT. See [LICENSE](LICENSE). Copyright 2026 Christopher Gray.
