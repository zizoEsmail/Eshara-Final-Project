/** Public shape of a user — never includes the password hash. Mirrors the frontend's User type. */
export function toUserDto(u) {
  return {
    id: u.id,
    email: u.email,
    fullName: { en: u.fullNameEn, ar: u.fullNameAr },
    phone: u.phone,
    roles: (u.roles ?? []).map((r) => r.role ?? r),
    preferredLanguage: u.preferredLanguage,
    isActive: u.isActive,
    createdAt: u.createdAt,
    ...(u.verificationStatus ? { verificationStatus: u.verificationStatus } : {}),
  };
}
