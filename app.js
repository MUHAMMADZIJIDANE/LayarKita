/* Fitur interaktif LayarKita: notifikasi, komentar, dan rating bintang. */
(function () {
  "use strict";
  var filmSedangTayang = [
    { title: "Digger", id: "digger", message: "Digger kini tayang di bioskop. Tonton aksi miliarder minyak yang menghebohkan dunia!" },
    { title: "The Conjuring", id: "conjuring", message: "The Conjuring sedang tayang. Berani menonton horor ini di layar lebar?" },
    { title: "Wildwood", id: "wildwood", message: "Wildwood, animasi stop motion dari Laika, kini hadir di bioskop." },
    { title: "Clayface", id: "clayface", message: "Clayface dari semesta DC sedang tayang. Saksikan di bioskop!" },
    { title: "Bapak Paling Jujur", id: "bapak-paling-jujur", message: "Bapak Paling Jujur sedang tayang. Komedi pencalonan gubernur yang kocak!" },
    { title: "Aplikasi Iblis", id: "aplikasi-iblis", message: "Aplikasi Iblis sedang tayang. Jangan buka aplikasi misterius itu sendirian!" },
    { title: "Street Fighter", id: "street-fighter", message: "Street Fighter sedang tayang. Adu jutsu para legenda dimulai!" },
    { title: "Empat Musim Pertiwi", id: "empat-musim-pertiwi", message: "Empat Musim Pertiwi sedang tayang. Drama suspense yang menegangkan." },
    { title: "Forgotten Island", id: "forgotten-island", message: "Forgotten Island sedang tayang. Petualangan fantasi di pulau terlupakan!" }
  ];
  var filmAkanTayang = [
    { title: "Laut Bercerita", id: "laut-bercerita", message: "Laut Bercerita akan tayang 29 Oktober 2026. Adaptasi novel Leila S. Chudori." },
    { title: "The Doll Ghawiah", id: "the-doll-ghawiah", message: "The Doll Ghawiah akan tayang 29 Oktober 2026, tersedia juga format IMAX." },
    { title: "The Intern", id: "the-intern", message: "The Intern akan tayang 30 Oktober 2026. Gi Ho memulai karier intern senior!" },
    { title: "Godzilla Minus Zero", id: "godzilla-minus-zero", message: "Godzilla Minus Zero akan tayang 3 November 2026. Monster raksasa kembali!" },
    { title: "Ramayana: Part 1", id: "ramayana-part-1", message: "Ramayana: Part 1 masuk daftar film yang akan tayang. Jangan sampai terlewat!" },
    { title: "Violent Night 2", id: "violent-night-2", message: "Violent Night 2 akan segera tayang. Santa kembali beraksi!" },
    { title: "Avengers: Doomsday", id: "avengers-doomsday", message: "Avengers: Doomsday masuk daftar film yang akan tayang." },
    { title: "Dune: Part Three", id: "dune-part-three", message: "Dune: Part Three dijadwalkan tayang 18 Desember 2026." }
  ];
  /* Semua film di website dipakai untuk popup & histori notifikasi */
  var semuaFilm = filmSedangTayang
    .map(function (f) { return { title: f.title, id: f.id, status: "Sedang tayang", message: f.message }; })
    .concat(filmAkanTayang.map(function (f) { return { title: f.title, id: f.id, status: "Akan tayang", message: f.message }; }));
  var IKON_NOTIF = "LK"; // Badge logo LayarKita pada popup notifikasi
  var tambahHistoriFilm = function (film) {}; // Diisi saat popup notifikasi siap

  /* ===== Suara notifikasi ===== */
  var SUARA_NOTIF = "sounds/notif-ting.mp3";
  var audioNotif = null;
  function siapkanAudio() {
    if (!audioNotif) {
      try {
        audioNotif = new Audio(SUARA_NOTIF);
        audioNotif.preload = "auto";
      } catch (e) { audioNotif = null; }
    }
    return audioNotif;
  }
  /* Dicoba langsung tanpa interaksi pengguna; jika browser mengizinkan autoplay, suara bunyi otomatis */
  function bunyikanNotifikasi() {
    var audio = siapkanAudio();
    if (!audio) return;
    try {
      audio.muted = false;
      audio.volume = 1;
      audio.currentTime = 0;
      var p = audio.play();
      if (p && p.then) {
        p.catch(function () {
          /* Fallback: mulai dalam mode bisu (umumnya diizinkan browser), lalu langsung diaktifkan */
          try {
            audio.muted = true;
            var p2 = audio.play();
            if (p2 && p2.then) {
              p2.then(function () {
                audio.muted = false;
                audio.volume = 1;
                audio.currentTime = 0;
              }).catch(function () {});
            }
          } catch (e) {}
        });
      }
    } catch (e) {}
  }
  /* Fallback tambahan: begitu ada interaksi apa pun, audio langsung disiapkan agar popup berikutnya pasti bersuara */
  (function () {
    var terbuka = false;
    var acara = ["pointerdown", "touchend", "keydown"];
    function bukaKunci() {
      if (terbuka) return;
      terbuka = true;
      acara.forEach(function (ev) { document.removeEventListener(ev, bukaKunci); });
      var audio = siapkanAudio();
      if (!audio) return;
      audio.muted = true;
      var p = audio.play();
      if (p && p.then) {
        p.then(function () {
          audio.pause();
          audio.muted = false;
          audio.currentTime = 0;
        }).catch(function () { audio.muted = false; });
      }
    }
    acara.forEach(function (ev) { document.addEventListener(ev, bukaKunci); });
  })();
  var header = document.querySelector(".header__inner");
  if (header && !document.getElementById("lk-notification")) {
    var wrap = document.createElement("div");
    wrap.className = "lk-notification";
    wrap.id = "lk-notification";
    wrap.innerHTML = '<button class="lk-notif-button" type="button" aria-label="Buka notifikasi" aria-expanded="false" aria-controls="lk-notif-popup" title="Notifikasi"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg><span class="lk-notif-badge" hidden></span></button>' +
      '<div class="lk-notif-overlay" id="lk-notif-popup" hidden><section class="lk-notif-popup" role="dialog" aria-labelledby="lk-notif-title"><div class="lk-notif-heading"><div><strong id="lk-notif-title">Notifikasi Film</strong><span>Film yang masuk dari popup notifikasi</span></div><button class="lk-notif-close" type="button" aria-label="Tutup notifikasi">&times;</button></div><div class="lk-notif-list"></div></section></div>';
    header.appendChild(wrap);
    var list = wrap.querySelector(".lk-notif-list");
    var btn = wrap.querySelector(".lk-notif-button");
    var overlay = wrap.querySelector(".lk-notif-overlay");
    var popup = wrap.querySelector(".lk-notif-popup");
    var closeBtn = wrap.querySelector(".lk-notif-close");
    var badge = wrap.querySelector(".lk-notif-badge");

    /* Histori notifikasi: setiap film yang muncul di popup otomatis masuk ke sini */
    var histori = [];
    var belumDilihat = 0;
    var MAKS_HISTORI = 100; // Riwayat cukup untuk semua film di website
    var KUNCI_HISTORI = "layarkita-histori-notifikasi";
    try {
      var tersimpan = JSON.parse(localStorage.getItem(KUNCI_HISTORI));
      if (Array.isArray(tersimpan)) histori = tersimpan.slice(0, MAKS_HISTORI);
    } catch (e) {}

    function waktuRelatif(iso) {
      var selisih = Date.now() - new Date(iso).getTime();
      if (!(selisih >= 0)) return "now";
      var detik = Math.floor(selisih / 1000);
      if (detik <= 5) return "now";
      if (detik < 60) return detik + " detik lalu";
      var menit = Math.floor(detik / 60);
      if (menit < 60) return menit + " menit lalu";
      var jam = Math.floor(menit / 60);
      if (jam < 24) return jam + " jam lalu";
      return Math.floor(jam / 24) + " hari lalu";
    }

    function buatItemHistori(entri, terbaru) {
      var item = document.createElement("a");
      item.className = "lk-notif-item";
      item.href = "detail.html#" + entri.id;
      var icon = document.createElement("span");
      icon.className = "lk-notif-item__icon";
      icon.textContent = IKON_NOTIF;
      var body = document.createElement("span");
      body.className = "lk-notif-item__body";
      var top = document.createElement("span");
      top.className = "lk-notif-item__top";
      var status = document.createElement("span");
      status.className = "lk-notif-status";
      status.textContent = entri.status;
      var time = document.createElement("span");
      time.className = "lk-notif-time";
      time.textContent = terbaru ? "now" : waktuRelatif(entri.waktu);
      var title = document.createElement("strong");
      title.textContent = entri.title;
      var message = document.createElement("small");
      message.textContent = entri.message;
      top.append(status, time);
      body.append(top, title, message);
      item.append(icon, body);
      return item;
    }

    function renderHistori() {
      list.innerHTML = "";
      if (!histori.length) {
        var kosong = document.createElement("p");
        kosong.className = "lk-notif-empty";
        kosong.textContent = "Belum ada notifikasi. Notifikasi film akan muncul otomatis setiap 20 detik.";
        list.appendChild(kosong);
        return;
      }
      histori.forEach(function (entri, i) {
        list.appendChild(buatItemHistori(entri, i === 0));
      });
    }

    function simpanHistori() {
      try { localStorage.setItem(KUNCI_HISTORI, JSON.stringify(histori)); } catch (e) {}
    }

    function perbaruiBadge() {
      if (belumDilihat > 0) {
        badge.textContent = belumDilihat > 9 ? "9+" : String(belumDilihat);
        badge.hidden = false;
      } else {
        badge.hidden = true;
      }
    }

    /* Dipanggil setiap kali banner popup menampilkan film */
    tambahHistoriFilm = function (film) {
      histori.unshift({
        id: film.id,
        title: film.title,
        status: film.status || "Sedang tayang",
        message: film.message,
        waktu: new Date().toISOString()
      });
      if (histori.length > MAKS_HISTORI) histori.length = MAKS_HISTORI;
      simpanHistori();
      renderHistori();
      belumDilihat++;
      perbaruiBadge();
    };

    function closePopup() {
      overlay.hidden = true;
      btn.setAttribute("aria-expanded", "false");
    }
    function posisiPopup() {
      var header = document.querySelector(".header");
      if (header) {
        var bawah = header.getBoundingClientRect().bottom;
        popup.style.top = Math.round(bawah + 8) + "px";
      }
    }
    function openPopup() {
      overlay.hidden = false;
      posisiPopup();
      belumDilihat = 0;
      perbaruiBadge();
      renderHistori();
      btn.setAttribute("aria-expanded", "true");
      closeBtn.focus();
    }
    window.addEventListener("resize", function () {
      if (!overlay.hidden) posisiPopup();
    });
    btn.addEventListener("click", function () {
      if (overlay.hidden) openPopup(); else closePopup();
    });
    closeBtn.addEventListener("click", closePopup);
    overlay.addEventListener("click", function (e) {
      if (e.target === overlay) closePopup();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !overlay.hidden) {
        closePopup();
        btn.focus();
      }
    });
  }

  /* ===== Banner notifikasi otomatis setiap 20 detik (semua film di website) ===== */
  var stack = document.createElement("div");
  stack.className = "lk-toast-stack";
  stack.id = "lk-toast-stack";
  document.body.appendChild(stack);
  var indeksFilm = 0;

  function hilangkanToast(toast, langsung) {
    if (!toast || !toast.isConnected) return;
    if (langsung) { toast.remove(); return; }
    toast.classList.remove("is-visible");
    toast.classList.add("is-leaving");
    setTimeout(function () { toast.remove(); }, 400);
  }

  function tampilkanToastFilm() {
    var film = semuaFilm[indeksFilm % semuaFilm.length];
    indeksFilm++;
    bunyikanNotifikasi();

    var toast = document.createElement("a");
    toast.className = "lk-toast";
    toast.href = "detail.html#" + film.id;
    toast.setAttribute("role", "status");
    toast.setAttribute("aria-label", "Notifikasi: " + film.title);

    var icon = document.createElement("span");
    icon.className = "lk-toast__icon";
    icon.textContent = IKON_NOTIF;

    var body = document.createElement("span");
    body.className = "lk-toast__body";

    var top = document.createElement("span");
    top.className = "lk-toast__top";
    var app = document.createElement("span");
    app.className = "lk-toast__app";
    app.textContent = "LayarKita";
    var time = document.createElement("span");
    time.className = "lk-toast__time";
    time.textContent = "now";
    top.append(app, time);

    var title = document.createElement("span");
    title.className = "lk-toast__title";
    title.textContent = film.title;
    var msg = document.createElement("span");
    msg.className = "lk-toast__msg";
    msg.textContent = film.message;
    body.append(top, title, msg);
    toast.append(icon, body);

    stack.appendChild(toast);

    /* Film yang baru muncul masuk ke histori notifikasi secara otomatis */
    tambahHistoriFilm(film);
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { toast.classList.add("is-visible"); });
    });

    var timerPergi = setTimeout(function () { hilangkanToast(toast); }, 6000);
    toast.addEventListener("click", function () {
      clearTimeout(timerPergi);
      hilangkanToast(toast, true);
    });
  }

  setTimeout(tampilkanToastFilm, 3000);
  setInterval(tampilkanToastFilm, 20000);

  function safeKey(id) { return "layarkita-feedback-" + id; }
  function readData(id) {
    try { return JSON.parse(localStorage.getItem(safeKey(id))) || { comments: [], ratings: [] }; }
    catch (e) { return { comments: [], ratings: [] }; }
  }
  function saveData(id, data) { localStorage.setItem(safeKey(id), JSON.stringify(data)); }
  document.querySelectorAll(".detail-item").forEach(function (article) {
    var id = article.id;
    if (!id || article.querySelector(".lk-feedback")) return;
    var titleEl = article.querySelector(".detail__title");
    var title = titleEl ? titleEl.textContent.trim() : id;
    var section = document.createElement("section");
    section.className = "lk-feedback";
    section.innerHTML = '<h3>Ulasan Penonton</h3><p class="lk-feedback-intro">Berikan rating dan tulis komentar Anda tentang film ini.</p><div class="lk-rating-summary"><div><strong class="lk-average">0.0</strong><span class="lk-stars-display">☆☆☆☆☆</span><small class="lk-total">Belum ada rating</small></div></div><form class="lk-feedback-form"><label>Rating Anda</label><div class="lk-star-picker" role="radiogroup" aria-label="Pilih rating bintang"><button type="button" data-star="1" aria-label="1 bintang">★</button><button type="button" data-star="2" aria-label="2 bintang">★</button><button type="button" data-star="3" aria-label="3 bintang">★</button><button type="button" data-star="4" aria-label="4 bintang">★</button><button type="button" data-star="5" aria-label="5 bintang">★</button></div><label for="lk-name-' + id + '">Nama</label><input id="lk-name-' + id + '" name="name" maxlength="40" placeholder="Nama Anda" required><label for="lk-comment-' + id + '">Komentar</label><textarea id="lk-comment-' + id + '" name="comment" maxlength="500" rows="3" placeholder="Tulis komentar..." required></textarea><button class="btn lk-submit" type="submit">Kirim Ulasan</button></form><div class="lk-comment-list" aria-live="polite"></div>';
    article.appendChild(section);
    var selected = 0, stars = Array.from(section.querySelectorAll("[data-star]"));
    stars.forEach(function (star) {
      star.addEventListener("click", function () { selected = Number(star.dataset.star); updateStars(); });
      star.addEventListener("mouseenter", function () { paintStars(Number(star.dataset.star)); });
      star.addEventListener("mouseleave", updateStars);
    });
    function paintStars(value) { stars.forEach(function (s) { s.classList.toggle("active", Number(s.dataset.star) <= value); }); }
    function updateStars() { paintStars(selected); }
    function render() {
      var data = readData(id), total = data.ratings.length;
      var avg = total ? data.ratings.reduce(function (a, b) { return a + b; }, 0) / total : 0;
      section.querySelector(".lk-average").textContent = avg.toFixed(1);
      section.querySelector(".lk-stars-display").textContent = "★★★★★".slice(0, Math.round(avg)) + "☆☆☆☆☆".slice(0, 5 - Math.round(avg));
      section.querySelector(".lk-total").textContent = total ? total + " rating" : "Belum ada rating";
      var list = section.querySelector(".lk-comment-list");
      list.innerHTML = "";
      if (!data.comments.length) { var empty = document.createElement("p"); empty.className = "lk-empty"; empty.textContent = "Belum ada komentar. Jadilah yang pertama memberikan ulasan."; list.appendChild(empty); }
      data.comments.slice().reverse().forEach(function (c) {
        var card = document.createElement("div"); card.className = "lk-comment";
        var head = document.createElement("div"); head.className = "lk-comment-head";
        var name = document.createElement("strong"); name.textContent = c.name;
        var rating = document.createElement("span"); rating.className = "lk-comment-stars"; rating.textContent = "★".repeat(c.rating) + "☆".repeat(5-c.rating);
        var body = document.createElement("p"); body.textContent = c.comment;
        var date = document.createElement("small"); date.textContent = c.date;
        head.append(name, rating); card.append(head, body, date); list.appendChild(card);
      });
    }
    section.querySelector("form").addEventListener("submit", function (e) {
      e.preventDefault();
      var form = e.currentTarget, name = form.elements.name.value.trim(), comment = form.elements.comment.value.trim();
      if (!selected) { alert("Silakan pilih rating bintang terlebih dahulu."); return; }
      if (!name || !comment) return;
      var data = readData(id);
      data.ratings.push(selected);
      data.comments.push({ name: name, comment: comment, rating: selected, date: new Date().toLocaleDateString("id-ID") });
      saveData(id, data); form.reset(); selected = 0; updateStars(); render();
    });
    render();
  });
})();
