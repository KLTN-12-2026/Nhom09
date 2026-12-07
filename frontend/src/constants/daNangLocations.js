export const DA_NANG_WARDS_BY_DISTRICT = Object.freeze({
  'Quận Hải Châu': Object.freeze([
    'Phường Bình Thuận',
    'Phường Hải Châu',
    'Phường Hòa Cường Bắc',
    'Phường Hòa Cường Nam',
    'Phường Hòa Thuận Tây',
    'Phường Phước Ninh',
    'Phường Thạch Thang',
    'Phường Thanh Bình',
    'Phường Thuận Phước',
  ]),
  'Quận Thanh Khê': Object.freeze([
    'Phường An Khê',
    'Phường Chính Gián',
    'Phường Thạc Gián',
    'Phường Thanh Khê Đông',
    'Phường Thanh Khê Tây',
    'Phường Xuân Hà',
  ]),
  'Quận Sơn Trà': Object.freeze([
    'Phường An Hải Bắc',
    'Phường An Hải Nam',
    'Phường Mân Thái',
    'Phường Nại Hiên Đông',
    'Phường Phước Mỹ',
    'Phường Thọ Quang',
  ]),
  'Quận Ngũ Hành Sơn': Object.freeze([
    'Phường Hòa Hải',
    'Phường Hòa Quý',
    'Phường Khuê Mỹ',
    'Phường Mỹ An',
  ]),
  'Quận Liên Chiểu': Object.freeze([
    'Phường Hòa Hiệp Bắc',
    'Phường Hòa Hiệp Nam',
    'Phường Hòa Khánh Bắc',
    'Phường Hòa Khánh Nam',
    'Phường Hòa Minh',
  ]),
  'Quận Cẩm Lệ': Object.freeze([
    'Phường Hòa An',
    'Phường Hòa Phát',
    'Phường Hòa Thọ Đông',
    'Phường Hòa Thọ Tây',
    'Phường Hòa Xuân',
    'Phường Khuê Trung',
  ]),
});

export const DA_NANG_DISTRICTS = Object.freeze(
  Object.keys(DA_NANG_WARDS_BY_DISTRICT)
);

export const getWardsByDistrict = (district) => {
  if (typeof district !== 'string' || !Object.hasOwn(DA_NANG_WARDS_BY_DISTRICT, district)) {
    return [];
  }
  return DA_NANG_WARDS_BY_DISTRICT[district];
};

export const isValidDistrictWard = (district, ward) => {
  if (typeof ward !== 'string' || !ward) return false;
  return getWardsByDistrict(district).includes(ward);
};
