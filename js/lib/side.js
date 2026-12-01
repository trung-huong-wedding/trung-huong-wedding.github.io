// Thiệp nhà gái: URL có ?side=gai (tên tham số và giá trị đặt trong config) thì cô dâu đứng trước chú rể ở mọi nơi,
// nhà gái bên trái, và giờ/địa điểm lễ lấy theo config.brideSide. Hàm thuần: không sửa config gốc.
export function isBrideSide(search, C) {
  const v = new URLSearchParams(search).get(C?.sideParam ?? "side");
  return !!v && (C?.brideSide?.values ?? ["gai", "bride"]).includes(v.trim().toLowerCase());
}

export function applySide(C, search) {
  if (!isBrideSide(search, C)) return C;
  const o = C.brideSide ?? {};
  return {
    ...C,
    side: "bride",
    weddingDate: o.weddingDate ?? C.weddingDate,
    ceremony: { ...C.ceremony, ...o.ceremony, parentsLabels: [...(C.ceremony?.parentsLabels ?? [])].reverse() }, // [cột trái, cột phải] đổi chỗ
    thanks: { ...C.thanks, ...o.thanks },
    gift: { ...C.gift, people: [] }, // thiệp nhà gái không có mục quà mừng: mảng rỗng thì section và mục menu tự ẩn
    venues: { ...C.venues, items: [...(C.venues?.items ?? [])].reverse() },
  };
}

// [người đứng trước, người đứng sau]: chú rể trước (mặc định) hoặc cô dâu trước (thiệp nhà gái)
export const orderedCouple = (C) => (C.side === "bride" ? [C.couple.bride, C.couple.groom] : [C.couple.groom, C.couple.bride]);
