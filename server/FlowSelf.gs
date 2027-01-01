/**
 * 환자 셀프 연결 (flowself) — 카드 뒷면 공통 QR → 아이 이름·생년월일 → 카드 번호 자동 배정
 *
 * 설치:
 *  1) Apps Script 에 새 파일 FlowSelf.gs 를 만들고 이 내용을 붙여넣기
 *  2) Security.gs 의 「여기부터는 인증 없는 요청 = 환자」 아래 flowme 줄 바로 위에 한 줄 추가
 *       if (body.action === 'flowself') return flowSelf_(body);
 *  3) 배포 > 배포 관리 > 연필(수정) > 버전 「새 버전」 > 배포  (「새 배포」는 누르지 않기)
 *
 * 오늘 flow 명단에 있는 아이만 찾습니다. 못 찾으면 접수 데스크로 안내합니다.
 */
var FLOWSELF_MAX_FAIL = 40;   // 10분 동안 틀린 입력 허용 횟수 (전체 합계)

function flowSelf_(body) {
  var name = flowNorm_(body.name), d = flowDigits_(body.dob);
  if (!name || d.length !== 8) return flowOut_({ status: 'error', code: 'BAD' });
  var dob = d.slice(0, 4) + d.slice(4, 6) + d.slice(6);
  var cache = CacheService.getScriptCache(), fails = Number(cache.get('flowself_fail') || 0);
  if (fails >= FLOWSELF_MAX_FAIL) return flowOut_({ status: 'error', code: 'BUSY' });

  var lock = LockService.getScriptLock();
  try { lock.waitLock(15000); } catch (e) { return flowOut_({ status: 'error', code: 'BUSY' }); }
  try {
    var sh = flowSheet_(), last = sh.getLastRow(), today = flowToday_(), rows = [], used = {};
    if (last >= 2) sh.getRange(2, 1, last - 1, 4).getValues().forEach(function (r, i) {
      var id = String(r[0]); if (!id || id === 'config:flow') return;
      var day = r[1] instanceof Date ? Utilities.formatDate(r[1], 'Asia/Seoul', 'yyyy-MM-dd') : String(r[1]);
      if (day !== today) return;
      var o; try { o = JSON.parse(String(r[3] || '{}')); } catch (e) { return; }
      var step = Number(o.step);
      if (!o.sv && step >= 2) step++;
      if (o.hide || step >= 9) return;
      var m = String(o.card || '').match(/^[A-Za-z]*0*(\d+)$/); if (m) used[+m[1]] = 1;
      rows.push({ row: i + 2, o: o });
    });

    var same = rows.filter(function (x) { return flowNorm_(x.o.name) === name; });
    var hit = null;
    same.forEach(function (x) {
      var vd = flowDigits_(x.o.dob);
      if (!vd && x.o.chartNo) { var p = flowFindByChart_(x.o.chartNo); vd = p ? flowDigits_(p.dob) : ''; }   // 명단에 생년월일이 없으면 차트에서 확인
      if (vd === dob && (!hit || (x.o.createdAt || 0) > (hit.o.createdAt || 0))) hit = x;
    });
    if (!hit) { cache.put('flowself_fail', String(fails + 1), 600); return flowOut_({ status: 'error', code: 'NOT_FOUND' }); }

    var o = hit.o;
    if (!o.card) {
      var n = 1; while (n < 400 && used[n]) n++;
      o.card = 'C' + ('00' + n).slice(-Math.max(3, String(n).length));
      o.cardAt = Date.now();
      sh.getRange(hit.row, 3, 1, 2).setValues([[Date.now(), JSON.stringify(o)]]);
    }
    return flowOut_({ status: 'ok', card: o.card });
  } finally { lock.releaseLock(); }
}
