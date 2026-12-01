const messages = new Map([
  ["not_member", "아직 수집기가 회원 정보를 확인하지 못했어요. 백준 ANA 그룹에 가입한 뒤 회원 정보가 반영되면 다시 로그인해 주세요."],
  ["boj_required", "solved.ac에서 인증된 백준 계정을 연결해 주세요. 백준 ANA 그룹에 가입한 계정으로 로그인할 수 있습니다."],
  ["cancelled", "로그인을 취소했습니다."],
  ["invalid_state", "로그인 요청이 만료되었거나 확인되지 않았습니다. 다시 시작해 주세요."],
  ["unavailable", "지금은 로그인에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요."],
  ["admin_required", "관리자 권한이 필요한 페이지입니다."],
]);

export function loginErrorMessage(error?: string) {
  return error ? messages.get(error) : undefined;
}
