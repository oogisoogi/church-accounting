export const DEPARTMENTS = ["아동부", "중등부", "고등부", "기타"] as const;
export type Department = (typeof DEPARTMENTS)[number];

export const DEPARTMENT_FILTERS = ["전체", ...DEPARTMENTS] as const;

export const CATEGORIES = [
  "식비",
  "교통비",
  "숙박비",
  "재료비",
  "인쇄/복사",
  "기타",
] as const;
export type Category = (typeof CATEGORIES)[number];
