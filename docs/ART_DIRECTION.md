# 키즈케이드 그래픽 제작

기존 게임의 그림체와 실루엣을 먼저 살린다. 원본을 재사용하고 필요한 경우만 권리가 확인된 그림을 추가한다. 픽셀 변환은 어울리는 게임에만 적용한다. 유료 API, 체험판 가입, 키 등록, 자동 유료 전환은 금지한다. 외부 도구 설치나 Actions 실행은 필요 없다.

## 오프라인 시트 제작

Linux 개발 환경에서 기존 프로젝트의 Node, sharp, Python 3, libseccomp.so.2가 필요하다. 저장소 루트에서 실행한다. 입력은 같은 크기의 단일 프레임 PNG로 준비한다.

```sh
python3 -I scripts/art/offline.py --test
python3 -I scripts/art/offline.py /tmp/walk-v1 "직접 제작 / 원본 경로" 64 - left.png right.png
python3 -I scripts/art/offline.py /tmp/icon-v1 "직접 제작 / 원본 경로" 32 281c36,bd6942,ffdc91 icon.png
```

- 출력은 아직 없는 새 폴더에만 쓴다. 입력 순서대로 1~64장을 가로부터 채운다. 장당 16 MiB, 4096² 픽셀까지 허용한다.
- 32, 64, 128 중 한 변을 지정한다. 비율을 유지해 최근접 보간으로 맞추고 투명 여백을 둔다. 색상은 원본 유지(-) 또는 최대 32개의 RGB 중 가장 가까운 색으로 통일한다. 알파는 유지한다.
- sheet.png와 sheet.json에 그림과 좌표, 출처 메모, 크기, 부분 투명 픽셀 수와 하단 위치를 기록한다. 하단 변화는 점프일 수도 있으므로 직접 확인한다. 출처 메모는 이용 허가를 증명하지 않는다.
- preview.html은 로컬에서 4배 확대, 초당 8장 재생, 정지와 한 장 넘기기를 제공한다. 발 미끄러짐, 잔여 배경, 외곽선, 눈과 손 위치를 살핀 뒤 실제 게임 크기에서 확인한다. 필요한 최종 파일만 게임 경로에 복사한다.
- 실행기는 새 소켓과 연결 등을 seccomp로 차단하고 차단 확인 실패 시 종료한다. Node에 기존 환경변수를 넘기지 않는다. 신뢰하는 로컬 입력과 설치된 의존성만 사용한다. 시스템 전체나 다른 작업의 과금은 통제하지 않는다. 지원되지 않는 환경에서 우회 실행하지 않는다.

## 기존 시트 분리와 재조립

낱장 파일 목록 대신 `--grid 파일 열수 행수 사용칸수 프레임당밀리초 배경색`을 쓴다. 왼쪽 위부터 오른쪽으로 읽는다. 전체 칸은 최대 64개다. 프레임 간격은 16~5000ms 정수다. 배경색은 정확히 일치하는 RGB만 투명하게 만든다. 보존하려면 -를 지정한다. 캐릭터가 같은 색을 쓰는지 먼저 확인한다.

아래 입력은 실제로 검사한 외부 CC0 샘플이다. 개발 폴더에 별도로 준비한 경우에만 실행한다. 다운로드, 모델 실행, 키 설정은 이 도구에 포함되지 않는다.

```sh
python3 -I scripts/art/offline.py /tmp/walk-v1 "NB3 CC0 side_chibi_64 walk R" 128 - --grid nb.png 4 1 4 150 ff00ff
python3 -I scripts/art/offline.py /tmp/flame-v1 "PVFX Foundry CC0 ambient/candle-flame" 32 - --grid fx.png 8 2 16 75 -
```

- [NB3 걷기 가이드](https://github.com/cayden970207/nb3-pixel-craft/blob/main/mannequins/side_chibi_64/side2/cards/ref2_walk_R_1x4.png)에서 150ms는 검수용 선택이다.
- [SpriteCast에 포함된 PVFX Foundry](https://github.com/Sunghwan0112/spritecast/tree/main/skills/spritecast/effects/pvfx/ambient/candle-flame)의 75ms는 manifest 기준이다. 반복 그림도 시간 유지에 필요하다. 도구는 원본 피벗이나 프레임별 가변 시간까지 이식하지 않는다.
- [RobotExpressive](https://github.com/Sunghwan0112/spritecast/tree/main/skills/spritecast/motions/robotexpressive)는 3D 키프레임이다. PNG 입력으로 사용할 수 없다. 기존 아바타에 연결하기 전에 관절 대응과 방향별 투영을 따로 검증한다.
