export const removeVietnameseTones = (input: string): string => {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
};

export const matchesVietnameseKeyword = (target: string, keyword: string): boolean => {
  if (!keyword.trim()) return true;
  return removeVietnameseTones(target).includes(removeVietnameseTones(keyword));
};

