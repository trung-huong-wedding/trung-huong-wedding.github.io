import { sanitizeGuestName, stripHonorific, formatClock } from "./lib/text.js";
import { runSafely } from "./lib/safe.js";
import { resolveMap } from "./lib/maps.js";
import { thumbSrc, photoThumb } from "./lib/thumb.js";
import { orderedCouple } from "./lib/side.js";

export function setText(el, text) { if (el) el.textContent = text ?? ""; }

// Tạo phần tử DOM an toàn: chuỗi luôn đi qua text node (không bao giờ là HTML).
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === "class") el.className = v;
    else if (k === "dataset") Object.assign(el.dataset, v);
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const c of children.flat(Infinity)) {
    if (c == null || c === false) continue;
    el.append(c.nodeType ? c : document.createTextNode(String(c)));
  }
  return el;
}

export function sectionHead(heading) {
  return [
    h("p", { class: "orn reveal" }, "❦"),
    h("h2", { class: "sec__title script reveal", style: "--d:.15s" }, heading),
    h("span", { class: "rule reveal", style: "--d:.3s" }),
  ];
}

// Popup/overlay phải nằm trực tiếp trong <body>, nếu không sẽ bị kẹt dưới các section phía sau (stacking context).
export function mountOverlay(el) { document.getElementById(el.id)?.remove(); document.body.append(el); return el; }

export const renderers = []; // mỗi tính năng đăng ký: renderers.push((CONFIG) => {...})
// Mỗi khối render độc lập: config sai ở một khối chỉ làm khối đó trống, không làm hỏng cả trang (kể cả nút "Mở thiệp").
export function renderAll(CONFIG) {
  runSafely(renderers.map((fn) => () => fn(CONFIG)), (e, i) => console.error(`[render] khối #${i} lỗi — kiểm tra js/config.js:`, e));
}

// Ảnh nhẹ ở ngoài; nếu bản nhẹ chưa được tạo (404) thì tự dùng ảnh gốc. Ảnh gốc chỉ dùng khi phóng to.
export const withFallback = (orig) => (e) => { const im = e.target; if (im.dataset.fb) return; im.dataset.fb = "1"; im.src = orig; };

// Tên khách mời lấy từ URL (?to=...); không có tham số thì trả về "" và các dòng mời tương ứng không hiển thị.
const guestFromUrl = (C) => sanitizeGuestName(new URLSearchParams(location.search).get(C.guestParam ?? "to"), 80);

// ---- Hero ----
renderers.push((C) => {
  document.getElementById("heroBg").style.backgroundImage = `url("${C.hero.photo}")`;
  // nền chung của trang nội dung (ảnh lặp lại, phủ trắng 60% — xem css/tokens.css).
  // Phải đổi sang đường dẫn tuyệt đối: url() nằm trong biến CSS được tính theo file CSS (thư mục css/) chứ không theo trang, nên đường dẫn tương đối sẽ 404.
  const bg = C.decor?.background;
  document.getElementById("page")?.style.setProperty("--page-bg-image", bg ? `url("${new URL(bg, document.baseURI).href}")` : "none");
  setText(document.getElementById("heroLead"), C.hero.lead);
  // Hoa hai góc thẻ bìa: ảnh config.hero.flower (để trống thì không có hoa)
  const flowerEl = (cls) => h("img", { class: `hero__flower ${cls}`, src: C.hero.flower, alt: "", "aria-hidden": "true", decoding: "async", onerror: (e) => e.target.remove() });
  document.getElementById("heroGlass")?.replaceChildren(...(C.hero.flower ? [flowerEl("hero__flower--tl"), flowerEl("hero__flower--br")] : []));
  const [first, second] = orderedCouple(C); // thiệp nhà gái: cô dâu trước
  setText(document.getElementById("heroFirst"), first.name);
  setText(document.getElementById("heroSecond"), second.name);
  const d = C.dateLabel;
  setText(document.getElementById("heroDate"), `${d.weekday}, ${d.day} tháng ${d.month}, ${d.year}`);
  const guest = guestFromUrl(C);
  const g = document.getElementById("heroGuest");
  if (guest) { g.hidden = false; g.replaceChildren(h("strong", { class: "script hero__guest-name" }, guest)); } // chữ "Thân Mời" đã có ở dòng hero.lead phía trên
});

// ---- Lời mời, cô dâu chú rể, đếm ngược, thông tin lễ cưới ----
renderers.push((C) => {
  document.getElementById("invitation").replaceChildren(
    h("p", { class: "orn reveal" }, "❦"),
    h("h2", { class: "sec__title script reveal", style: "--d:.15s" }, C.invitation.heading),
    h("p", { class: "quote reveal", style: "--d:.3s" }, (C.invitation.lines ?? []).map((l, i) => [i ? h("br") : null, l])),
    // Có ?to=... thì "Trân trọng kính mời: <tên>" (tên Great Vibes, đậm), không có thì câu mời chung (invitation.body)
    h("p", { class: "lead reveal", style: "--d:.45s" }, ...(guestFromUrl(C)
      ? [`${C.ceremony?.inviteLabel ?? "Trân trọng kính mời"}: `, h("br", { class: "le__br-m" }), h("span", { class: "le__guest-name script" }, guestFromUrl(C)), h("br"), C.ceremony?.inviteLine2 ?? "Tới tham dự bữa cơm thân mật chung vui cùng gia đình chúng tôi"]
      : [C.invitation.body])),
  );

  // Khối đầu trang nội dung: hai ảnh nghiêng + tên (không lặp lại thẻ thiệp ở màn mở đầu)
  const cp = (p, cls) => h("div", { class: `cp ${cls}` },
    h("div", { class: "cp__photo" }, h("div", { class: "cp__frame" }, h("img", { src: thumbSrc(p.photo), alt: p.fullName, decoding: "async", onerror: withFallback(p.photo) }))),
    h("div", { class: "cp__text" }, h("div", { class: "cp__role" }, p.role), h("div", { class: "cp__name script" }, p.name), p.bio ? h("p", { class: "cp__bio" }, p.bio) : null));
  const cpl = orderedCouple(C);
  const D = C.decor ?? {};
  const deco = (cls, src) => src ? h("img", { class: `cpl__deco ${cls}`, src, alt: "", "aria-hidden": "true", decoding: "async", onerror: (e) => e.target.remove() }) : null;
  document.getElementById("thiep-cuoi").replaceChildren(
    h("div", { class: "cpl__stage" },
      deco("cpl__leaf cpl__leaf--a", D.leaf), deco("cpl__leaf cpl__leaf--b", D.leaf),
      // lấp hai góc trống (trên phải, dưới trái) bằng cành lá, cân với hoa lá đã có ở trên trái và dưới phải
      deco("cpl__fill cpl__fill--tr", D.flower ?? D.leaf), deco("cpl__fill cpl__fill--bl", D.flower ?? D.leaf),
      cp(cpl[0], "cp--a"), cp(cpl[1], "cp--b"), // a: trên trái, b: dưới phải (thiệp nhà gái: cô dâu ở a)
      deco("cpl__corner cpl__corner--tl", D.corner), deco("cpl__corner cpl__corner--br", D.corner)),
  );

  // ---- Thông tin lễ cưới (theo mẫu): bố mẹ hai bên, lời báo tin, tên cô dâu chú rể, giờ và ngày; sau đó đếm ngược + lịch ----
  const cer = C.ceremony, [g, br] = cpl, dl = C.dateLabel ?? {}; // g: bên trái, br: bên phải (thiệp nhà gái: g là cô dâu)
  const parentsCol = (p, label) => h("div", { class: "par" },
    h("span", { class: "par__label" }, label ?? cer.parentsLabel ?? "Ông Bà"),
    ...(p.parents ?? []).map((x) => h("span", { class: "par__name" }, stripHonorific(x))),
    p.address ? h("div", { class: "par__addr" }, p.address) : null);
  const duo = (p) => [h("h3", { class: "duo__name script" }, p.fullName || p.name), h("div", { class: "duo__title" }, p.title ?? p.role)];
  const venueText = cer.venue ?? cer.locationForCalendar ?? "";
  const pad2 = (v) => String(v ?? "").padStart(2, "0");
  document.getElementById("le-cuoi").replaceChildren(
    h("h2", { class: "le__title reveal" }, cer.heading),
    h("div", { class: "par-grid reveal", style: "--d:.1s" }, parentsCol(g, cer.parentsLabels?.[0]), h("div", { class: "par-sep", "aria-hidden": "true" }), parentsCol(br, cer.parentsLabels?.[1])),
    h("div", { class: "announce reveal", style: "--d:.15s" }, cer.announce ?? "TRÂN TRỌNG BÁO TIN\nLỄ THÀNH HÔN CỦA CON CHÚNG TÔI"),
    h("div", { class: "duo reveal", style: "--d:.2s" }, ...duo(g), h("div", { class: "duo__amp script", "aria-hidden": "true" }, "&"), ...duo(br)),
    h("div", { class: "evt reveal", style: "--d:.25s" },
      h("div", { class: "evt__where" }, h("span", { class: "evt__lbl" }, cer.venueLabel ?? "LỄ THÀNH HÔN TẠI"), venueText ? h("span", { class: "evt__venue" }, venueText) : null),
      // dòng 1: giờ + thứ; dòng 2: ngày tháng năm
      h("div", { class: "evt__line1" }, h("span", { class: "evt__lbl" }, "VÀO LÚC"), h("span", { class: "evt__time" }, formatClock(cer.startIso)), h("span", { class: "evt__bar", "aria-hidden": "true" }, "|"), h("span", { class: "evt__wd" }, String(dl.weekday ?? "").toUpperCase())),
      h("div", { class: "evt__line2" }, h("span", { class: "evt__day" }, pad2(dl.day)), h("span", { class: "evt__bar", "aria-hidden": "true" }, "|"), h("span", { class: "evt__mo" }, `THÁNG ${Number(dl.month) || dl.month}`), h("span", { class: "evt__bar", "aria-hidden": "true" }, "|"), h("span", { class: "evt__year" }, dl.year)),
      dl.lunar ? h("div", { class: "evt__lunar" }, dl.lunar) : null),

    h("div", { class: "cdbox" },
      h("p", { class: "eyebrow reveal" }, "Đếm ngược đến ngày cưới"),
      h("div", { class: "cd reveal", id: "cd", style: "--d:.2s" },
        ...["Ngày", "Giờ", "Phút", "Giây"].map((l, i) => h("div", { class: "cd__cell" }, h("b", { id: `cd${i}` }, "--"), h("span", {}, l)))),
      h("p", { class: "cd__done", id: "cdDone", hidden: true }, "Hôm nay là ngày vui của chúng mình ♥")),
    h("div", { class: "cal reveal", id: "cal", style: "--d:.2s" }),
    h("ol", { class: "timeline reveal", style: "--d:.3s" }, (cer.timeline ?? []).map((t) => h("li", {}, h("b", {}, t.time), h("span", {}, t.title)))),
  );
});

// ---- Câu chuyện tình yêu (cây thời gian) + Album (slide + xem tất cả) ----
renderers.push((C) => {
  const storyEl = document.getElementById("tinh-yeu"), chapters = C.story.chapters ?? [];
  storyEl.hidden = chapters.length === 0;
  if (chapters.length) storyEl.replaceChildren(
    ...sectionHead(C.story.heading),
    h("ol", { class: "tl", id: "tl" },
      h("span", { class: "tl__line", "aria-hidden": "true" }, h("span", { class: "tl__fill" })),
      ...chapters.map((c, i) => h("li", { class: `tl__item reveal${i % 2 ? " tl__item--alt" : ""}` },
        h("span", { class: "tl__dot", "aria-hidden": "true" }, "♥"),
        h("div", { class: "tl__card" },
          c.date ? h("p", { class: "script tl__date" }, c.date) : null,
          c.photo ? h("figure", { class: "tl__photo" }, h("img", { src: thumbSrc(c.photo), alt: c.photoAlt || c.title || "", decoding: "async", onerror: withFallback(c.photo) })) : null,
          c.title ? h("h3", { class: "tl__title" }, c.title) : null,
          c.text ? h("p", { class: "tl__text" }, c.text) : null)))),
  );

  const A = C.album, photos = A.photos ?? [], albumEl = document.getElementById("album");
  albumEl.hidden = photos.length === 0;
  if (photos.length) {
    const slides = photos.slice(0, A.sliderCount ?? 10);
    albumEl.replaceChildren(
      ...sectionHead(A.heading),
      h("div", { class: "ring reveal", id: "slider", "aria-roledescription": "carousel", "aria-label": A.heading },
        h("div", { class: "ring__stage" },
          slides.length > 1 ? [h("button", { class: "ring__nav ring__nav--prev", type: "button", "aria-label": "Ảnh trước" }, "‹"), h("button", { class: "ring__nav ring__nav--next", type: "button", "aria-label": "Ảnh sau" }, "›")] : null,
          h("div", { class: "ring__scene", id: "ringScene" }, slides.map((p, i) =>
            h("button", { class: "ring__item", type: "button", dataset: { index: i, src: photoThumb(p), full: p.src }, "aria-label": `Ảnh ${i + 1}: ${p.alt || ""}` },
              h("img", { alt: p.alt || "", decoding: "async", draggable: "false" }))))),
        slides.length > 1 ? h("div", { class: "ring__dots", id: "sliderDots" }, slides.map((_, i) => h("button", { type: "button", "aria-label": `Tới ảnh ${i + 1}`, dataset: { to: i } }))) : null),
      h("button", { class: "btn-soft reveal", id: "viewAll", type: "button", style: "--d:.2s" }, A.viewAllLabel ?? "Xem tất cả"),
    );
    mountOverlay(h("div", { class: "gallery", id: "gallery", role: "dialog", "aria-modal": "true", "aria-label": A.heading },
      h("button", { class: "gallery__x", type: "button", "aria-label": "Đóng" }, "✕"),
      h("div", { class: "gallery__grid" }, photos.map((p, i) =>
        h("button", { class: "gallery__item", type: "button", dataset: { index: i }, "aria-label": `Xem ảnh ${i + 1}` }, h("img", { dataset: { src: photoThumb(p), full: p.src }, alt: p.alt || "", decoding: "async" }))))));
  }
});

// ---- Thông tin tiệc cưới = địa chỉ các nơi tổ chức (bản đồ + nút chỉ đường), rồi đến xác nhận tham dự ngay dưới bản đồ; chân trang cảm ơn ----
renderers.push((C) => {
  const b = C.banquet, venues = C.venues?.items ?? [];
  const field = (label, control) => h("label", { class: "field" }, h("span", {}, label), control);
  const venueCard = (v, i) => {
    const m = resolveMap(v); // bản đồ nhúng + nút "Chỉ đường" (tự dựng từ địa chỉ nếu config thiếu hoặc dán nhầm link)
    return h("article", { class: "venue reveal", style: `--d:${i * .2}s` },
      v.side ? h("p", { class: "eyebrow" }, v.side) : null,
      v.time ? h("p", { class: "venue__time" }, v.time) : null, // giờ tiệc thân mật đứng trên cùng, rồi mới đến tên địa điểm và địa chỉ
      h("h3", { class: "script venue__name" }, v.name),
      h("p", { class: "venue__addr" }, v.address),
      m.embed ? h("div", { class: "venue__map" }, h("iframe", { src: m.embed, loading: "lazy", referrerpolicy: "no-referrer-when-downgrade", title: `Bản đồ ${v.side || v.name}`, allowfullscreen: true })) : null,
      m.link ? h("a", { class: "btn-soft", href: m.link, target: "_blank", rel: "noopener" }, "Chỉ đường") : null);
  };
  document.getElementById("tiec-cuoi").replaceChildren(
    ...sectionHead(b.heading),
    b.note ? h("p", { class: "lead reveal" }, b.note) : null,
    venues.length ? h("div", { class: "venues" }, venues.map(venueCard)) : null,
    h("form", { class: "rsvp reveal", id: "rsvpForm", novalidate: true },
      C.decor?.corner ? h("img", { class: "card-flower", src: C.decor.corner, alt: "", "aria-hidden": "true", loading: "lazy", decoding: "async", onerror: (e) => e.target.remove() }) : null,
      h("h3", { class: "script" }, b.rsvp?.heading ?? "Xác Nhận Tham Dự"),
      field("Họ và tên", h("input", { name: "name", type: "text", maxlength: "60", autocomplete: "name", required: true })),
      field("Số người đi cùng", h("input", { name: "count", type: "number", min: "1", max: "10", value: "1" })),
      h("div", { class: "rsvp__choice", role: "radiogroup", "aria-label": "Tham dự" },
        h("label", {}, h("input", { type: "radio", name: "att", value: "yes", checked: true }), h("span", {}, "Sẽ tham dự")),
        h("label", {}, h("input", { type: "radio", name: "att", value: "no" }), h("span", {}, "Rất tiếc không đến được"))),
      field("Lời nhắn", h("textarea", { name: "note", rows: "3", maxlength: "200" })),
      h("button", { class: "btn-soft", type: "submit" }, "Gửi xác nhận"),
      h("p", { class: "rsvp__thanks", id: "rsvpThanks", hidden: true, role: "status" }, b.rsvp?.thanks ?? "Cảm ơn bạn!"),
    ),
  );

  document.getElementById("thanks").replaceChildren(
    C.decor?.bottom ? h("img", { class: "thanks__bottom", src: C.decor.bottom, alt: "", "aria-hidden": "true", loading: "lazy", decoding: "async", onerror: (e) => e.target.remove() }) : null,
    h("p", { class: "orn reveal" }, "❦"),
    h("p", { class: "quote reveal", style: "--d:.2s" }, C.thanks.text),
    // "Tên A & Tên B": tách thành từng phần để điện thoại xuống dòng theo tên (không bẻ giữa một tên), xem .thanks__sign
    h("p", { class: "script thanks__sign reveal", style: "--d:.4s" }, String(C.thanks.sign ?? "").split(/\s*&\s*/).flatMap((t, i) => [i ? h("span", { class: "thanks__amp" }, "&") : null, h("span", { class: "thanks__name" }, t)])),
  );
});

// ---- Quà mừng: hộp quà vẽ bằng SVG (màu lấy từ biến theme) + popup QR ----
const GIFT_SVG = (w) => `<svg viewBox="0 0 120 120" width="${w}" aria-hidden="true">
  <rect x="14" y="52" width="92" height="60" rx="6" style="fill:var(--red)"/><rect x="54" y="52" width="12" height="60" style="fill:var(--gold)"/>
  <rect x="8" y="38" width="104" height="22" rx="6" style="fill:var(--pink)"/><rect x="54" y="38" width="12" height="22" style="fill:var(--gold)"/>
  <path d="M60 38 C 40 10, 14 22, 34 38 Z" style="fill:var(--pink-soft);stroke:var(--gold)" stroke-width="2"/><path d="M60 38 C 80 10, 106 22, 86 38 Z" style="fill:var(--pink-soft);stroke:var(--gold)" stroke-width="2"/>
  <circle cx="60" cy="38" r="6" style="fill:var(--gold)"/></svg>`;

renderers.push((C) => {
  const g = C.gift, people = g.people ?? [], el = document.getElementById("qua-mung");
  if (!el) return; // mục "Quà mừng" đã được tắt trong index.html: bỏ qua, không báo lỗi
  el.hidden = people.length === 0;
  if (!people.length) return;
  const mini = [{ l: "4%", t: "34%", r: "-22deg", w: 34 }, { l: "78%", t: "26%", r: "20deg", w: 38 }, { l: "8%", t: "62%", r: "-16deg", w: 26 }, { l: "82%", t: "60%", r: "14deg", w: 30 }];
  const confetti = ["--pink", "--gold", "--pink-soft", "--red", "--bg", "--wine"]; // màu theo theme
  const svgSpan = (cls, svg, extra = {}) => { const s = h("span", { class: cls, "aria-hidden": "true", ...extra }); s.innerHTML = svg; return s; };
  const box = h("button", { class: "gift", id: "giftBtn", type: "button", "aria-label": "Mở hộp quà mừng" },
    h("span", { class: "gift__star s1", "aria-hidden": "true" }, "✦"), h("span", { class: "gift__star s2", "aria-hidden": "true" }, "✦"), h("span", { class: "gift__star s3", "aria-hidden": "true" }, "✦"),
    h("span", { class: "gift__confetti", "aria-hidden": "true" }, confetti.map((c, i) => h("i", { style: `--c:var(${c});--a:${i * 60 - 150}deg;--dx:${(i - 2.5) * 26}px;--dl:${i * .05}s` }))),
    h("span", { class: "gift__bob" },
      ...mini.map((m, i) => svgSpan(`gift__mini m${i + 1}`, GIFT_SVG(m.w), { style: `left:${m.l};top:${m.t};--r:${m.r}` })),
      svgSpan("gift__main", GIFT_SVG(170)),
      h("span", { class: "gift__shadow", "aria-hidden": "true" })),
    h("span", { class: "gift__hint" }, g.hint));

  const card = (p) => h("div", { class: "qr" },
    h("h3", { class: "qr__role" }, p.role),
    h("div", { class: "qr__img" }, h("img", { src: p.qr, alt: `QR ${p.role}` })),
    h("p", { class: "qr__bank" }, p.bank), h("p", { class: "qr__acc" }, p.account), h("p", { class: "qr__name" }, p.name),
    h("div", { class: "qr__btns" },
      h("button", { class: "btn-soft", type: "button", dataset: { copy: p.account } }, "Sao chép STK"),
      h("a", { class: "btn-soft", href: p.qr, download: `qr-${p.role.toLowerCase().replace(/\s+/g, "-")}` }, "Lưu QR")));

  el.replaceChildren(
    ...sectionHead(g.heading),
    h("div", { class: "reveal", style: "--d:.2s" }, box),
  );
  mountOverlay(h("div", { class: "gift-modal", id: "giftModal", role: "dialog", "aria-modal": "true", "aria-label": g.heading },
    h("div", { class: "gift-modal__card" },
      h("button", { class: "gift-modal__x", type: "button", "aria-label": "Đóng" }, "✕"),
      h("p", { class: "script gift-modal__title" }, "Hộp quà yêu thương"),
      h("div", { class: "gift-modal__grid" }, people.map(card)))));
});

// ---- Sổ lưu bút ----
renderers.push((C) => {
  const g = C.guestbook;
  document.getElementById("so-luu-but").replaceChildren(
    ...sectionHead(g.heading),
    h("form", { class: "gb-form reveal", id: "gbForm", novalidate: true },
      h("label", { class: "field" }, h("span", {}, "Tên của bạn"), h("input", { name: "name", maxlength: String(g.maxName), autocomplete: "name" })),
      h("label", { class: "field" }, h("span", {}, "Lời chúc"), h("textarea", { name: "message", rows: "4", maxlength: String(g.maxMessage) })),
      h("p", { class: "gb-count", id: "gbCount" }, `0/${g.maxMessage}`),
      h("p", { class: "gb-msg", id: "gbMsg", role: "status" }),
      h("button", { class: "btn-soft", type: "submit", id: "gbSubmit" }, "Gửi lời chúc")),
    h("ul", { class: "gb-list", id: "gbList", tabindex: "0", "aria-label": "Danh sách lời chúc", style: `--gb-h:${Number(g.listHeight) > 0 ? Number(g.listHeight) : 500}px` }),
    h("button", { class: "btn-soft", type: "button", id: "gbMore", hidden: true }, "Xem thêm"),
  );
});
