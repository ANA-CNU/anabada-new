import { aojOrigin, type ContestSeries } from "./contest-archive";

const problemOrigins = {
  백준: "https://acmicpc.net/problem/",
  AOJ: `${aojOrigin}/problems/`,
} as const;

function contestImage(file: string, width: number, height: number) {
  return { src: `/images/contests/${file}.webp`, width, height };
}

type Judge = keyof typeof problemOrigins;

export type ProblemPreview = ReturnType<typeof contestImage> & {
  readonly id: number;
  readonly title: string;
  readonly href: string;
  readonly judge: Judge;
};

function problemPreview(
  judge: Judge,
  id: number,
  title: string,
  image: string,
  size: readonly [width: number, height: number] = [1120, 1720],
): ProblemPreview {
  return { ...contestImage(image, ...size), id, title, href: problemOrigins[judge] + id, judge };
}

export const thinkingPreviews = [
  problemPreview("백준", 23055, "공사장 표지판", "thinking", [1440, 1196]),
  problemPreview("백준", 23057, "도전 숫자왕", "thinking-2"),
  problemPreview("백준", 23058, "뒤집기 게임", "thinking-3"),
] as const;

export const swItPreviews = [
  problemPreview("백준", 34529, "Acquiring SW-IT Corn", "sw-it-boj-2025", [1440, 926]),
  problemPreview("백준", 32408, "대전 도시철도 2호선", "sw-it-boj-2024"),
  problemPreview("AOJ", 1530, "바보외판원", "sw-it"),
  problemPreview("AOJ", 1527, "색각 보정", "sw-it-2"),
  problemPreview("AOJ", 1529, "돌탑 쌓기", "sw-it-3"),
] as const;

export const anagetdonPreviews = [
  problemPreview("AOJ", 1309, "하이퍼그리드", "anagetdon"),
  problemPreview("AOJ", 1318, "스택정렬", "anagetdon-2"),
  problemPreview("AOJ", 1320, "렌더링", "anagetdon-3"),
  problemPreview("AOJ", 99, "적대적인 나이트", "anagetdon-4"),
  problemPreview("AOJ", 1324, "튕기는 부메랑", "anagetdon-5"),
] as const;

export const showcasePrints = {
  swItPoster: { ...contestImage("sw-it-poster", 1273, 1800), alt: "2026 SW-IT Contest 포스터" },
  anagetdonPhoto: { ...contestImage("anagetdon-event", 1084, 584), alt: "2026 ANAGETDON 단체 사진" },
  anagetdonPoster: { ...contestImage("anagetdon-poster", 1440, 2037), alt: "2026 ANAGETDON 포스터" },
};

export const swItPhotos = ([
  ["sw-it-event", "2026 SW-IT Contest 단체 사진"],
  ["sw-it-opening", "대회 시작 안내"],
  ["sw-it-venue", "문제를 풀고 있는 참가 팀들"],
  ["sw-it-teams", "팀원들과 함께 문제를 푸는 모습"],
  ["sw-it-awards", "대회 시상식"],
] as const).map(([file, alt]) => ({ ...contestImage(file, 1440, 900), alt }));

export const archiveDescriptions = {
  thinking: [
    "2017년부터 2021년까지 백준 온라인 저지(BOJ)에서 열린 ANA의 초창기 대회입니다. 이후 SW-IT Contest로 이어졌습니다.",
    "당시 ANA 부원들은 문자열 알고리즘을 다룬 문제부터 체스를 소재로 한 문제까지 폭넓게 출제했습니다. 새로운 발상이 필요한 애드혹(ad hoc) 문제도 여럿 있습니다.",
  ],
  "sw-it": [
    "2022년 생각하는 프로그래밍 대회를 이어 팀 대회로 시작했습니다. 출제진이 바뀌면서 자료구조, 트리, 그래프, 동적 계획법(DP) 등 기본기를 다지는 문제가 늘었습니다.",
    "트리와 자료구조에 강한 부원들이 늘면서 세그먼트 트리 같은 심화 기법을 다루는 문제도 출제됐습니다. 다이아몬드 상위권 난이도의 문제도 있습니다.",
  ],
  anagetdon: [
    "2023년부터 열린 신입생 대상 프로그래밍 대회입니다. 대회가 처음인 학생도 부담 없이 도전할 수 있도록 기초 문제를 중심으로 구성했습니다.",
    "직접 쓴 코드로 한 문제씩 해결하며 자신감을 얻고, 대회가 끝난 뒤에도 프로그래밍에 흥미를 이어갈 수 있도록 운영하고 있습니다.",
  ],
} satisfies Record<ContestSeries["id"], readonly string[]>;

export const swIt2026Problems = [
  ["A", "스위트팝콘", "Easy"],
  ["B", "색각 보정", "Easy"],
  ["C", "조각난 사진", "Medium"],
  ["D", "돌탑 쌓기", "Medium"],
  ["E", "바보외판원", "Medium"],
  ["F", "암호화 통신", "Medium"],
  ["G", "스위트콘 찾기", "Medium"],
  ["H", "중심격자점", "Medium"],
  ["I", "제곱수의 합", "Hard"],
  ["J", "소수 클러스터", "Hard"],
  ["K", "해저 탐사", "Hard"],
  ["L", "물류회사", "Hard"],
  ["M", "순환소수", "Challenge"],
  ["N", "마법의 옥수수", "Challenge"],
] as const;
