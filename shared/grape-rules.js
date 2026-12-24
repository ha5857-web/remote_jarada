/* 차트 → 포도송이 영상 고르기. 규칙표 방식이라 결과가 항상 같고, 차트 내용을 밖으로 보내지 않습니다.
   analyze({text, sex:'M'|'F', age, boneAge, heightPct, onGH, onGnRHa, ghType}) → [{n, topic, why}]  (보는 순서대로) */
(function(root){
  // [묶음, 영상 번호(중요한 순)]  — 묶음 순서 = 환자가 보는 순서
  var T = [
    ['short',   '키가 작은 편',          [1105,1109,1006]],
    ['drop',    '자라는 속도가 느려짐',   [1101,1100]],
    ['family',  '부모 키·유전',          [1106,1136]],
    ['baAdv',   '뼈나이가 빠름',         [1128,1016,1071]],
    ['baDel',   '뼈나이가 어림',         [1107,1010]],
    ['breast',  '조기 유방 발육',        [1193,1196,1198,1018]],
    ['ppDxF',   '성조숙증 검사(여아)',    [1014,1084,1187,1082]],
    ['ppDxM',   '성조숙증 검사(남아)',    [1014,1015,1082]],
    ['ppTx',    '성조숙증 치료',         [1207,1208,1087,1020,1022]],
    ['flare',   '치료 첫 달의 변화',      [1088,1214]],
    ['ppStop',  '치료를 마칠 때',        [1095,1212]],
    ['combo',   '두 가지 주사 함께',      [1024,1225,1223,1217]],
    ['ghAsk',   '성장호르몬 치료를 고민',  [1145,1025,1158,1174,1156]],
    ['ghTest',  '성장호르몬 자극검사',    [1116,1110,1111,1119]],
    ['ghRes',   '검사 결과 이해',        [1114,1118,1143]],
    ['ghd',     '성장호르몬 결핍',       [1146,1028,1158]],
    ['iss',     '특발성 저신장',         [1152,1163]],
    ['sga',     '작게 태어난 아이',       [1151]],
    ['turner',  '터너 증후군',           [1147,1162]],
    ['pws',     '프라더-윌리 증후군',     [1078,1149]],
    ['noonan',  '누난 증후군',           [1150]],
    ['ckd',     '신장 질환과 성장',       [1148]],
    ['ghStart', '성장호르몬 주사 시작',    [1002,1003,1081,1027,1096]],
    ['weekly',  '주 1회 주사',           [1432,1026]],
    ['ghOn',    '주사 치료 중 관리',      [1164,1096,1026,1160]],
    ['headache','주사 중 두통',          [1176,1182]],
    ['legpain', '주사 중 다리 통증',      [1177,1178]],
    ['scolio',  '척추·어깨 높이',        [1179]],
    ['fatigue', '피로·갑상선',           [1180,1172]],
    ['swelling','주사 부위 부음',        [1175]],
    ['ghStop',  '주사를 마칠 때',        [1165,1161,1159]],
    ['obesity', '체중 관리',             [1035,1274,1036,1279]],
    ['obElem',  '초등학생 체중 관리',     [1290]],
    ['obTeen',  '청소년 체중 관리',       [1291]],
    ['ir',      '인슐린·목 뒤 착색',      [1302,1305,1308,1317]],
    ['dm',      '당뇨',                 [1365,1369,1372,1373]],
    ['cgm',     '연속혈당측정기',        [1392,1393,1394]],
    ['liver',   '지방간',               [1323,1326,1329,1330]],
    ['bp',      '혈압',                 [1338,1340,1341]],
    ['lipid',   '콜레스테롤·중성지방',     [1342,1344,1346]],
    ['mets',    '대사증후군',            [1351,1354,1356]],
    ['pcos',    '다낭성 난소',           [1360]],
    ['glp1',    '비만 주사 치료',        [1385,1384,1388]],
    ['metf',    '메트포르민',            [1379,1383,1380]],
    ['surgery', '비만 수술',             [1417,1406,1413]],
    ['picky',   '식사·편식',             [1060,1064,1431]],
    ['protein', '단백질 챙기기',         [1243,1245]],
    ['iron',    '철분',                 [1271,1272]],
    ['zinc',    '아연',                 [1269,1270]],
    ['allergy', '알레르기와 성장',        [1062]],
    ['sleep',   '잠',                   [1034,1423]],
    ['exercise','운동',                 [1424,1063]],
    ['measure', '집에서 키 재기',        [1055]]
  ];
  // 겹쳐서 영상이 많을 때 먼저 남기는 순서
  var PRI = ['headache','legpain','scolio','swelling','fatigue','flare','ghStart','ghTest','ghRes','turner','pws','noonan','ckd','sga','combo','ppTx','ghOn','ghAsk','ppDxF','ppDxM','breast','ppStop','ghStop',
    'dm','liver','ir','bp','lipid','mets','pcos','glp1','metf','cgm','surgery','ghd','iss','weekly','obesity','baAdv','baDel','short','drop','family','obElem','obTeen','iron','zinc','allergy','picky','protein','sleep','exercise','measure'];
  var NEG = /(없음|없다|없고|아님|정상|음성|\(-\)|r\/o 후 배제|배제|denied|none|negative)/i;
  // 낱말이 있고, 바로 뒤에 '없음/정상' 같은 말이 붙지 않을 때만 인정
  function has(t, re){
    var g = new RegExp(re.source, 'gi'), m;
    while((m = g.exec(t))){
      var after = t.slice(m.index + m[0].length, m.index + m[0].length + 8).split(/[\n,.;\/]/)[0];
      var before = t.slice(Math.max(0, m.index - 4), m.index);
      if(!NEG.test(after) && !/no\s$|\(-\)\s?$/i.test(before)) return true;
    }
    return false;
  }
  function analyze(d){
    var t = String(d.text || ''), on = {};
    // "Medi: GH/GnRHa/vitD/Saxenda (+/+/ /)" 같은 체크 목록은 + 표시된 약만 남겨요 (표시 없는 약은 처방이 아니에요)
    var medi = {};
    t = t.replace(/Medi\s*[:：]\s*([^\n(]+)\(([^)]*)\)/gi, function(all, names, marks){
      var n = names.split('/'), m = marks.split('/'), act = n.filter(function(x, i){ return String(m[i] || '').indexOf('+') >= 0; }).map(function(x){ return x.trim(); });
      act.forEach(function(x){ medi[x.toLowerCase()] = 1; });
      return act.length ? '처방 ' + act.join(', ') : '';
    });
    function set(k, why){ if(!on[k]) on[k] = why; }
    function kw(k, re, why){ if(has(t, re)) set(k, why); }
    var female = d.sex === 'F', male = d.sex === 'M';
    var onGH = !!d.onGH || !!medi.gh, onSup = !!d.onGnRHa || !!medi.gnrha;

    kw('short', /저신장|단신|short stature|키\s*작|성장\s*지연/, '저신장·작은 키 기록');
    if(typeof d.heightPct === 'number' && d.heightPct <= 3) set('short', '키 ' + Math.round(d.heightPct) + '백분위');
    kw('drop', /성장\s*속도\s*(감소|저하|둔화)|속도\s*저하|growth velocity\s*(low|decreas)/, '성장속도 감소');
    kw('family', /부모\s*키\s*(작|걱정)|가족성|familial short|유전\s*키|FSS\b/, '부모 키·가족성');
    if(typeof d.boneAge === 'number' && typeof d.age === 'number'){
      var diff = d.boneAge - d.age, s = '뼈나이 ' + d.boneAge.toFixed(1) + '세 / 실제 ' + d.age.toFixed(1) + '세';
      if(diff >= 1) set('baAdv', s); else if(diff <= -1) set('baDel', s);
    }
    kw('baAdv', /골연령\s*(선행|증가)|뼈나이\s*(빠름|선행)|advanced bone age/, '뼈나이 선행');
    kw('baDel', /골연령\s*지연|뼈나이\s*(지연|어림)|delayed bone age/, '뼈나이 지연');
    kw('breast', /조기\s*유방\s*발육|thelarche/, '조기 유방 발육');
    var pp = has(t, /GnRH\s*(자극|stim)|성조숙|조발\s*사춘기|precocious|\bCPP\b|조기\s*사춘기|빠른\s*사춘기|early puberty/);
    if(onSup){
      set('ppTx', '사춘기 억제 주사 처방');
      kw('flare', /(억제|GnRH|루프린|디페렐린|로렐린)[^\n]{0,20}(시작|1차|첫)|start GnRH/, '억제 치료 시작');
    } else if(pp){
      set(male ? 'ppDxM' : 'ppDxF', '성조숙증 진단·평가');
    }
    kw('ppStop', /(억제|GnRH|성조숙)[^\n]{0,30}(종료|중단|마지막)|stop GnRH/, '억제 치료 종료 예정');
    if(onGH && onSup) set('combo', '성장호르몬 + 억제 주사');

    if(onGH){
      set('ghOn', '성장호르몬 치료 중');
      kw('ghStart', /(GH|성장\s*호르몬)[^\n]{0,20}(시작|처음|1주|첫)|start(ed)?\s*GH|GH\s*start/, '성장호르몬 시작');
      kw('headache', /두통|headache|구토|vomit/, '두통·구토 호소');
      kw('legpain', /(다리|무릎|고관절|hip|knee)\s*(통증|아프|pain)|절뚝|limp|SCFE/, '다리·관절 통증');
      kw('scolio', /측만|scolio/, '척추측만');
      kw('fatigue', /피로|fatigue|갑상선\s*(저하|이상)|hypothyroid/, '피로·갑상선');
      kw('swelling', /(주사\s*부위)[^\n]{0,10}(부|발적|멍)|injection site/, '주사 부위 반응');
    } else {
      kw('ghAsk', /(GH|성장\s*호르몬)[^\n]{0,20}(상담|고려|원함|희망|권유|wanted|consider|rec\b)|GH\s*wanted/, '성장호르몬 상담·고려');
    }
    kw('ghStop', /(GH|성장\s*호르몬)[^\n]{0,30}(종료|중단|마지막)|stop GH/, '성장호르몬 종료 예정');
    kw('weekly', /장기\s*지속|주\s*1\s*회|sogroya|ngenla|skytrofa|소그로야|엔젤라|somapacitan|somatrogon/, '주 1회 제형');
    if(d.ghType && /sogroya|ngenla|skytrofa|소그로야|엔젤라/i.test(d.ghType)) set('weekly', '주 1회 제형 처방');
    // 'GnRH 자극검사'(성조숙증)와 헷갈리지 않게, 성장호르몬이라고 분명히 적힌 것만 인정해요
    kw('ghTest', /(\bGH|성장\s*호르몬)\s*(분비\s*)?(자극|유발|stim)|\bGHST\b|\bGH\s*test\s*(예정|plan)/, '성장호르몬 자극검사');
    kw('ghRes', /(peak|최고치)\s*GH\b|\bGH\s*peak|(\bGH|성장\s*호르몬)\s*(분비\s*)?(자극|유발)\s*검사\s*결과/, '자극검사 결과');
    kw('ghd', /성장\s*호르몬\s*결핍|\bGHD\b/, '성장호르몬 결핍');
    kw('iss', /특발성\s*저신장|\bISS\b|idiopathic short/, '특발성 저신장');
    kw('sga', /\bSGA\b|부당\s*경량/, '부당경량아');
    kw('turner', /터너|turner/, '터너 증후군');
    kw('pws', /프라더|prader|\bPWS\b/, '프라더-윌리');
    kw('noonan', /누난|noonan/, '누난 증후군');
    kw('ckd', /만성\s*신(부전|장)|\bCKD\b|\bCRF\b/, '만성 신장질환');

    kw('obesity', /비만|과체중|obes|overweight/, '비만·과체중');
    if(on.obesity && typeof d.age === 'number') set(d.age >= 13 ? 'obTeen' : 'obElem', '나이 ' + Math.floor(d.age) + '세');
    kw('ir', /인슐린\s*저항|insulin resist|흑색\s*극세|acanthosis|HOMA|당뇨\s*전단계|prediabet/, '인슐린 저항성');
    kw('dm', /(제?[12]형\s*)?당뇨병|\bT[12]DM\b|당뇨(?!\s*(전단계|가족|위험))/, '당뇨');
    kw('cgm', /리브레|libre|dexcom|덱스콤|연속\s*혈당|\bCGM\b/, '연속혈당측정');
    kw('liver', /지방간|NAFLD|MASLD|fatty liver|(ALT|AST)\s*(상승|↑|high)/, '지방간·간수치');
    kw('bp', /고혈압|hypertension|\bHTN\b|혈압\s*(상승|높)/, '혈압');
    kw('lipid', /이상\s*지질|고지혈|dyslipid|hyperlipid|(LDL|TG|중성지방|콜레스테롤)\s*(상승|↑|높|high)/, '지질 이상');
    kw('mets', /대사\s*증후군|metabolic syndrome/, '대사증후군');
    kw('pcos', /다낭|PCOS/, '다낭성 난소');
    kw('glp1', /saxenda|삭센다|wegovy|위고비|liraglutide|semaglutide|GLP-?1/, '비만 주사 치료');
    kw('metf', /metformin|메트포르민/, '메트포르민');
    kw('surgery', /비만\s*(대사)?\s*수술|bariatric/, '비만 수술');
    kw('picky', /편식|입\s*짧|식욕\s*(부진|저하)|poor appetite|안\s*먹/, '식사 문제');
    kw('protein', /단백질\s*(부족|권|섭취)|저체중|underweight/, '단백질·저체중');
    kw('iron', /철\s*결핍|빈혈|\bIDA\b|ferritin\s*(low|↓|낮)|페리틴\s*(낮|↓)/, '철 결핍');
    kw('zinc', /아연\s*(부족|결핍|↓|낮)|zinc\s*(low|↓|def)/, '아연 부족');
    kw('allergy', /(식품|음식|우유|달걀)\s*알레르기|food allergy/, '식품 알레르기');
    kw('sleep', /수면\s*(부족|장애|문제)|늦게\s*(자|잠)|코골|무호흡/, '수면');
    kw('exercise', /운동\s*(부족|선수)|활동량\s*(부족|저하)/, '운동');
    if(onGH || on.short || on.drop) set('measure', '성장 추적');

    // 드물고 무거운 질환은 '의심·감별(r/o)' 단계면 자동으로 보여주지 않아요 (보호자가 확진으로 오해하지 않게)
    var unsure = { turner:/터너|turner/, pws:/프라더|prader|PWS/, noonan:/누난|noonan/, ckd:/만성\s*신|CKD|CRF/, dm:/당뇨|T[12]DM/, ghd:/성장\s*호르몬\s*결핍|GHD/ };
    Object.keys(unsure).forEach(function(k){
      if(!on[k]) return;
      var lines = t.split(/[\n,;]/).filter(function(l){ return new RegExp(unsure[k].source, 'i').test(l); });
      if(lines.length && lines.every(function(l){ return /r\/o|의심|감별|배제|\?|suspect/i.test(l); })) delete on[k];
    });
    // 우선순위대로 묶음당 2편씩 → 자리가 남으면 1편씩 더 (모두 12편까지)
    var keys = PRI.filter(function(k){ return on[k]; }), pick = {}, cnt = 0, seen = {}, MAX = 12;
    var by = {}; T.forEach(function(x){ by[x[0]] = x; });
    for(var round = 0; round < 5 && cnt < MAX; round++){
      keys.forEach(function(k){
        var take = round === 0 ? 2 : 1, got = 0, list = by[k][2];
        for(var i = 0; i < list.length && got < take && cnt < MAX; i++){
          if(seen[list[i]]) continue;
          seen[list[i]] = 1; (pick[k] = pick[k] || []).push(list[i]); cnt++; got++;
        }
      });
    }
    var out = [];
    T.forEach(function(x){
      var got = pick[x[0]]; if(!got) return;
      x[2].forEach(function(n){ if(got.indexOf(n) >= 0) out.push({ n:n, topic:x[1], why:on[x[0]] }); });
    });
    return out;
  }
  var api = { analyze: analyze };
  if(typeof module !== 'undefined' && module.exports) module.exports = api; else root.GrapeRules = api;
})(this);
