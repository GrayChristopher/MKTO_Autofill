<?php
/**
 * MKTO_Autofill: WordPress AJAX handler for Marketo lead lookup
 *
 * Receives the _mkto_trk cookie value from mkto-autofill.js, requests
 * a Marketo REST access token, looks up the lead by cookie, and
 * returns email, firstName, lastName, company, phone, and title as JSON.
 *
 * Replace the Marketo instance host, client_id, and client_secret
 * before use. Keep credentials on the server.
 *
 * Author: Christopher Gray
 * License: MIT
 */

add_action( 'wp_ajax_marketo_api', 'marketo_api_handler' );

add_action( 'wp_ajax_nopriv_marketo_api', 'marketo_api_handler' );



function marketo_api_handler() {

  $value = $_POST['value'];

  if ($value) {

      $value = str_replace('&', '%26', $value);

      $token = wp_remote_get('https://222-ENM-584.mktorest.com/identity/oauth/token?grant_type=client_credentials&client_id=asdfasdfasdfasdf&client_secret=asdfasdfasdfasdf');

      $token = json_decode($token['body']);

      $token = $token->access_token;

      if ($token) {

          $marketodata = wp_remote_get('https://222-ENM-584.mktorest.com/rest/v1/leads.json?access_token=' . $token . '&filterType=cookies&filterValues=' . $value . '&fields=email,firstName,lastName,company,phone,title');

          $marketodata = json_decode($marketodata['body']);

          $marketodata = $marketodata->result[0];

          if ($marketodata !== null) {

              echo json_encode($marketodata);

          }

      }

  }

  wp_die();

}
