// Dữ liệu ban đầu, chép nguyên văn từ frontend (xem spec mục 5 "Dữ liệu ban đầu").
// Nguồn: fe/src/catalog.ts, spaImages.ts, team.ts, pages/user/Booking.tsx, pages/user/Services.tsx,
// pages/admin/AdminExtra.tsx, AdminProducts.tsx, AdminUsers.tsx.

const img = {
  body: '/home/service-body.webp',
  facial: '/home/service-facial.webp',
  acupressure: '/home/service-acupressure.webp',
  acne: '/home/service-acne.webp',
  headSpa: '/home/service-headspa.webp',
  studio: '/home/studio.webp',
};

export const settings = {
  shopName: 'Anh Thơ Beauty & Spa',
  phone: '08686868686',
  email: 'hello@anhthobeauty.vn',
  address: 'Số 8386 - Nam Đàn, Nghệ An',
  openTime: '08:00',
  closeTime: '18:00',
  zaloUrl: 'https://zalo.me/8486868686',
  freeShippingThreshold: 500000,
  shippingFee: 30000,
  standardWorkDays: 26,
  bookingSlots: [
    '08:00',
    '09:00',
    '10:00',
    '11:00',
    '13:00',
    '14:00',
    '15:00',
    '16:00',
    '17:00',
  ],
};

export const tiers = [
  {
    name: 'Bạc',
    color: '#9CA3AF',
    serviceDiscountPercent: 5,
    productDiscountPercent: 3,
    sortOrder: 1,
  },
  {
    name: 'Vàng',
    color: '#D4A017',
    serviceDiscountPercent: 10,
    productDiscountPercent: 5,
    sortOrder: 2,
  },
  {
    name: 'Kim cương',
    color: '#5B8DEF',
    serviceDiscountPercent: 15,
    productDiscountPercent: 10,
    sortOrder: 3,
  },
];

export const categories = [
  {
    id: 'face',
    type: 'product',
    nameVi: 'Chăm sóc da mặt',
    nameEn: 'Face care',
    description: 'Sản phẩm dành cho quy trình chăm sóc da mặt.',
  },
  {
    id: 'body',
    type: 'product',
    nameVi: 'Chăm sóc body',
    nameEn: 'Body care',
    description: 'Sản phẩm chăm sóc cơ thể.',
  },
  {
    id: 'hair',
    type: 'product',
    nameVi: 'Chăm sóc tóc',
    nameEn: 'Hair care',
    description: 'Sản phẩm chăm sóc tóc và da đầu.',
  },
  {
    id: 'wellness',
    type: 'product',
    nameVi: 'Thực phẩm chức năng',
    nameEn: 'Wellness',
    description: 'Sản phẩm bổ sung và chăm sóc sức khỏe.',
  },
  {
    id: 'gift',
    type: 'product',
    nameVi: 'Quà tặng',
    nameEn: 'Gifts',
    description: 'Bộ quà và sản phẩm dành tặng người thân.',
  },
  {
    id: 'skin-service',
    type: 'service',
    nameVi: 'Chăm sóc da',
    nameEn: 'Skin care',
    description: 'Các liệu trình chăm sóc và cải thiện làn da.',
  },
  {
    id: 'relax-service',
    type: 'service',
    nameVi: 'Thư giãn',
    nameEn: 'Relaxation',
    description: 'Liệu trình thư giãn và chăm sóc cơ thể.',
  },
  {
    id: 'technology-service',
    type: 'service',
    nameVi: 'Công nghệ cao',
    nameEn: 'Advanced technology',
    description: 'Liệu trình ứng dụng công nghệ chăm sóc hiện đại.',
  },
] as const;

const stocks = [18, 12, 25, 15, 10, 8, 20, 5];

export const products = [
  {
    id: 'serum',
    categoryId: 'face',
    nameVi: 'Serum phục hồi da Anh Thơ Glow',
    nameEn: 'Anh Tho Glow Repair Serum',
    descriptionVi: 'Cấp ẩm và nuôi dưỡng làn da rạng rỡ.',
    descriptionEn: 'Hydrates and nourishes for a radiant glow.',
    price: 680000,
    oldPrice: 890000,
    image: '/products/serum.svg',
    badge: 'best',
  },
  {
    id: 'cream',
    categoryId: 'face',
    nameVi: 'Kem dưỡng ẩm chuyên sâu',
    nameEn: 'Deep Moisture Cream',
    descriptionVi: 'Dưỡng mềm, hỗ trợ hàng rào bảo vệ da.',
    descriptionEn: 'Softens and supports the skin barrier.',
    price: 520000,
    image: '/products/cream.svg',
    badge: 'new',
  },
  {
    id: 'cleanser',
    categoryId: 'face',
    nameVi: 'Sữa rửa mặt dịu nhẹ',
    nameEn: 'Gentle Face Cleanser',
    descriptionVi: 'Làm sạch dịu nhẹ, không gây khô căng.',
    descriptionEn: 'A gentle cleanse without dryness.',
    price: 320000,
    oldPrice: 390000,
    image: '/products/cleanser.svg',
    badge: 'sale',
  },
  {
    id: 'body-oil',
    categoryId: 'body',
    nameVi: 'Tinh dầu dưỡng thể hoa cỏ',
    nameEn: 'Botanical Body Oil',
    descriptionVi: 'Nuôi dưỡng làn da mềm mại sau khi tắm.',
    descriptionEn: 'Leaves skin feeling soft after bathing.',
    price: 450000,
    image: '/products/serum.svg',
    badge: 'new',
  },
  {
    id: 'hair-serum',
    categoryId: 'hair',
    nameVi: 'Tinh chất dưỡng tóc',
    nameEn: 'Nourishing Hair Serum',
    descriptionVi: 'Chăm sóc ngọn tóc khô xơ, tăng độ bóng mượt.',
    descriptionEn: 'Nourishes dry ends for a silky finish.',
    price: 390000,
    image: '/products/cleanser.svg',
  },
  {
    id: 'collagen',
    categoryId: 'wellness',
    nameVi: 'Thực phẩm bổ sung collagen',
    nameEn: 'Collagen Wellness Blend',
    descriptionVi: 'Bổ sung dưỡng chất cho quy trình chăm sóc toàn diện.',
    descriptionEn: 'A thoughtful addition to your wellness routine.',
    price: 790000,
    image: '/products/cream.svg',
    badge: 'best',
  },
  {
    id: 'gift-set',
    categoryId: 'gift',
    nameVi: 'Bộ quà chăm sóc da',
    nameEn: 'Skin Care Gift Set',
    descriptionVi: 'Món quà dịu dàng dành cho người bạn yêu quý.',
    descriptionEn: 'A gentle gift for someone you care about.',
    price: 980000,
    image: '/products/serum.svg',
    badge: 'new',
  },
  {
    id: 'body-cream',
    categoryId: 'body',
    nameVi: 'Kem dưỡng thể mềm mịn',
    nameEn: 'Silky Body Cream',
    descriptionVi: 'Dưỡng ẩm mỗi ngày với hương thơm nhẹ nhàng.',
    descriptionEn: 'Daily moisture with a soft, delicate scent.',
    price: 420000,
    oldPrice: 520000,
    image: '/products/cream.svg',
    badge: 'sale',
  },
].map((p, i) => ({
  ...p,
  badge: (p.badge ?? null) as 'new' | 'best' | 'sale' | null,
  oldPrice: p.oldPrice ?? null,
  sku: `SP${String(i + 1).padStart(3, '0')}`,
  stock: stocks[i],
  lowStockThreshold: 5,
  sortOrder: i + 1,
}));

// Thứ tự, tên và từ khóa theo catalog.ts; giá + thời lượng theo Booking.tsx;
// short / subtitle / detail (→ description) / secondary (→ gallery) theo Services.tsx (acupressure ← mục "massage").
export const services = [
  {
    id: 'body',
    categoryId: 'relax-service',
    featured: true,
    price: 890000,
    durationMinutes: 90,
    image: img.body,
    nameVi: 'Chăm sóc body',
    nameEn: 'Body care',
    keywords: 'body massage massage body toàn thân thư giãn',
    shortVi: 'Thư giãn · thải độc · tôn dáng',
    shortEn: 'Relax · refresh · renew',
    subtitleVi: 'Chăm sóc toàn thân chuyên sâu',
    subtitleEn: 'A complete body ritual',
    descriptionVi:
      'Liệu trình chăm sóc body tại Anh Thơ kết hợp massage chuyên sâu cùng tinh chất thiên nhiên, giúp cơ thể thư giãn và làn da mềm mại, săn chắc hơn.',
    descriptionEn:
      'A restorative body ritual pairing expert massage with natural care to relax the body and leave skin feeling soft and smooth.',
    gallery: [img.body, img.acupressure, img.studio],
  },
  {
    id: 'facial',
    categoryId: 'skin-service',
    featured: true,
    price: 680000,
    durationMinutes: 60,
    image: img.facial,
    nameVi: 'Massage mặt',
    nameEn: 'Facial massage',
    keywords: 'mặt facial da massage chăm sóc skin',
    shortVi: 'Làm sạch · cấp ẩm · trẻ hóa làn da',
    shortEn: 'Cleanse · hydrate · refresh',
    subtitleVi: 'Làn da tươi sáng, mịn màng',
    subtitleEn: 'A fresh, radiant complexion',
    descriptionVi:
      'Liệu trình chăm sóc da mặt được điều chỉnh theo tình trạng da, kết hợp làm sạch sâu, cấp ẩm và massage thư giãn để làn da rạng rỡ, mềm mịn hơn.',
    descriptionEn:
      'A facial tailored to your skin, combining deep cleansing, hydration, and a relaxing massage for a refreshed, radiant complexion.',
    gallery: [img.acne, img.body, img.facial],
  },
  {
    id: 'acupressure',
    categoryId: 'relax-service',
    featured: false,
    price: 590000,
    durationMinutes: 60,
    image: img.acupressure,
    nameVi: 'Bấm huyệt',
    nameEn: 'Acupressure',
    keywords: 'bấm huyệt massage pressure thư giãn',
    shortVi: 'Thả lỏng · cân bằng · phục hồi',
    shortEn: 'Unwind · rebalance · restore',
    subtitleVi: 'Thư giãn sâu, tái tạo năng lượng',
    subtitleEn: 'Deep relaxation, renewed energy',
    descriptionVi:
      'Những động tác massage nhẹ nhàng giúp cơ thể thả lỏng, xoa dịu căng thẳng và đưa bạn trở về trạng thái cân bằng.',
    descriptionEn:
      'Gentle massage techniques help release tension, relax the body, and restore a sense of balance.',
    gallery: [img.body, img.headSpa, img.acupressure],
  },
  {
    id: 'acne',
    categoryId: 'skin-service',
    featured: true,
    price: 680000,
    durationMinutes: 75,
    image: img.acne,
    nameVi: 'Nặn mụn',
    nameEn: 'Acne care',
    keywords: 'mụn acne nặn mụn chăm sóc da facial',
    shortVi: 'Làm sạch · dịu da · chăm sóc đúng cách',
    shortEn: 'Cleanse · calm · care',
    subtitleVi: 'Dịu nhẹ theo tình trạng làn da',
    subtitleEn: 'Gentle care for your skin',
    descriptionVi:
      'Chăm sóc da mụn nhẹ nhàng với quy trình làm sạch và lựa chọn sản phẩm phù hợp, giúp làn da thông thoáng và dễ chịu hơn.',
    descriptionEn:
      'A gentle acne-care routine with a thorough cleanse and products selected for your skin, leaving it calm and comfortable.',
    gallery: [img.facial, img.acne, img.studio],
  },
  {
    id: 'headspa',
    categoryId: 'relax-service',
    featured: true,
    price: 390000,
    durationMinutes: 60,
    image: img.headSpa,
    nameVi: 'Gội đầu thư giãn',
    nameEn: 'Relaxing head spa',
    keywords: 'gội đầu head spa tóc massage thư giãn hair',
    shortVi: 'Làm sạch · cấp ẩm · chăm sóc tóc',
    shortEn: 'Cleanse · nourish · unwind',
    subtitleVi: 'Khoảng lặng thư thái cho bạn',
    subtitleEn: 'A calming pause for you',
    descriptionVi:
      'Gội đầu kết hợp massage da đầu nhẹ nhàng, giúp bạn thả lỏng sau ngày dài và chăm sóc tóc, da đầu một cách chu đáo.',
    descriptionEn:
      'A soothing hair wash with a gentle scalp massage to help you unwind and care for your hair and scalp.',
    gallery: [img.headSpa, img.facial, img.studio],
  },
].map((s, i) => ({ ...s, sortOrder: i + 1 }));

export const staff = [
  {
    fullName: 'Nguyễn Văn Tuấn',
    email: 'tuannguyen@spa.com',
    phone: '0909888777',
    specialtyVi: 'Massage và thư giãn cơ thể',
    specialtyEn: 'Massage and body care',
  },
  {
    fullName: 'Trần Thị Bích',
    email: 'bichtran@spa.com',
    phone: '0936555444',
    specialtyVi: 'Chăm sóc da và gội đầu',
    specialtyEn: 'Skin care and head spa',
  },
];

export const SAMPLE_PASSWORD = 'AnhTho@2026';

export const sampleCustomers = [
  {
    fullName: 'Nguyễn Thị Lan',
    phone: '0987 654 321',
    email: 'lannguyen@gmail.com',
  },
  {
    fullName: 'Trần Thị Mai',
    phone: '0965 432 100',
    email: 'maitrn@gmail.com',
  },
  { fullName: 'Lê Hoàng Mai', phone: '0912 345 678', email: 'maile@gmail.com' },
  { fullName: 'Phạm Thu Hà', phone: '0988 776 655', email: 'hapham@gmail.com' },
  { fullName: 'Vũ Thị Hồng', phone: '0975 321 987', email: 'hongvu@gmail.com' },
  { fullName: 'Đỗ Phương Anh', phone: '0986 654 321', email: 'anhdo@spa.com' },
];

export const sampleLockedStaff = {
  fullName: 'Lê Thị Dung',
  phone: '0977 222 333',
  email: 'dung.le@spa.com',
};
