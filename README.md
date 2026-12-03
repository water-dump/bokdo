# 복도등 시간표 (Corridor Light Timetable) v1.1

복도등 담당 학생에게 오늘 30분마다 복도등을 꺼도 되는지(끔·약하게·밝게) 알려 주는 웹 서비스.

- `index.html` — 오늘 시간표 (F-01, 자체 밝기 모델 `model.json` + `model.js`)
- `game.html` — 연습 게임 '복도등이 키우기' (F-06, F-05 HAIP 재실 모델 판단 패널 포함)
- `occupancy.js` — HAIP Squad 1 재실 판별 모델(occupancy_lr.joblib)을 JS로 옮긴 코드 (F-05)
- `app.css` — 두 화면 공통 상단 메뉴

## 배포
정적 파일만 있으므로 Vercel에서 Framework Preset을 **Other**로 두면 그대로 배포된다. 빌드 명령 없음.

## 재학습
- 밝기 모델: `train_v2.py`를 다시 돌려 `model.json`만 교체
- HAIP 모델: `occupancy.js`의 `OCC` 상수(mean·scale·coef·intercept)만 교체
