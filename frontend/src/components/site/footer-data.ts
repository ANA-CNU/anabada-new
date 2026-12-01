export const footerLinks = {
  club: "https://anacnu.kr",
  group: "https://www.acmicpc.net/group/ranklist/13872",
  repository: "https://github.com/ANA-CNU/anabada-new",
} as const;

export const footerContributors = [
  { name: "황현석", entryYear: 22, github: "https://github.com/hy3ons" },
  { name: "최민우", entryYear: 18, github: "https://github.com/Sunkist18" },
  { name: "안우진", entryYear: 21, github: "https://github.com/awj1052" },
  { name: "이준휘", entryYear: 23, github: "https://github.com/JunhwiLee" },
] as const;

export const copyrightYear = new Intl.DateTimeFormat("en", { year: "numeric", timeZone: "Asia/Seoul" });
