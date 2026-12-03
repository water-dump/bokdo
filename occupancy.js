// occupancy.js — HAIP Squad 1 재실 판별 모델(occupancy_lr.joblib)을 브라우저용으로 옮긴 코드
// 원본: StandardScaler + LogisticRegression(class_weight='balanced'), scikit-learn 1.9.1
// 입력 특성: motion_10, motion_30, dust_jump, ah_change  →  출력: 사람 있을 확률 0~1 (0.5 미만 = 비어 있음)
// 날짜별 분할 균형 정확도 0.66 (HAIP 포스터). 자동 소등이 아니라 "알림" 보조 신호로만 쓴다.

const OCC = {
  feats: ["motion_10", "motion_30", "dust_jump", "ah_change"],
  mean: [2.6880341880341883, 8.378205128205128, 13.254273504273504, 0.04215039980573048],
  scale: [4.917362617292149, 13.66854721992142, 24.889123420545452, 0.691127244243978],
  coef: [0.09923841060719332, 0.6758622393660795, 0.5013115060472776, 0.2705808639831018],
  intercept: -0.3020374144708708,
  // HAIP K-평균 밝기 경계 (로그 밝기, k=3): 어두움 < 8 ≤ 약한 빛 < 210 ≤ 밝음
  bound: { dim: 8, bright: 210 }
};

// 절대습도 g/m³ (온도 ℃, 상대습도 %)
function absHumid(t, rh) {
  return 6.112 * Math.exp(17.67 * t / (t + 243.5)) * rh * 2.1674 / (273.15 + t);
}
function median(a) {
  const s = [...a].sort((x, y) => x - y), n = s.length;
  return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
}

// rows: 5분 간격 마이크로비트 기록, 오래된 것 → 최신 순. 각 행 {motion, dust_mv, temp_C, humid_pct}
// 노트북 4-1과 같은 방식(rolling, min_periods=1)으로 마지막 행의 특성을 만든다. 14행 이상이면 원본과 똑같다.
function occFeatures(rows) {
  const n = rows.length, i = n - 1;
  const sum = (k, key) => rows.slice(Math.max(0, n - k)).reduce((a, r) => a + r[key], 0);
  const jumpAt = j => rows[j].dust_mv - median(rows.slice(Math.max(0, j - 11), j + 1).map(r => r.dust_mv));
  const jumps = [];
  for (let j = Math.max(0, i - 2); j <= i; j++) jumps.push(jumpAt(j));
  const ah = r => absHumid(r.temp_C, r.humid_pct);
  return {
    motion_10: sum(2, "motion"),
    motion_30: sum(6, "motion"),
    dust_jump: Math.max(...jumps),
    ah_change: i >= 6 ? ah(rows[i]) - ah(rows[i - 6]) : 0
  };
}

// 사람 있을 확률 0~1
function personProb(f) {
  let z = OCC.intercept;
  OCC.feats.forEach((k, j) => { z += OCC.coef[j] * (f[k] - OCC.mean[j]) / OCC.scale[j]; });
  return 1 / (1 + Math.exp(-z));
}

// 밝기 단계 (HAIP 경계)
function lightLevel(light) {
  return light < OCC.bound.dim ? "dark" : light < OCC.bound.bright ? "dim" : "bright";
}

// "사람 없는데 켜진 불" 판단 (HAIP 포스터 판단 흐름)
// 조명 켜짐 확실(밝음 + 해 진 뒤 20분) AND 수업 시간 아님 AND 사람 없음(확률 < 0.5)
function lampLeftOn(rows, { afterSunset, inClass }) {
  const last = rows[rows.length - 1];
  const p = personProb(occFeatures(rows));
  return { p, alert: lightLevel(last.light) === "bright" && afterSunset && !inClass && p < 0.5 };
}

if (typeof module !== "undefined") module.exports = { OCC, occFeatures, personProb, lightLevel, lampLeftOn };
