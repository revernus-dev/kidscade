# 경량 게임 저장 API

기본값은 비활성이다. 이 변경만으로 게임에서 네트워크 요청이 발생하지 않는다. 5차 시범 연결 대상은 아래 두 게임이다. 운영 DB 반영과 배포는 별도 승인 대상으로 남겨 둔다.

## 허용 데이터

| 게임 ID | 스키마 1의 필드 | 복원 시 주의점 |
|---|---|---|
| job_takoyaki_simulator | unlockedHoles 정수 1~12 | 기존 기기의 구멍 수를 확인하고 적용한다. |
| low_nyam_universe | level 정수 0~7, logSize 유한수 -8~12, count 정수 0~10억 | 게임 로더의 단계별 크기 제한을 적용한다. |

요청 본문은 UTF-8 기준 2,048바이트, D1의 본문은 버전당 1,024바이트 이하다. 두 게임의 현재·직전 본문을 합하면 학생당 최대 4KiB다. 행 메타데이터, 인덱스와 기존 프로필은 이 수치에 포함되지 않는다. 허용한 숫자 필드만 전송한다. 사진·악보·지도·월드·브라우저 저장소 전체를 전송하지 않는다.

## 호출 예시

같은 출처에서 `app/platform/cloud-save.js` 모듈을 불러온 뒤 인증된 로비의 계정 객체를 사용한다. 게임 프레임에서 쓸 때는 현재 계정을 반환하는 함수만 전달한다. 계정이 바뀌면 기존 핸들을 버린다.

```js
const slot = window.KidscadeCloudSave.open('job_takoyaki_simulator');
const current = await slot.load();
if (current.ok && current.revision === 0 && confirmedByStudent) {
  const first = await slot.importLocal({unlockedHoles: localProgress.unlockedHoles});
  if (!first.ok) showSaveError(first.error);
}
```

- load()는 서버 저장본을 읽는다. revision 0은 빈 슬롯이다. 화면에 적용하거나 기존 로컬 파일을 지우지 않는다.
- importLocal(data)는 최초 생성만 허용한다. 기기 소유자를 알 수 없는 공용 로컬 자료를 자동으로 이전하지 않는다.
- save(data, baseRevision)는 마지막으로 불러온 버전으로만 시도한다. skipped는 네트워크를 생략했다는 뜻이다. 다른 기기의 최신 기록 확인에는 load()가 필요하다.
- restore(baseRevision)는 직전 본문을 새 버전으로 올린다. 복원 전 본문이 다시 직전 백업이 된다. 복원 전에 사용자의 확인을 받는다.
- save_conflict이면 로컬 변경을 보존하고 최신본을 따로 보여 준다. 버전만 바꿔 자동 재시도하지 않는다. save_unavailable이면 게임 자체의 로컬 저장을 유지한다. 이 모듈에는 별도의 오프라인 전송 대기열이 없다.

## 검증과 설정

node --test tests/cloud-saves.test.mjs는 메모리 SQLite로 0002와 0018 마이그레이션과 Worker를 검사한다. 실제 D1 접속은 없다. 테스트 환경에서 0018 적용 후 Worker 환경 변수 KIDSCADE_LIGHT_SAVES가 문자열 1일 때만 라우트가 동작한다. 이 변수를 저장소의 배포 설정에 추가하지 않았다.

계정은 기존 학생 세션에서 확인한다. x-kidscade-login은 화면의 소유자와 세션 일치 여부를 점검한다. 학생 ID와 학급은 요청 본문에서 받지 않는다. 개인 진행 데이터는 랭크·SP·재화·권한 증명으로 사용할 수 없다.

## 5차 시범 연결

두 게임에 공통 컨트롤을 연결했다. 기능이 켜진 상태에서 학생으로 로그인하고 로비에서 게임을 열면 시작 화면에서 계정 저장본을 가져오거나 복원할 수 있다. 타코야키집 결과창, 냠냠 우주 여행 일시정지 화면에서도 직접 저장할 수 있다. 계정별 전용 키를 사용하며 기존 게스트 저장본은 자동으로 가져오지 않는다. 게스트와 독립 창은 이전 기기 저장 방식을 유지한다.
