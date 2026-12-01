import test from "node:test";
import assert from "node:assert/strict";
import { isBrideSide, applySide, orderedCouple } from "../js/lib/side.js";

const C = {
  weddingDate: "A", sideParam: "side",
  couple: { groom: { name: "G" }, bride: { name: "B" } },
  ceremony: { announce: "LỄ THÀNH HÔN", venueLabel: "LỄ THÀNH HÔN TẠI", venue: "nhà trai", startIso: "11h", parentsLabels: ["Nhà trai", "Nhà gái"], timeline: [1] },
  thanks: { text: "t", sign: "G & B" }, gift: { heading: "q", people: [{ role: "x" }] },
  venues: { heading: "h", items: [{ side: "Nhà Trai" }, { side: "Nhà Gái" }] },
  brideSide: { values: ["gai", "bride"], weddingDate: "B8", ceremony: { announce: "LỄ VU QUY", venueLabel: "LỄ VU QUY TẠI", venue: "nhà gái", startIso: "8h30" }, thanks: { sign: "B & G" } },
};

test("isBrideSide nhận ?side=gai / bride (không phân biệt hoa thường), từ chối giá trị khác", () => {
  assert.equal(isBrideSide("?side=gai", C), true);
  assert.equal(isBrideSide("?to=anh&side=BRIDE", C), true);
  assert.equal(isBrideSide("?side=trai", C), false);
  assert.equal(isBrideSide("", C), false);
});
test("không có ?side thì giữ nguyên config", () => {
  assert.equal(applySide(C, "?to=a"), C);
  assert.deepEqual(orderedCouple(C).map((p) => p.name), ["G", "B"]);
});
test("thiệp nhà gái: cô dâu trước, đổi nhãn/địa chỉ/giờ, đảo thứ tự địa điểm, không sửa config gốc", () => {
  const S = applySide(C, "?side=gai");
  assert.deepEqual(orderedCouple(S).map((p) => p.name), ["B", "G"]);
  assert.deepEqual(S.ceremony.parentsLabels, ["Nhà gái", "Nhà trai"]);
  assert.equal(S.ceremony.venue, "nhà gái"); assert.equal(S.ceremony.startIso, "8h30"); assert.deepEqual(S.ceremony.timeline, [1]);
  assert.equal(S.ceremony.announce, "LỄ VU QUY"); assert.equal(S.ceremony.venueLabel, "LỄ VU QUY TẠI");
  assert.equal(C.ceremony.announce, "LỄ THÀNH HÔN"); assert.equal(C.ceremony.venueLabel, "LỄ THÀNH HÔN TẠI");
  assert.equal(S.weddingDate, "B8"); assert.equal(S.thanks.sign, "B & G"); assert.equal(S.thanks.text, "t");
  assert.deepEqual(S.venues.items.map((v) => v.side), ["Nhà Gái", "Nhà Trai"]);
  assert.deepEqual(S.gift.people, []);
  assert.equal(C.gift.people.length, 1); assert.deepEqual(C.ceremony.parentsLabels, ["Nhà trai", "Nhà gái"]); assert.equal(C.venues.items[0].side, "Nhà Trai");
});
