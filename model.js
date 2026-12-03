// 복도등 시간표 - 밝기 단계 모델 (브라우저에서 실행, API 없음)
// 입력: 날짜·시각(→ 태양 고도·방위각 계산), 날씨  →  출력: 밝기 단계(끔/약하게/밝게)
const LAT = 36.586, LON = 128.187;          // 경북 문경시

function solarPosition(date) {               // NOAA 근사식, 한국 표준시(UTC+9) 기준
  const start = new Date(date.getFullYear(), 0, 1);
  const n = Math.floor((date - start) / 86400000) + 1;
  const h = date.getHours(), mi = date.getMinutes();
  const g = 2 * Math.PI / 365 * (n - 1 + (h - 12) / 24);
  const decl = 0.006918 - 0.399912*Math.cos(g) + 0.070257*Math.sin(g) - 0.006758*Math.cos(2*g)
             + 0.000907*Math.sin(2*g) - 0.002697*Math.cos(3*g) + 0.00148*Math.sin(3*g);
  const eqt = 229.18*(0.000075 + 0.001868*Math.cos(g) - 0.032077*Math.sin(g)
             - 0.014615*Math.cos(2*g) - 0.040849*Math.sin(2*g));
  const tst = h*60 + mi + eqt + 4*LON - 540;
  const ha = (tst/4 - 180) * Math.PI/180, lat = LAT * Math.PI/180;
  const cosz = Math.sin(lat)*Math.sin(decl) + Math.cos(lat)*Math.cos(decl)*Math.cos(ha);
  const alt = 90 - Math.acos(Math.min(1, Math.max(-1, cosz))) * 180/Math.PI;
  let az = Math.atan2(Math.sin(ha), Math.cos(ha)*Math.sin(lat) - Math.tan(decl)*Math.cos(lat)) * 180/Math.PI + 180;
  return { alt, az: (az + 360) % 360 };
}

let MODEL = null;                            // model.json (결정 트리 회귀)
async function loadModel(url = "model.json") { MODEL = await (await fetch(url)).json(); }

// 입력: 날짜·시각(Date), 날씨("맑음"|"흐림"|"비")
// 출력: { lux: 예측 조도값(0~1023), level: 0/1/2, name: "끔"/"약하게"/"밝게", alt: 태양 고도 }
function predict(date, weather = "맑음") {
  const x = solarPosition(date);
  let i = 0;
  while (MODEL.left[i] !== -1) i = x[MODEL.feature[i]] <= MODEL.threshold[i] ? MODEL.left[i] : MODEL.right[i];
  const lux = Math.round(MODEL.value[i] * (MODEL.weather_factor[weather] ?? 1));   // 날씨 보정(규칙)
  const level = lux >= MODEL.bound.off ? 0 : lux >= MODEL.bound.dim ? 1 : 2;
  return { lux, level, name: MODEL.levels[level], alt: Math.round(x.alt) };
}

function makeSchedule(day, weather) {        // F-01: 08:00~17:30, 30분 단위 20칸
  const out = [];
  for (let h = 8; h < 18; h++) for (const m of [0, 30]) {
    const t = new Date(day); t.setHours(h, m, 0, 0);
    out.push({ time: `${String(h).padStart(2,"0")}:${m ? "30" : "00"}`, ...predict(t, weather) });
  }
  return out;
}
