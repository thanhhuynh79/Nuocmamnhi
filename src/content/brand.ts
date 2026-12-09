/**
 * Every brand string lives here. Swap the name in one place.
 * Alternates to test: "Chượp", "Nhà Thùng Cửa Bé".
 * Business details below are shown in the Contact section; empty = "Đang cập nhật".
 */
export const brand = {
  name: 'Nhĩ',
  nameAscii: 'Nhi',
  studio: 'Quies Studio',
  village: 'Cửa Bé',
  city: 'Nha Trang',
  province: 'Khánh Hòa',
  // Map pin: approximate centre of Cửa Bé, Vĩnh Trường ward, Nha Trang.
  geo: { lat: 12.2017, lng: 109.2093 },
  siteUrl: 'https://nhi.quies.studio', // placeholder domain, set before deploy
  contactEmail: '' as string, // TODO(owner): inquiry email; also turns the order form into a mailto
  phone: '' as string, // TODO(owner): hotline, e.g. '0912 345 678'
  zalo: '' as string, // TODO(owner): Zalo number, digits only, e.g. '0912345678'
  /** Social links for the footer, e.g. { label: 'Instagram', url: 'https://…' }. Empty = hidden. */
  social: [] as { label: string; url: string }[],
  /** Index into content `tagline.options`. 0 = default approved for first review. */
  taglineIndex: 0,
} as const;

export type Brand = typeof brand;
