/* 삼성자라다 — 차트 글 공용 함수 (index.html · flow.html 이 함께 씁니다)
 * 이 파일을 고치면 두 화면이 같이 바뀝니다. 고친 뒤에는 두 HTML의 ?v= 숫자도 올려 주세요. */
/* 혈액검사 — 「#Lab: ( )」「#Lab: np」처럼 빈 양식 줄은 검사를 안 한 것으로 봅니다 */
function fvLabEmptyLine(l){
  const v = String(l||'').replace(/^\s*[#＃]\s*Lab[^:：\n]*[:：]?/i,'').replace(/\b(np|n\/?a|none|nil|nd|x)\b|없음|안\s*함|미\s*시행|해당\s*없음/gi,'');
  return !v.replace(/[()\[\]\/\s\-–:：.,~]/g,'').trim();
}
/* #Lab 칸에 적힌 「권장·상담 예정」 같은 설명은 검사 결과가 아닙니다.
   설명 말투의 줄은, 검사 이름 바로 뒤에 수치가 있을 때만 결과로 봅니다. */
const FV_LAB_MARK = '(?:IGF\\s*-?\\s*(?:1|I)|IGFBP\\s*-?\\s*3|vit(?:amin)?\\.?\\s*D|비타민\\s*D|Hb(?:A1c)?|ferritin|페리틴|TSH|f(?:ree\\s*)?T4|TC|HDL|LDL|TG|AST|ALT|LH|FSH|E2|DHEA(?:-?S)?|testosterone|estradiol|17-?OHP|cortisol|PRL|ALP|CRP|WBC|PLT|Zn|아연|Ca|혈당|인슐린|당화\\s*혈색소|콜레스테롤|중성\\s*지방)';
const FV_LAB_VALUE = new RegExp('(^|[^A-Za-z])' + FV_LAB_MARK + '(?:\\s*\\/\\s*' + FV_LAB_MARK + ')*(?:\\s*(?:수치)?\\s*[은는이가]?\\s*[:：=]?\\s*)\\d', 'i');
const FV_LAB_ADVICE = /(권장|권하|권고|추천|상담|필요|예정|고려|검토|경우|확인\s*필수|하지\s*않)/;
function fvLabIsResultLine(l){ l = String(l||''); return !FV_LAB_ADVICE.test(l) || FV_LAB_VALUE.test(l); }
function fvLabResultsOnly(t){ return String(t||'').split('\n').filter(fvLabIsResultLine).join('\n'); }
const FV_NO_LAB_NOTE = '[오늘 혈액검사 없음 — 차트에 혈액검사 결과도 오늘 채혈 기록도 없습니다. 오늘 혈액검사를 했다거나, 결과가 나오면 안내하겠다는 말을 어느 칸에도 쓰지 마세요. 혈액검사 칸은 비워 두세요]';
/* 혈액검사를 안 한 날: AI가 「혈액검사를 진행했어요 / 결과 나오면 안내」라고 쓴 문장을 뺍니다 */
const FV_LAB_CLAIM = /(혈액\s*검사|채혈|피\s*검사|IGF|IGFBP|검사\s*결과(가|는|를|에\s*따라)|결과가\s*나오면|결과\s*안내)/i;
function fvStripLabClaims(t){
  const s = String(t||''); if(!FV_LAB_CLAIM.test(s)) return s;
  return s.split(/\n/).map(line => line.split(/(?<=[.!?。])\s+|(?<=(?:요|다)\.?)\s+(?=\S)/).filter(x => !FV_LAB_CLAIM.test(x)).join(' ').trim()).filter(Boolean).join('\n');
}
/* 플랜·메모에 「오늘 채혈」이 적혀 있으면(나중 예정 말고) 검사는 했고 결과 대기 */
function fvLabOrdered(add){
  const B=/(혈액\s*검사|채혈|피\s*검사|\blabs?\b|LHRH|GnRH\s*(stim|자극)|자극\s*검사|IGF|CBC|호르몬\s*검사|갑상선\s*검사|\bTFT\b)/i, L=/(다음|next|f\s*\/\s*u|follow|개월\s*(후|뒤)|주\s*(후|뒤)|년\s*(후|뒤)|후에|뒤에|예정|내원\s*시)/i;
  return String(((add&&add.plan)||'')+'\n'+((add&&add.extra)||'')).split('\n').some(l => B.test(l) && !L.test(l));
}
/* 🩸 혈액검사 상태를 분명히 나눕니다
   today   : 오늘 검사했고 결과가 차트에 있음
   pending : 오늘 채혈했고 결과 대기
   past    : 오늘은 안 함 — 지난 검사 결과(날짜)만 있음
   recent  : 결과는 있는데 검사 날짜를 알 수 없음(오늘이라고 단정하지 않음)
   none    : 오늘 안 함, 지난 결과도 없음
   + plan  : 다음에 할지 검토 중 / 다음 내원 때 예정 (위와 함께 붙음) */
const FV_LAB_ANY = /(혈액\s*검사|채혈|피\s*검사|\blabs?\b|LHRH|GnRH\s*(stim|자극)|자극\s*검사|IGF|CBC|호르몬\s*검사|갑상선|\bTFT\b|HbA1c|당화\s*혈색소|혈당|인슐린|지질|콜레스테롤|페리틴|비타민\s*D)/i;
const FV_LAB_LATER = /(다음|next|f\s*\/\s*u|follow|개월\s*(후|뒤)|주\s*(후|뒤)|년\s*(후|뒤)|후에|뒤에|예정|내원\s*시|추후|나중)/i;
const FV_LAB_CONSIDER = /(고려|검토|필요\s*시|필요하면|상의|\?|r\/o|여부)/i;
function fvLabDates(t){
  const out = []; String(t||'').replace(/(20\d{2})\s*[-./년]\s*(\d{1,2})\s*[-./월]\s*(\d{1,2})/g, (m,y,mo,d)=>{ out.push(y+'-'+String(mo).padStart(2,'0')+'-'+String(d).padStart(2,'0')); return m; })
    .replace(/(?:^|[^\d.])(\d{2})\.(\d{2})\.(\d{2})(?![\d.])/g, (m,y,mo,d)=>{ if(+mo>=1&&+mo<=12&&+d>=1&&+d<=31) out.push('20'+y+'-'+mo+'-'+d); return m; });
  return out.sort();
}
function fvLabStatus(o){
  o = o || {};
  const labs = fvLabResultsOnly(o.labs).trim(), visit = o.visitDate || '', nl = (o.newLines||[]).map(x=>String(x).replace(/\s+/g,' ').trim()).filter(Boolean);
  const planLs = String((o.plan||'')+'\n'+(o.extra||'')).split('\n').map(x=>x.trim()).filter(l=>l && FV_LAB_ANY.test(l));
  const later = planLs.filter(l=>FV_LAB_LATER.test(l) || FV_LAB_CONSIDER.test(l));
  const nowLs = planLs.filter(l=>!FV_LAB_LATER.test(l) && !FV_LAB_CONSIDER.test(l) && (!/(권장|권하|권고|추천|경우|필요|하지\s*않)/.test(l) || /(시행|채혈\s*함|drawn)/i.test(l)));
  const dates = fvLabDates(labs), last = dates.length ? dates[dates.length-1] : '';
  const results = !!labs && /\d/.test(labs.replace(/(20\d{2})\s*[-./년]\s*\d{1,2}\s*[-./월]\s*\d{1,2}|\d{2}\.\d{2}\.\d{2}/g,''));
  const labNew = !!labs && nl.length > 0 && labs.split('\n').some(l=>{ const n = l.replace(/\s+/g,' ').trim(); return n && nl.some(x=>x===n || x.indexOf(n)>=0 || n.indexOf(x)>=0); });
  const saysToday = /(오늘|today|금일|시행|채혈\s*함|drawn)/i.test(labs);
  let k;
  if(labs && results && ((last && visit && last===visit) || (!last && labNew))) k = 'today';
  else if(nowLs.length || (labs && !results && (saysToday || labNew || (last && last===visit)))) k = 'pending';
  else if(labs && results && last) k = 'past';
  else if(labs && results) k = 'recent';
  else k = (o.prev && String(o.prev).trim()) ? 'past' : 'none';
  const plan = later.length ? (later.some(l=>FV_LAB_CONSIDER.test(l)) ? 'consider' : 'later') : '';
  return { k, plan, planLine: later[0]||'', last, prev: String(o.prev||'').trim() };
}
function fvDot(d){ return String(d||'').replace(/-/g,'.'); }
/* AI에게 주는 혈액검사 상태 안내(맨 앞에 붙임) */
function fvLabAiNote(st){
  const P = st.plan ? ` 다음 계획: 「${st.planLine}」 — ${st.plan==='consider'?'혈액검사를 할지 「검토 중」이라고만':'다음에 「할 예정」이라고'} 쓰세요.` : '';
  switch(st.k){
    case 'today':   return '[혈액검사 상태: 오늘 검사, 결과 있음 — 아래 결과를 「오늘 검사 결과」로 설명하세요.]' + P;
    case 'pending': return '[혈액검사 상태: 오늘 채혈, 결과 아직 없음 — 결과 수치를 지어내지 말고 「오늘 검사했고 결과는 나오는 대로 안내」라고만 쓰세요.]' + P;
    case 'past':    return `[혈액검사 상태: 오늘은 혈액검사 안 함 — 아래는 지난 검사${st.last?'('+fvDot(st.last)+')':''} 결과입니다. 「오늘 검사했다」고 쓰지 말고 「지난 검사에서는 …」으로 쓰세요.]` + P;
    case 'recent':  return '[혈액검사 상태: 검사 날짜가 차트에 없음 — 「오늘 검사했다」고 단정하지 말고 「최근 혈액검사에서는 …」으로 쓰세요.]' + P;
    default:        return '[혈액검사 상태: 오늘 혈액검사 안 함, 차트에 결과도 없음 — 혈액검사를 했다거나 결과를 안내하겠다는 말을 어느 칸에도 쓰지 마세요. 혈액검사 칸은 비워 두세요.]' + P;
  }
}
/* 보호자 리포트 「혈액검사 결과 설명」 칸의 첫 줄(상태) */
function fvLabHead(st){
  const L = [];
  if(st.k==='today') L.push('오늘 혈액검사를 했고, 결과가 나왔어요.');
  else if(st.k==='pending') L.push('오늘 혈액검사를 했어요. 결과는 나오는 대로 정리해서 안내해 드릴게요.');
  else if(st.k==='past') L.push('오늘은 혈액검사를 하지 않았어요.' + (st.last ? ` 아래는 지난 검사(${fvDot(st.last)}) 결과예요.` : ' 아래는 지난 검사 결과예요.'));
  else if(st.k==='recent') L.push('아래는 최근 혈액검사 결과예요.');
  else L.push('오늘은 혈액검사를 하지 않았어요.');
  if(st.plan==='consider') L.push('혈액검사는 다음에 할지 검토 중이에요.');
  else if(st.plan==='later') L.push('다음 내원 때 혈액검사를 할 예정이에요.');
  return L.join(' ');
}
/* 상태 줄 + 본문. AI 본문에서 상태와 어긋나는 문장(「오늘 검사했어요」 등)은 뺍니다 */
function fvLabCompose(st, body){
  let b = String(body||'').trim();
  const TODAYCLAIM = /(오늘|이번(\s*내원)?|금일)[^.!?\n]{0,30}(혈액\s*검사|채혈|피\s*검사|검사)[^.!?\n]{0,20}(했|진행|시행|받았|실시)|(오늘|이번|금일)\s*(한|받은|실시한|시행한|진행한|검사한)/;
  const PENDCLAIM = /(결과가\s*나오면|결과는\s*나오는\s*대로|결과\s*안내)/;
  const HEADDUP = /(혈액\s*검사를\s*하지\s*않았|검토\s*중이에요|할\s*예정이에요|결과가\s*나왔어요)/;
  const keep = x => {
    if(HEADDUP.test(x)) return false;
    if(st.k!=='today' && st.k!=='pending' && TODAYCLAIM.test(x)) return false;
    if(st.k!=='pending' && PENDCLAIM.test(x)) return false;
    return true;
  };
  b = b.split('\n').map(line => line.split(/(?<=[.!?。])\s+/).filter(keep).join(' ').trim()).filter(Boolean).join('\n');
  if(st.k==='pending' || st.k==='none') b = '';
  if(st.k==='past' && !b && st.prev) b = st.prev;
  const h = fvLabHead(st), cut = h.search(/ (혈액검사는 다음에 할지 검토 중이에요|다음 내원 때 혈액검사를 할 예정이에요)\./);
  if(cut > 0 && b) return [h.slice(0, cut), b, h.slice(cut + 1)].join('\n');   // 지난 결과 목록 뒤에 다음 계획
  return [h, b].filter(Boolean).join('\n');
}
/* 혈액검사를 오늘 안 했을 때 다른 칸에서 「오늘 검사했다 / 결과 나오면 안내」 문장 빼기 */
function fvStripLabToday(t){
  const R = /((오늘|이번(\s*내원)?|금일)[^.!?\n]{0,30}(혈액\s*검사|채혈|피\s*검사)[^.!?\n]{0,20}(했|진행|시행|받았|실시)|(혈액\s*)?검사\s*결과가\s*나오면|결과\s*안내를)/;
  const s = String(t||''); if(!R.test(s)) return s;
  return s.split('\n').map(line => line.split(/(?<=[.!?。])\s+/).filter(x=>!R.test(x)).join(' ').trim()).filter(Boolean).join('\n');
}
function splitChartForAI(rawText){
  let text = String(rawText||'').replace(/\r/g,'');
  const marker = '— 원본 메모 —';
  const mi = text.indexOf(marker);
  if(mi >= 0) text = text.slice(mi + marker.length);
  const lines = text.split('\n');
  const isTableHeader = l => /^\s*등록일자(\s|$)/.test(l);  // 한글 뒤엔 \b(단어경계)가 안 먹어서 공백/줄끝으로 판단
  const isTableRow = l => /^\s*\d{4}-\d{2}-\d{2}\t/.test(l);
  const FORM = /^\s*[#＃]?\s*[＊*]?\s*(\(\s*\d+\s*(\+\s*\d+\s*)?\)\s*week|출생|과거\s*병력|투여\s*중인\s*약물|부\s*[:：(]|모\s*[:：(]|형제|2촌|최근\s*성장\s*기록|고민|희망\s*키|백분율|체질량지수|식이|운동|수면|미디어|생활\s*습관|걱정거리|사춘기\s*징후)/;
  const STRUCT = /^\s*[#＃]\s*(SMR|CA\s*\/\s*BA|Image|Scoliosis|PAH)/i;
  const planIdx = lines.findIndex(l => /^\s*[#＃]\s*Plan/i.test(l));
  const labIdx = lines.findIndex(l => /^\s*[#＃]\s*Lab/i.test(l));
  let tableStart = lines.findIndex(isTableHeader);
  if(tableStart < 0) tableStart = lines.findIndex(isTableRow);
  const end = tableStart >= 0 ? tableStart : lines.length;
  const plan = [], labs = [], extra = [];
  let labEnd = -1;
  if(labIdx >= 0){
    labEnd = lines.length;
    for(let i = labIdx + 1; i < lines.length; i++){
      if(/^\s*[#＃]\s*(CA\s*\/\s*BA|Image|Scoliosis|PAH|Plan)/i.test(lines[i])){ labEnd = i; break; }
    }
  }
  lines.forEach((l, i) => {
    if(!l.trim() || isTableHeader(l) || isTableRow(l)) return;
    if(labIdx >= 0 && i >= labIdx && i < labEnd){ if(!fvLabEmptyLine(l)) labs.push(l.trim()); return; }   // #Plan 아래에 적은 #Lab도 혈액검사로 — 「#Lab: ( )」 같은 빈 양식 줄은 검사 안 한 것
    if(planIdx >= 0 && i >= planIdx && i < end){ plan.push(l.trim()); return; }
    if(FORM.test(l) || STRUCT.test(l)) return;
    extra.push(l.trim());
  });
  // 표 뒤에 따로 적은 메모(예: "최근에 아파서 집에 있었다")는 plan 범위 밖이므로 extra로 들어갑니다.
  return {
    plan: plan.join('\n').slice(0, 1800),
    labs: labs.join('\n').slice(-2200),     // 날짜순으로 쌓이는 블록이라 최근 것이 뒤쪽 → 뒤에서부터 자름
    extra: extra.join('\n').slice(0, 1200),
    chart: text.slice(0, 5000)
  };
}
function fvLifestyleDraft(kind, p){
  const text = [p.diagnosis||'', (p.firstVisit&&p.firstVisit.post&&p.firstVisit.post.summary)||'', p.notes||''].join(' ');
  const obese = /비만|과체중/.test(text);
  const early = /성조숙|조발|사춘기/.test(text);
  if(kind==='exercise'){
    let s = '하루 30~60분, 주 3~5회 정도 몸을 움직이는 시간을 만들어 주세요. 줄넘기·농구·수영·자전거처럼 뛰고 점프하는 운동이 좋아요. 운동 직후와 잠들기 직전의 과격한 운동은 피하는 편이 좋아요.';
    if(obese) s += ' 체중 관리를 위해 걷기·자전거 같은 유산소 운동을 매일 꾸준히 하고, 화면 보는 시간은 줄여 주세요.';
    return s;
  }
  if(kind==='nutrition'){
    let s = '매 끼니 단백질 반찬(살코기·생선·달걀·두부·콩)을 한 가지씩 꼭 넣어 주세요. 아침 식사를 거르지 않고, 우유·요거트 같은 칼슘 식품을 하루 1~2회 챙겨 주세요. 채소와 과일은 매일, 탄산·단 음료·야식은 줄여 주세요. 성장 보조식품이나 영양제는 먹이기 전에 상의해 주세요.';
    if(obese) s += ' 빨리 먹기, 과식, 야식을 줄이고 간식은 정해진 시간·양으로 먹도록 해주세요. 무리한 식사 제한은 하지 마세요.';
    if(early) s += ' 성호르몬이 들어 있다고 알려진 보양식·건강식품은 피해 주세요.';
    return s;
  }
  // sleep
  return '밤 10시 이전에 잠자리에 들어 하루 9~10시간(초등 기준)을 푹 자도록 해주세요. 자기 1시간 전에는 스마트폰·TV를 끄고, 방은 어둡고 조용하게 해주세요. 성장호르몬은 깊이 잠든 뒤 가장 많이 나오기 때문에, 수면 시간만큼 "깊은 잠"이 중요해요. 주말에도 기상 시간을 크게 바꾸지 않는 것이 좋아요.';
}

/* ---------- IGF-1 백분위 — 골연령 기준 (역연령 아님) ----------
 * 표: 소아 정상 검사치 IGF-1 (ng/mL), 나이(세) 0~17, 백분위 3·10·25·50·75·90·97. 남(M)·여(F).
 * 나이 사이 값은 앞뒤 나이 값을 직선으로 이어 계산합니다(예: 골연령 7세 3개월 = 7.25세 → 7세 값 + (8세 값 − 7세 값) × 0.25).
 * 차트 표기 「BA 7.03」 = 7세 3개월. AI에는 이 계산 줄을 함께 보내, 검사지의 백분위나 실제 나이 기준 해석을 쓰지 않게 합니다. */
const IGF1_P = [3,10,25,50,75,90,97];
const IGF1_REF = {
  M: [[6.6,8.7,15.7,36.7,80.3,134.3,268.8],[12.8,18.1,25.3,56.3,82.2,94.3,127.2],[8.1,26.0,40.6,83.0,124.2,161.4,182.3],[32.2,38.0,63.6,97.2,134.2,204.7,255.4],
      [7.9,54.9,77.6,129.1,152.4,202.4,253.8],[42.0,74.3,114.3,153.1,201.7,227.2,245.1],[26.6,58.7,96.4,142.6,177.5,211.7,515.2],[90.6,120.3,138.8,177.3,192.5,241.3,268.8],
      [50.3,123.6,137.5,184.8,224.5,250.9,265.9],[60.2,109.2,159.7,183.0,232.0,278.6,324.9],[119.4,148.6,177.3,211.9,257.8,306.4,454.7],[96.2,137.1,187.8,250.9,331.9,484.2,599.1],
      [102.1,184.4,207.2,263.4,495.1,660.0,681.0],[145.2,175.1,290.3,399.2,538.7,586.7,647.8],[111.4,152.6,326.5,457.2,558.6,609.9,770.5],[215.7,283.7,359.4,430.3,530.3,566.8,614.6],
      [112.5,181.4,279.6,348.8,497.8,557.4,665.7],[237.3,237.3,312.5,365.8,447.4,475.6,475.6]],
  F: [[5.1,7.1,40.0,52.9,84.7,130.3,186.5],[39.6,43.6,59.3,76.4,117.0,153.7,195.3],[24.1,39.4,63.2,105.0,155.6,170.8,206.0],[26.2,46.9,96.3,141.8,162.5,214.7,294.9],
      [29.9,43.8,102.6,151.4,205.3,239.7,359.4],[70.2,115.9,135.3,169.3,203.5,237.6,300.3],[70.3,97.1,147.7,192.2,231.9,280.5,330.9],[102.3,138.5,163.1,213.5,255.4,321.8,460.1],
      [93.5,150.6,196.7,232.1,287.0,339.3,441.3],[91.0,155.8,199.4,242.9,280.5,356.9,499.8],[50.5,113.8,204.8,275.4,482.2,599.6,807.4],[156.1,181.3,252.1,368.8,521.6,624.9,657.5],
      [196.2,294.8,359.5,446.8,564.5,670.6,812.0],[238.0,332.6,442.4,496.4,538.8,587.7,819.5],[135.1,231.1,340.3,419.2,508.3,589.7,662.4],[138.5,204.1,309.7,427.5,517.8,590.4,607.8],
      [253.9,253.9,350.7,421.5,489.3,536.6,536.6],[370.2,370.2,370.2,395.5,420.9,420.9,420.9]]
};
function igfSex(sex){ return /^(m|남|boy|male)/i.test(String(sex||'')) ? 'M' : 'F'; }
/* 골연령(세, 소수)에서 백분위별 기준값 — 앞뒤 나이를 직선 보간, 보간 뒤 순서가 뒤집히면 바로 앞 값으로 맞춤 */
function igf1Quant(sex, ageY){
  const T = IGF1_REF[igfSex(sex)], a = Math.max(0, Math.min(17, +ageY||0)), i = Math.floor(a), j = Math.min(17, i+1), f = a - i;
  const q = T[i].map((v,k)=> v + (T[j][k]-v)*f);
  for(let k=1;k<q.length;k++) if(q[k] < q[k-1]) q[k] = q[k-1];
  return q;
}
function igf1Pct(sex, ageY, val){
  const q = igf1Quant(sex, ageY), P = IGF1_P, v = +val;
  if(!isFinite(v)) return null;
  if(v < q[0]) return { q, lo:null, hi:3, approx:'<3', near:3 };
  if(v > q[6]) return { q, lo:97, hi:null, approx:'>97', near:97 };
  for(let k=0;k<6;k++){
    if(v >= q[k] && v <= q[k+1]){
      const span = q[k+1]-q[k], t = span > 0 ? (v-q[k])/span : 0;
      return { q, lo:P[k], hi:P[k+1], approx: Math.round(P[k] + (P[k+1]-P[k])*t), near: t < 0.5 ? P[k] : P[k+1], k };
    }
  }
  return null;
}
/* ---------- 골연령은 「가장 최근」 검사값으로 ----------
 * #CA/BA 칸은 처음 적은 골연령이 그대로 남아 있을 때가 많아요(예: 「#CA/BA: (14.10)/(12.09+3)」).
 * 차트 아래 「등록일자 AGE BA …」 표에 더 최근 골연령(예: 2026-11-27 13.03)이 있으면 그 값과 「그때 나이」로 #CA/BA 줄을 바꾸고,
 * 최신 골연령 기준 예측 성인키(그 날 키의 골연령 백분위가 성인까지 유지된다고 보고 계산)를 함께 적어 AI·자동 초안·IGF-1 백분위가 모두 최신 값을 쓰게 합니다.
 * 표기: 14.05 = 14세 5개월. 「12.09+3」 같은 꼬리는 원문 그대로 둡니다. */
function fvBaRows(text){
  const out = [];
  String(text||'').replace(/\r/g,'').split('\n').forEach(l=>{
    const m = l.match(/^\s*(\d{4}-\d{2}-\d{2})\t([^\t]*)\t([^\t]*)\t?(.*)$/); if(!m) return;
    const ageRaw = m[2].trim(), baRaw = m[3].trim(), rest = m[4] || '';
    const bm = baRaw.match(/^(\d{1,2})\.(\d{1,2})/); if(!bm) return;
    const baM = (+bm[1])*12 + (+bm[2]); if(+bm[2] > 11 || baM > 240) return;
    const am = ageRaw.match(/^(\d{1,2})\.(\d{1,2})/), ageM = am && +am[2] <= 11 ? (+am[1])*12 + (+am[2]) : null;
    const pc = [...rest.matchAll(/(\d+(?:\.\d+)?)\s*\(\s*[-\d.]+\s*\)/g)].map(x=>parseFloat(x[1]));
    out.push({ date: m[1], ageRaw, baRaw, baM, ageM, height: pc.length > 1 ? pc[1] : null });
  });
  return out.sort((a,b)=> a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
}
function fvBaYm(m){ return Math.floor(m/12) + '세' + (m%12 ? ' ' + (m%12) + '개월' : ''); }
function fvBaPred(sex, baM, h){
  try{
    const lms = typeof getLMS === 'function' ? getLMS : (window.GR && typeof GR.lms === 'function' ? GR.lms : null);
    if(!(h > 0) || baM == null || (sex !== 'M' && sex !== 'F') || !lms) return null;
    const a = lms('height', sex, baM), ad = lms('height', sex, 227);   // 227개월 = 성인키 기준(의사 앱 ADULT_HEIGHT_AGE_MONTHS와 같음)
    if(!a || !ad) return null;
    const z = Math.abs(a.L) < 1e-8 ? Math.log(h/a.M)/a.S : (Math.pow(h/a.M, a.L) - 1)/(a.L*a.S);   // 골연령 시점 키의 z점수가 성인까지 유지
    const v = Math.abs(ad.L) < 1e-8 ? ad.M*Math.exp(ad.S*z) : ad.M*Math.pow(1 + ad.L*ad.S*z, 1/ad.L);
    const x = Math.abs(z)/Math.SQRT2, t = 1/(1 + 0.3275911*x), e = 1 - (((((1.061405429*t - 1.453152027)*t) + 1.421413741)*t - 0.284496736)*t + 0.254829592)*t*Math.exp(-x*x);
    const pc = 50*(1 + (z < 0 ? -e : e));
    return isFinite(v) ? { cm: Math.round(v*10)/10, pct: Math.round(pc*10)/10 } : null;
  }catch(e){ return null; }
}
function fvBaFix(text, sex){
  const t = String(text||''); const rows = fvBaRows(t); if(!rows.length) return t;
  const last = rows[rows.length-1];
  const prev = rows.slice(0, -1).reverse().find(r=> r.baRaw !== last.baRaw) || null;
  const lines = t.split('\n');
  const ci = lines.findIndex(l=>/^\s*[#＃]\s*CA\s*\/\s*BA/i.test(l));
  const oldBa = ci >= 0 ? ((lines[ci].match(/\/\s*\(?\s*([\d.]+(?:\s*\+\s*\d+)?)/)||[])[1] || '') : '';
  const ca = last.ageRaw || ((ci >= 0 && (lines[ci].match(/CA\s*\/\s*BA[:\s]*\(?\s*([\d.]+)/i)||[])[1]) || '');
  const pred = fvBaPred(sex, last.baM, last.height);
  const d = last.ageM != null ? last.baM - last.ageM : null;
  const rel = d == null ? '' : Math.abs(d) < 1 ? ' → 실제 나이와 거의 같아요' : ` → 실제 나이보다 ${Math.abs(d) >= 12 ? Math.floor(Math.abs(d)/12) + '년' + (Math.abs(d)%12 ? ' ' + Math.abs(d)%12 + '개월' : '') : Math.abs(d) + '개월'} ${d < 0 ? '어려요(느려요)' : '많아요(빨라요)'}`;
  const note = `#최신 골연령(꼭 이 값으로 설명): ${last.date} 검사 골연령 ${last.baRaw}(${fvBaYm(last.baM)}), 그때 실제 나이 ${last.ageRaw || '?'}${last.ageM != null ? '(' + fvBaYm(last.ageM) + ')' : ''}${rel}.`
    + (prev || (oldBa && oldBa.replace(/\s/g,'') !== last.baRaw.replace(/\s/g,'')) ? ` 이전 골연령 ${prev ? prev.baRaw + '(' + prev.date + ' 검사)' : oldBa}은 지난 값이라 지금 뼈나이로 쓰지 마세요.` : '')
    + (pred ? ` 최신 골연령 기준 예측 성인키: 약 ${pred.cm}cm(${last.date} 키 ${last.height}cm, 골연령 기준 백분위 ${pred.pct}).` : '');
  const caLine = `#CA/BA: ( ${ca} ) / ( ${last.baRaw} )`;
  if(ci >= 0){ lines[ci] = caLine; lines.splice(ci + 1, 0, note); }
  else { const ti = lines.findIndex(l=>/^\s*등록일자(\s|$)/.test(l) || /^\s*\d{4}-\d{2}-\d{2}\t/.test(l)); lines.splice(ti >= 0 ? ti : lines.length, 0, caLine, note); }
  if(pred){ const pi = lines.findIndex(l=>/^\s*[#＃]\s*PAH/i.test(l)); if(pi >= 0 && !/최신 골연령/.test(lines[pi])) lines[pi] = lines[pi] + ` [최신 골연령(${last.date}) 기준 계산 약 ${pred.cm}cm]`; }
  return lines.join('\n');
}
/* 차트 글에서 골연령(개월) 찾기 — 「CA 8.07 / BA 7.03」「BA 7.03」「골연령 7세 3개월」 (소수점 아래 = 개월) */
function igfBaMonths(text){
  const t = String(text||''), ym = (y,m)=> (+y) > 20 ? null : (+y)*12 + (m ? +m : 0);
  let m = t.match(/CA\s*\/\s*BA[:\s]*\(?\s*[\d.]+\s*\)?\s*\/\s*\(?\s*(\d{1,2})(?:\.(\d{1,2}))?/i);
  if(m && ym(m[1], m[2]) != null) return ym(m[1], m[2]);
  m = t.match(/\bBA\s*[:=]?\s*\(?\s*(\d{1,2})(?:\.(\d{1,2}))?(?!\d)/);
  if(m) return ym(m[1], m[2]);
  m = t.match(/(?:골연령|뼈\s*나이)\s*[:=]?\s*(?:약\s*)?(\d{1,2})\s*세\s*(?:(\d{1,2})\s*개월)?/);
  if(m) return ym(m[1], m[2]);
  m = t.match(/(?:골연령|뼈\s*나이)\s*[:=]?\s*(?:약\s*)?(\d{1,2})(?:\.(\d{1,2}))?(?!\d)/);
  if(m) return ym(m[1], m[2]);
  return null;
}
/* 차트 글에서 가장 최근 IGF-1 값 — IGFBP-3 제외, 날짜·괄호 안 백분위(25-50th 등)는 빼고 그 줄의 마지막 수 */
function igfValue(text){
  const lines = String(text||'').split('\n').filter(l=>/IGF\s*-?\s*(1|I)\b(?!\s*-?\s*BP)/i.test(l) && !/IGF\s*-?\s*BP/i.test(l));
  if(!lines.length) return null;
  const l = lines[lines.length-1].replace(/\d{4}[-./]\s*\d{1,2}[-./]\s*\d{1,2}/g,' ').replace(/\([^)]*(th|%|백분위)[^)]*\)/gi,' ').replace(/\(\s*ng\s*\/\s*m[lL]\s*\)/g,' ');
  // IGF-1 바로 뒤에 이어 적힌 수치(319 → 302 같은 변화 포함)만 읽습니다. 같은 줄의 다른 숫자(「연 5~6cm」 등)는 쓰지 않아요.
  const m = l.match(/IGF\s*-?\s*(?:1|I)(?!\s*-?\s*BP)\s*(?:수치)?\s*[은는이가]?\s*[:：=]?\s*(\d{1,4}(?:\.\d+)?(?:\s*(?:->|→|⇒|=>|,)\s*\d{1,4}(?:\.\d+)?)*)/i);
  const nums = ((m && m[1].match(/\d{1,4}(?:\.\d+)?/g))||[]).map(Number).filter(n=>n>=3 && n<=1500);
  return nums.length ? nums[nums.length-1] : null;
}
function igfFmtAge(mo){ const y = Math.floor(mo/12), r = Math.round(mo%12); return r ? `${y}세 ${r}개월` : `${y}세`; }
/* AI에 함께 보낼 해석 줄 — text 안의 IGF-1 값과 골연령으로 계산. 골연령이 글에 없으면 baMonths(최근 골연령)를 씀 */
function igfNote(text, sex, baMonths, baSrc){
  const val = igfValue(text); if(val == null) return '';
  let ba = igfBaMonths(text), src = '차트의 골연령';
  if(ba == null && baMonths != null){ ba = baMonths; src = baSrc || '최근 측정한 골연령'; }
  const sx = igfSex(sex), who = sx==='M' ? '남아' : '여아';
  if(ba == null) return `[IGF-1 해석 규칙] IGF-1 ${val} ng/mL — 골연령이 없어 백분위를 계산하지 않았습니다. 실제 나이(역연령)나 검사지 기준 백분위로 해석하지 말고 「골연령을 확인한 뒤 해석」이라고만 쓰세요.`;
  const r = igf1Pct(sx, ba/12, val); if(!r) return '';
  const q = r.q.map(x=>Math.round(x*10)/10);
  const where = r.lo == null ? `3백분위 미만(같은 골연령 3백분위 ${q[0]})`
    : r.hi == null ? `97백분위 초과(같은 골연령 97백분위 ${q[6]})`
    : `${r.lo}~${r.hi}백분위 사이, ${r.near}백분위에 가까움(약 ${r.approx}백분위) — 같은 골연령 기준 ${r.lo}백분위 ${q[r.k]} · ${r.hi}백분위 ${q[r.k+1]}`;
  return `[IGF-1 골연령 기준 백분위 — 자동 계산값입니다. 보호자 설명에는 이 해석만 쓰고, 검사지에 적힌 백분위나 실제 나이(역연령) 기준 해석은 쓰지 마세요]\nIGF-1 ${val} ng/mL · ${src} ${igfFmtAge(ba)}(${who}) 기준 → ${where}`;
}
