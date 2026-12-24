/* Khaled Yousry — the desert scene in the prayer card.
   One picture all day: sand and a walking caravan that never move, and a sky,
   sun and stars that follow the six prayer periods. */
(function () {
  'use strict';
  var A = App._;
  var CAMEL = '<symbol id="sc-camel" viewBox="0 0 110 90">' +
    '<ellipse cx="55" cy="54" rx="27" ry="10"/><path d="M36 50 q10-14 19-1"/>' +
    '<path d="M78 52 q7-10 6-19 q0-5 4-5 q4 0 4 5 q0 11-7 19"/>' +
    '<path d="M90 31 q7-1 7 3 q0 3-4 3"/>' +
    '<rect x="33" y="60" width="3.4" height="21" rx="1.7"/><rect x="41" y="60" width="3.4" height="21" rx="1.7"/>' +
    '<rect x="65" y="60" width="3.4" height="21" rx="1.7"/><rect x="73" y="60" width="3.4" height="21" rx="1.7"/>' +
    '</symbol>';

  /* which of the six the clock is in right now */
  function phase() {
    var pi = A.prayerInfo(), now = Date.now(), at = {};
    for (var i = 0; i < pi.list.length; i++) at[pi.list[i].k] = pi.list[i].at.getTime();
    if (now < at.fajr) return 'night';
    if (now < at.sunrise) return 'dawn';
    if (now < at.dhuhr) return 'sunrise';
    if (now < at.asr) return 'noon';
    if (now < at.maghrib) return 'asr';
    if (now < at.isha) return 'sunset';
    return 'night';
  }

  function html(ph) {
    ph = ph || phase();
    var stars = '';
    if (ph === 'night' || ph === 'dawn') {
      var n = ph === 'night' ? 18 : 9, out = '';
      for (var i = 0; i < n; i++) {
        out += '<i style="left:' + ((i * 47 + 11) % 94) + '%;top:' + ((i * 23 + 6) % (ph === 'night' ? 46 : 26)) +
          '%;animation-delay:' + ((i % 6) * 0.8).toFixed(1) + 's"></i>';
      }
      stars = '<div class="sc-st">' + out + '</div>';
    }
    var cv = '<svg class="sc-cv" viewBox="0 0 330 92" aria-hidden="true"><defs>' + CAMEL + '</defs>' +
      '<use href="#sc-camel" x="2" y="2" width="78" height="62"/>' +
      '<use href="#sc-camel" x="84" y="10" width="66" height="52"/>' +
      '<use href="#sc-camel" x="146" y="6" width="60" height="48"/>' +
      '<use href="#sc-camel" x="204" y="14" width="54" height="43"/></svg>';
    return '<div class="sc" data-phase="' + ph + '" aria-hidden="true">' +
      '<div class="sc-sky"></div>' + stars + '<div class="sc-gl"></div><div class="sc-sun"></div>' +
      '<div class="sc-d1"></div><div class="sc-d2"></div>' + cv + '</div>';
  }

  /* Four windows for the card clip: fajr->dhuhr, dhuhr->maghrib, maghrib->isha,
     isha->fajr. Asr sits inside the dhuhr->maghrib clip, as he wanted. */
  function win() {
    var pi = A.prayerInfo(), now = Date.now(), at = {};
    for (var i = 0; i < pi.list.length; i++) at[pi.list[i].k] = pi.list[i].at.getTime();
    if (now < at.fajr) return 'isha';
    if (now < at.dhuhr) return 'fajr';
    if (now < at.maghrib) return 'dhuhr';
    if (now < at.isha) return 'maghrib';
    return 'isha';
  }


  window.CARD_VIDEO = {
    fajr: 'card-fajr.mp4', dhuhr: 'card-dhuhr.mp4',
    maghrib: 'card-maghrib.mp4', isha: 'card-isha.mp4'
  };

  App.scene = { phase: phase, html: html, win: win };
})();
