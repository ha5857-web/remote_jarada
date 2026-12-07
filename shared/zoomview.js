/* 🔍 사진 확대 뷰어 (엑스레이·검사 결과지) — 판독은 하지 않고 보기만 합니다.
   - 마우스 휠 / 두 손가락으로 확대(최대 12배), 끌어서 이동, 두 번 눌러 3배 ↔ 맞춤
   - 90° 돌리기, 밝기·대비, 흑백 반전(엑스레이 뼈 경계 보기)
   - 키보드: + − 0(맞춤) R(돌리기) I(반전) Esc(닫기)
   사용: JZoom.open(src) · JZoom.swap(src) (더 선명한 사진이 오면 같은 자리에서 바꿈) · JZoom.msg(text) · JZoom.close()
*/
(function(){
  if(window.JZoom) return;
  var S = { s:1, x:0, y:0, rot:0, br:100, ct:100, inv:false, pts:{}, pinch:null, drag:null, tap:0 };
  var ov, img, stage, info, natW = 0, natH = 0;
  function css(){
    var st = document.createElement('style');
    st.textContent =
      '#jzOv{position:fixed;inset:0;background:#0b0b0d;z-index:100000;display:none;flex-direction:column;touch-action:none;user-select:none;-webkit-user-select:none}' +
      '#jzOv.open{display:flex}' +
      '#jzStage{flex:1;position:relative;overflow:hidden;cursor:grab}' +
      '#jzStage.dr{cursor:grabbing}' +
      '#jzImg{position:absolute;left:50%;top:50%;max-width:none;max-height:none;transform-origin:0 0;will-change:transform;image-rendering:auto;-webkit-user-drag:none;pointer-events:none}' +
      '#jzBar{display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:center;padding:8px 10px calc(8px + env(safe-area-inset-bottom));background:#18181c;color:#ddd;font:13px/1.2 -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Malgun Gothic",sans-serif}' +
      '#jzBar button{background:#2a2a31;color:#fff;border:1px solid #3a3a44;border-radius:8px;padding:7px 11px;font-size:14px;min-width:38px;cursor:pointer}' +
      '#jzBar button.on{background:#C8932E;border-color:#C8932E}' +
      '#jzBar label{display:flex;align-items:center;gap:4px;font-size:12px;color:#bbb}' +
      '#jzBar input[type=range]{width:86px;accent-color:#C8932E}' +
      '#jzInfo{position:absolute;left:10px;top:10px;color:#ccc;font:12px/1.4 sans-serif;background:rgba(0,0,0,.55);padding:4px 8px;border-radius:6px;pointer-events:none}' +
      '.jzNv{position:absolute;top:50%;transform:translateY(-50%);background:rgba(0,0,0,.55);color:#fff;border:1px solid #555;border-radius:50%;width:52px;height:52px;font-size:26px;cursor:pointer;z-index:2;display:none}' +
      '.jzNv:disabled{opacity:.25;cursor:default}' +
      '#jzPrev{left:10px}#jzNext{right:10px}' +
      '#jzCnt{position:absolute;left:50%;top:10px;transform:translateX(-50%);color:#fff;font:bold 15px sans-serif;background:rgba(0,0,0,.6);padding:5px 12px;border-radius:14px;display:none;pointer-events:none}' +
      '#jzX{position:absolute;right:10px;top:10px;background:rgba(0,0,0,.6);color:#fff;border:1px solid #555;border-radius:50%;width:40px;height:40px;font-size:20px;cursor:pointer;z-index:2}';
    document.head.appendChild(st);
  }
  function build(){
    css();
    ov = document.createElement('div'); ov.id = 'jzOv';
    ov.innerHTML = '<div id="jzStage"><img id="jzImg" alt=""><div id="jzInfo"></div><button id="jzX" title="닫기 (Esc)">✕</button><button class="jzNv" id="jzPrev" title="이전 장 (←)">‹</button><button class="jzNv" id="jzNext" title="다음 장 (→)">›</button><div id="jzCnt"></div></div>' +
      '<div id="jzBar">' +
        '<button data-z="out" title="축소 (−)">−</button><button data-z="fit" title="화면에 맞춤 (0)">맞춤</button><button data-z="in" title="확대 (+)">＋</button>' +
        '<button data-z="1:1" title="원본 픽셀 1:1">1:1</button><button data-z="rot" title="90° 돌리기 (R)">⟳</button><button data-z="inv" title="흑백 반전 (I)">반전</button>' +
        '<label>밝기<input type="range" min="40" max="220" value="100" data-f="br"></label><label>대비<input type="range" min="40" max="300" value="100" data-f="ct"></label>' +
        '<button data-z="reset" title="밝기·대비·반전 처음으로">초기화</button>' +
      '</div>';
    document.body.appendChild(ov);
    stage = ov.querySelector('#jzStage'); img = ov.querySelector('#jzImg'); info = ov.querySelector('#jzInfo');
    ov.querySelector('#jzX').onclick = close;
    ov.querySelector('#jzPrev').onclick = function(){ step(-1); };
    ov.querySelector('#jzNext').onclick = function(){ step(1); };
    ov.querySelector('#jzBar').addEventListener('click', function(e){
      var b = e.target.closest('button'); if(!b) return; var z = b.dataset.z, r = stage.getBoundingClientRect();
      if(z === 'in') zoomAt(r.width/2, r.height/2, 1.6);
      else if(z === 'out') zoomAt(r.width/2, r.height/2, 1/1.6);
      else if(z === 'fit') fit();
      else if(z === '1:1'){ var f = fitScale(); zoomAt(r.width/2, r.height/2, (1/f) / S.s); }
      else if(z === 'rot'){ S.rot = (S.rot + 90) % 360; fit(); }
      else if(z === 'inv'){ S.inv = !S.inv; filt(); }
      else if(z === 'reset'){ S.br = 100; S.ct = 100; S.inv = false; ov.querySelector('[data-f=br]').value = 100; ov.querySelector('[data-f=ct]').value = 100; filt(); }
    });
    ov.querySelectorAll('input[type=range]').forEach(function(inp){ inp.addEventListener('input', function(){ S[inp.dataset.f] = +inp.value; filt(); }); });
    stage.addEventListener('wheel', function(e){
      e.preventDefault(); var r = stage.getBoundingClientRect();
      var d = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY; zoomAt(e.clientX - r.left, e.clientY - r.top, Math.pow(1.0018, -d));
    }, { passive:false });
    stage.addEventListener('pointerdown', down); stage.addEventListener('pointermove', move);
    stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up); stage.addEventListener('pointerleave', function(e){ if(e.pointerType === 'mouse') up(e); });
    stage.addEventListener('dblclick', function(e){ var r = stage.getBoundingClientRect(); toggle(e.clientX - r.left, e.clientY - r.top); });
    document.addEventListener('keydown', function(e){
      if(!ov.classList.contains('open')) return; var r = stage.getBoundingClientRect();
      if(e.key === 'Escape'){ close(); e.preventDefault(); }
      else if(e.key === '+' || e.key === '='){ zoomAt(r.width/2, r.height/2, 1.4); }
      else if(e.key === '-' || e.key === '_'){ zoomAt(r.width/2, r.height/2, 1/1.4); }
      else if(e.key === '0'){ fit(); }
      else if(e.key === 'r' || e.key === 'R'){ S.rot = (S.rot + 90) % 360; fit(); }
      else if(e.key === 'i' || e.key === 'I'){ S.inv = !S.inv; filt(); }
      else if(e.key === 'ArrowRight' || e.key === 'PageDown'){ step(1); e.preventDefault(); }
      else if(e.key === 'ArrowLeft' || e.key === 'PageUp'){ step(-1); e.preventDefault(); }
    });
    window.addEventListener('resize', function(){ if(ov.classList.contains('open')) fit(); });
    img.addEventListener('load', function(){
      var keep = natW && S.s > fitScale() * 1.01 ? { s:S.s, x:S.x, y:S.y, w:natW } : null;
      natW = img.naturalWidth; natH = img.naturalHeight;
      if(keep){ var k = keep.w / natW; S.s = S.s * k; apply(); } else fit();
      label();
    });
  }
  function dims(){ var q = S.rot % 180 !== 0; return { w: q ? natH : natW, h: q ? natW : natH }; }
  function fitScale(){ if(!natW) return 1; var r = stage.getBoundingClientRect(), d = dims(); return Math.min((r.width - 16) / d.w, (r.height - 16) / d.h); }
  function maxScale(){ return Math.max(fitScale() * 12, 4); }
  function fit(){ S.s = fitScale(); var r = stage.getBoundingClientRect(), d = dims(); S.x = (r.width - d.w * S.s) / 2; S.y = (r.height - d.h * S.s) / 2; apply(); }
  function apply(){
    if(!natW) return;
    // 회전한 그림의 왼쪽 위가 (S.x, S.y)에 오도록: 회전 후 bounding box 기준
    var t = 'translate(' + (S.x - stage.clientWidth/2) + 'px,' + (S.y - stage.clientHeight/2) + 'px) scale(' + S.s + ')';
    if(S.rot === 90) t += ' translate(' + natH + 'px,0) rotate(90deg)';
    else if(S.rot === 180) t += ' translate(' + natW + 'px,' + natH + 'px) rotate(180deg)';
    else if(S.rot === 270) t += ' translate(0,' + natW + 'px) rotate(270deg)';
    img.style.transform = t; img.style.width = natW + 'px'; img.style.height = natH + 'px';
    label();
  }
  function label(){ if(!info) return; var f = fitScale(); info.textContent = (natW ? natW + '×' + natH + ' · ' : '') + Math.round(S.s / (f || 1) * 100) + '%' + (S.msg ? ' · ' + S.msg : ''); }
  function filt(){
    img.style.filter = 'brightness(' + S.br + '%) contrast(' + S.ct + '%)' + (S.inv ? ' invert(1)' : '');
    var b = ov.querySelector('[data-z=inv]'); if(b) b.classList.toggle('on', S.inv);
  }
  function clamp(){
    var r = stage.getBoundingClientRect(), d = dims(), w = d.w * S.s, h = d.h * S.s, m = 60;
    if(w <= r.width) S.x = (r.width - w) / 2; else S.x = Math.min(m, Math.max(r.width - w - m, S.x));
    if(h <= r.height) S.y = (r.height - h) / 2; else S.y = Math.min(m, Math.max(r.height - h - m, S.y));
  }
  function zoomAt(px, py, k){
    if(!natW) return; var ns = Math.min(maxScale(), Math.max(fitScale(), S.s * k)); k = ns / S.s;
    S.x = px - (px - S.x) * k; S.y = py - (py - S.y) * k; S.s = ns; clamp(); apply();
  }
  function toggle(px, py){ var f = fitScale(); if(S.s > f * 1.2) fit(); else zoomAt(px, py, (f * 3) / S.s); }
  function down(e){
    stage.setPointerCapture && stage.setPointerCapture(e.pointerId);
    var r = stage.getBoundingClientRect(); S.pts[e.pointerId] = { x: e.clientX - r.left, y: e.clientY - r.top };
    var ids = Object.keys(S.pts);
    if(ids.length === 2){ var a = S.pts[ids[0]], b = S.pts[ids[1]]; S.pinch = { d: Math.hypot(a.x-b.x, a.y-b.y) || 1 }; S.drag = null; }
    else if(ids.length === 1){
      S.drag = { x: e.clientX, y: e.clientY, sx: S.x, sy: S.y, moved: false }; stage.classList.add('dr');
      if(e.pointerType !== 'mouse'){ var now = Date.now(); if(now - S.tap < 300){ toggle(S.pts[e.pointerId].x, S.pts[e.pointerId].y); S.tap = 0; } else S.tap = now; }
    }
  }
  function move(e){
    if(!S.pts[e.pointerId]) return; var r = stage.getBoundingClientRect();
    S.pts[e.pointerId] = { x: e.clientX - r.left, y: e.clientY - r.top };
    var ids = Object.keys(S.pts);
    if(ids.length >= 2 && S.pinch){
      var a = S.pts[ids[0]], b = S.pts[ids[1]], d = Math.hypot(a.x-b.x, a.y-b.y) || 1;
      zoomAt((a.x+b.x)/2, (a.y+b.y)/2, d / S.pinch.d); S.pinch.d = d;
    } else if(S.drag){
      var dx = e.clientX - S.drag.x, dy = e.clientY - S.drag.y; if(Math.abs(dx) + Math.abs(dy) > 4) S.drag.moved = true;
      S.x = S.drag.sx + dx; S.y = S.drag.sy + dy; clamp(); apply();
    }
  }
  function up(e){
    if(S.drag && S.nav && Object.keys(S.pts).length === 1 && S.s <= fitScale() * 1.05){   // 맞춤 크기일 때 옆으로 밀면 다음·이전 장
      var dx = e.clientX - S.drag.x, dy = e.clientY - S.drag.y;
      if(Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5){ delete S.pts[e.pointerId]; S.drag = null; stage.classList.remove('dr'); step(dx < 0 ? 1 : -1); return; }
    }
    delete S.pts[e.pointerId];
    var ids = Object.keys(S.pts);
    if(ids.length < 2) S.pinch = null;
    if(ids.length === 1){ var p = S.pts[ids[0]], r = stage.getBoundingClientRect(); S.drag = { x: p.x + r.left, y: p.y + r.top, sx: S.x, sy: S.y }; }
    if(!ids.length){ S.drag = null; stage.classList.remove('dr'); }
  }
  function navPaint(){
    if(!ov) return; var on = !!(S.nav && S.nav.n > 1);
    var pv = ov.querySelector('#jzPrev'), nx = ov.querySelector('#jzNext'), c = ov.querySelector('#jzCnt');
    pv.style.display = nx.style.display = c.style.display = on ? 'block' : 'none';
    if(on){ pv.disabled = S.nav.i <= 0; nx.disabled = S.nav.i >= S.nav.n - 1; c.textContent = (S.nav.i + 1) + ' / ' + S.nav.n; }
  }
  function step(d){ if(!S.nav) return; var k = S.nav.i + d; if(k < 0 || k >= S.nav.n) return; S.nav.go(k); }
  function nav(n, i, go){ if(!ov) build(); S.nav = n > 1 ? { n:n, i:i, go:go } : null; navPaint(); }
  function open(src){
    if(!ov) build();
    S.nav = null; navPaint();
    S.rot = 0; S.br = 100; S.ct = 100; S.inv = false; S.msg = ''; natW = natH = 0;
    ov.querySelector('[data-f=br]').value = 100; ov.querySelector('[data-f=ct]').value = 100; filt();
    img.removeAttribute('src'); img.style.transform = ''; info.textContent = src ? '' : '사진을 불러오는 중…';
    ov.classList.add('open');
    if(src) img.src = src;
  }
  function swap(src){ if(!ov || !ov.classList.contains('open') || !src || img.src === src) return; img.src = src; }
  function msg(t){ S.msg = t || ''; if(info){ if(natW) label(); else info.textContent = t || ''; } }
  function close(){ if(!ov) return; ov.classList.remove('open'); img.removeAttribute('src'); S.pts = {}; S.drag = S.pinch = null; }
  window.JZoom = { open: open, swap: swap, msg: msg, close: close, nav: nav, navIndex: function(){ return S.nav ? S.nav.i : 0; }, isOpen: function(){ return !!(ov && ov.classList.contains('open')); } };
})();
