# CLAUDE.md — S1 재계약 관리 (계약처 재계약 웹앱)

## 사용자
- 이재식 · 에스원 북서울지사 서비스파트장 (전체 관리자). 휴대폰으로만 작업하므로 결과는 짧게, 누를 버튼은 굵게
- 답변은 한국어, 쉬운 말로

## 무엇인가
- 전국 지사 직원이 쓰는 **설치형 웹앱(PWA, PC 기본)** — 계약처 재계약·견적서·이력 관리
- 화면: `index.html` 한 파일. `manifest.json`·`sw.js`(화면은 항상 서버 먼저, 끊겼을 때만 저장본)·`icon-*.png`
- 고치면 `<meta name="renew-ver">`를 올린다 (열 때 자동 새로고침 기준)

## 저장소(DB): Supabase 프로젝트 `s1-renew` (id `gslrwlfskodymoexqids`, 서울)
- 표: `branches`(지사) · `staff`(직원, login_id=사번, role admin/branch_admin/member, init_code=처음 등록 코드) · `contracts`(data jsonb에 계약처 객체 통째) · `contract_events`(이력) · `customers`(계약처 목록) · `branch_data`(key settings/cctv) · `app_settings`(key company: 법인 정보)
- **이력은 DB 트리거(`log_contract`)가 자동 기록** — 누가·언제·무엇을(전→후). 빈 값끼리 바뀐 건 무시. data에 `_src`가 있으면 '기존 자료 이관'으로 기록하고 지움. 견적서 저장은 앱이 `quote` 이벤트로 넣음. 이력은 지우거나 고칠 수 없음(정책 없음)
- **되돌리기**: `undo_events(ids)` RPC가 기록의 전 값으로 되돌림(그 뒤 다른 사람이 또 바꾼 칸은 건드리지 않음), 되돌린 기록은 `undone_at/undone_by` 표시. 일괄 작업은 `put(c, 묶음번호)`로 `_batch`를 넣어 '일괄 N곳'으로 묶이고 한 번에 되돌림. 일괄 작업 버튼은 두 번 눌러야 실행
- **기록 삭제**(`discard_events`): 실수·테스트 기록을 되돌린 뒤 기록까지 지움. 본인 기록은 24시간 안, 지사 관리자는 자기 지사, 전체 관리자는 전부. '기존 자료 이관' 기록은 못 지움
- 같은 계약처를 다시 저장(upsert)할 때 '새로 등록'이 또 찍히지 않게 트리거가 건너뜀
- 권한(RLS): 자기 지사만 보고 고침, 전체 관리자는 모든 지사. 직원 관리는 지사 관리자 이상
- 로그인: 사번 → `login_email()` RPC로 내부 이메일 → 비밀번호 로그인. 처음 등록·비밀번호 초기화는 Edge Function `account`(activate / reset)
- 앱 키는 공개용(publishable) 키만 화면에 넣는다. service_role 키는 절대 넣지 않는다

## 견적서·제안서
- 표지 3종(`cov.style`: basic 기본 / stat4 실적 4칸 / band 실적 띠), 제목 3종(`COVPRE`), 회사 소개 쪽(`docIntro`: 고객 맞춤 요약·숫자로 보는 에스원·제안 서비스·핵심 경쟁력)
- 표지 실적(`awards`)·회사 수치(`facts`)는 app_settings company에 저장, 전체 관리자가 기본값 설정에서 해마다 고침. 계약처별 제안 서비스는 `c.svcs`
- PDF 변환 도구가 SVG를 못 그리므로 그림·아이콘은 `toPng()`로 PNG로 바꿔 `IMG[...]`에서 씀. 앱 화면 CSS와 이름이 겹치지 않게 문서용 클래스는 `.pg ...` 아래로만
- **톡·문자로 바로 보내기**(`quickSend`): PDF를 만든 뒤 보내기 창에서 Web Share(파일 첨부)로 카카오톡·메시지 선택. PDF 만들기가 몇 초 걸려 폰이 '사용자 동작'을 놓치므로 반드시 창의 버튼을 한 번 더 눌러 공유(`doShare`). 못 하면 PDF 저장·문자 메시지·복사로 대체. 보내면 `sent` 기록 + 재계약 예정→견적 발송
- 폰(700px 이하)은 표 대신 카드 목록(`#mrows`: 수정 · 견적서 보기 · 📤 보내기)

## 규칙
- 견적서는 **쪽마다 A4 한 장에 딱 맞게**(`fitPages()`), 넘치거나 잘리면 알아서 맞춘다. 맞춤법·배열도 항상 점검 (사용자 불변 원칙)
- 화면은 PC(1366px)와 폰(390px) 둘 다 찍어서 줄바꿈·넘침을 확인한 뒤 올린다
- 지사명·데이터를 코드에 박지 않는다 (지사는 DB `branches`)
- 회사 고객 자료이므로 페이지는 noindex, 자료 파일(json)을 저장소에 올리지 않는다
