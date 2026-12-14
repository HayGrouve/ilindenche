/**
 * Whether a specialist's „Длъжност“ marks them as the medical contact shown
 * on „Отсъствия и болест“: „Медицинска сестра“, „Старша медицинска сестра“,
 * „Мед. сестра“ and similar (any case).
 */
export function isMedicalStaffRole(role: string): boolean {
  return /медицинск|мед\.\s*сестр/iu.test(role);
}
