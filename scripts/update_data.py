# GitHub Actions에서 매일 실행: 날씨(기상청, 실패 시 Open-Meteo) → data/weather.json, 최신 건설현장 사고(Gemini 키가 있으면) → data/latest.json
import json, os, re, datetime, urllib.request, urllib.parse, html as H
KST = datetime.timezone(datetime.timedelta(hours=9))
NOW = datetime.datetime.now(KST)
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, 'data')
os.makedirs(DATA, exist_ok=True)
UA = {'User-Agent': 'Mozilla/5.0'}

def get(url, data=None, headers=None, t=30):
    req = urllib.request.Request(url, data=data, headers={**UA, **(headers or {})})
    return urllib.request.urlopen(req, timeout=t).read().decode('utf-8')

def num(v):
    m = re.search(r'-?\d+(\.\d+)?', str(v if v is not None else ''))
    return float(m.group()) if m else None

def fmt(v):
    return '' if v is None else (str(int(v)) if float(v).is_integer() else str(round(v, 1)))

def sky_of(tx):
    return '비/눈' if ('비' in tx and '눈' in tx) else '눈' if '눈' in tx else '비' if '비' in tx else '안개' if '안개' in tx else '흐림' if '흐림' in tx else '구름많음' if '구름' in tx else '맑음'

def summarize(d0, days, src):
    work = [x for x in d0['items_all'] if 6 <= (num(x.get('time')) or -1) <= 18]
    pops = [num(d0.get('popAm')), num(d0.get('popPm'))] + [num(x.get('pop')) for x in work]
    pops = [p for p in pops if p is not None]
    feel = [num(x.get('chillTemp')) for x in work if num(x.get('chillTemp')) is not None]
    wind = [num(x.get('ws')) for x in work if num(x.get('ws')) is not None]
    tx = ' '.join(filter(None, [d0.get('amText'), d0.get('pmText')] + [x.get('weatherText') for x in work]))
    return {'min': fmt(num(d0.get('tmn'))), 'max': fmt(num(d0.get('tmx'))), 'feel': fmt(min(feel)) if feel else '', 'sky': sky_of(tx),
            'pop': fmt(max(pops)) if pops else '', 'wind': fmt(max(wind)) if wind else '', 'alert': '', 'hourly': days,
            'src': src, 'at': NOW.strftime('%m/%d %H:%M') + ' 기준 예보'}

def kma():
    h = get('https://www.weather.go.kr/w/wnuri-fct2021/main/digital-forecast.do?code=4146135000&unit=m%2Fs&hr1=Y&ext=N')
    s = next(m.group(1) for m in re.finditer(r'<script[^>]*>([\s\S]*?)</script>', h) if 'rawDailyItems' in m.group(1))
    a = json.loads(re.search(r'const rawDailyItems = (\[[\s\S]*?\]);\n', s).group(1))
    conv = []
    for d in a:
        items = [{k: x.get(k) for k in ('time', 'weatherText', 'temp', 'chillTemp', 'pop', 'ws', 'qwsdKor')} for x in (d.get('items') or [])]
        conv.append({'date': d['date'], 'tmn': d.get('tmnText'), 'tmx': d.get('tmxText'), 'amText': d.get('weatherAmKo'), 'pmText': d.get('weatherPmKo'),
                     'popAm': d.get('popAmText'), 'popPm': d.get('popPmText'), 'items_all': items})
    return conv, '기상청 날씨누리 (용인 처인구 원삼면)'

WC = lambda c: '맑음' if c == 0 else '구름 많음' if c in (1, 2) else '흐림' if c == 3 else '안개' if c in (45, 48) else '눈' if c in (71, 73, 75, 77, 85, 86) else '비'
def openmeteo():
    base = 'https://api.open-meteo.com/v1/forecast?latitude=37.17&longitude=127.29&hourly=temperature_2m,apparent_temperature,precipitation_probability,wind_speed_10m,weather_code&daily=temperature_2m_max,temperature_2m_min&timezone=Asia%2FSeoul&forecast_days=4&wind_speed_unit=ms'
    try: j = json.loads(get(base + '&models=kma_seamless'))
    except Exception: j = json.loads(get(base))
    hh = j['hourly']; conv = []
    for i, d in enumerate(j['daily']['time']):
        items = []
        for k, t in enumerate(hh['time']):
            if not t.startswith(d): continue
            hr = int(t[11:13])
            items.append({'time': f'{hr:02d}시', 'weatherText': WC(hh['weather_code'][k] or 0), 'temp': fmt(round(hh['temperature_2m'][k])), 'chillTemp': fmt(round(hh['apparent_temperature'][k])),
                          'pop': fmt(hh['precipitation_probability'][k] or 0), 'ws': fmt(round(hh['wind_speed_10m'][k] or 0)), 'qwsdKor': '약' if (hh['wind_speed_10m'][k] or 0) < 4 else '약간 강' if (hh['wind_speed_10m'][k] or 0) < 9 else '강'})
        am = [x for x in items if 6 <= int(x['time'][:2]) < 12]; pm = [x for x in items if 12 <= int(x['time'][:2]) < 18]
        mx = lambda xs: fmt(max([num(x['pop']) for x in xs] or [0]))
        common = lambda xs: max(set(x['weatherText'] for x in xs), key=[x['weatherText'] for x in xs].count) if xs else None
        conv.append({'date': d, 'tmn': f"{round(j['daily']['temperature_2m_min'][i])}℃", 'tmx': f"{round(j['daily']['temperature_2m_max'][i])}℃",
                     'amText': common(am), 'pmText': common(pm), 'popAm': mx(am), 'popPm': mx(pm), 'items_all': items})
    return conv, 'Open-Meteo 예보(기상청 모델, 용인 원삼면)'

def weather():
    try: conv, src = kma()
    except Exception as e:
        print('KMA 실패:', repr(e)); conv, src = openmeteo()
    out = {}
    lab = ['오늘', '내일', '모레', '글피']
    def pick(d, label):
        if not d: return None
        return {'date': d['date'], 'label': label, 'tmn': d['tmn'], 'tmx': d['tmx'], 'amText': d['amText'], 'pmText': d['pmText'], 'popAm': d['popAm'], 'popPm': d['popPm'],
                'items': [x for x in d['items_all'] if (num(x.get('time')) or 0) % 3 == 0]}
    for i, d in enumerate(conv):
        days = [pick(d, '오늘'), pick(conv[i + 1] if i + 1 < len(conv) else None, '내일')]
        days = [x for x in days if x]
        out[d['date']] = summarize(d, days, src)
    json.dump({'updated': NOW.isoformat(), 'days': out}, open(os.path.join(DATA, 'weather.json'), 'w', encoding='utf-8'), ensure_ascii=False)
    print('weather', list(out))

def gemini(prompt):
    key = os.environ.get('GEMINI_API_KEY')
    for m in [os.environ.get('GEMINI_MODEL') or 'gemini-3.6-flash', 'gemini-3.8-flash', 'gemini-3.5-flash-lite']:
        try:
            r = get(f'https://generativelanguage.googleapis.com/v1beta/models/{m}:generateContent', json.dumps({'contents': [{'parts': [{'text': prompt}]}], 'generationConfig': {'responseMimeType': 'application/json', 'temperature': 0.2}}).encode(),
                    {'Content-Type': 'application/json', 'x-goog-api-key': key}, 90)
            j = json.loads(r); return json.loads(''.join(p.get('text', '') for p in j['candidates'][0]['content']['parts']))
        except Exception as e:
            print('gemini', m, repr(e)[:200])
    return None

def news():
    if not os.environ.get('GEMINI_API_KEY'): print('GEMINI_API_KEY 없음 → 사고사례 건너뜀'); return
    q = urllib.parse.quote('건설현장 (사망 OR 추락 OR 깔림 OR 끼임) when:7d')
    rss = get(f'https://news.google.com/rss/search?q={q}&hl=ko&gl=KR&ceid=KR:ko')
    items = re.findall(r'<item>([\s\S]*?)</item>', rss)[:25]
    arts = []
    for it in items:
        g = lambda t: H.unescape(re.sub(r'<[^>]+>', ' ', (re.search(rf'<{t}>([\s\S]*?)</{t}>', it) or [None, ''])[1])).strip()
        arts.append({'title': g('title'), 'date': g('pubDate'), 'link': g('link'), 'desc': g('description')[:300]})
    prompt = ('아래는 최근 7일 국내 뉴스 제목·요약입니다. 이 중 국내 "건설현장"에서 실제로 일어난 사망·중상 사고 기사만 최대 3건 고르세요(제조업·공장·교통사고·해외 제외, 같은 사고 중복 제외). '
              '기사에 있는 사실만 쓰고 모르는 건 지어내지 마세요. 회사명은 빼세요.\n'
              '각 항목: id는 "n"+사고일YYYYMMDD(+같은 날 여러 건이면 a,b), date "YYYY-MM-DD", tag "동업타사 사고사례", '
              'k: [고소,비계,장비,양중,화기,굴착,전기,개구부,중량물,밀폐,운반] 중 해당 배열, '
              'o: "\'YY.MM.DD 시도 시군 ○○ 현장에서 ~ 중 ~ 사망(부상)" 한두 문장, s: 예방 대책 2개(각 45자 이내, 현장 말투 ~ 철저/~ 必), src: 기사 link.\n'
              'JSON만: {"items":[...]}\n\n' + json.dumps(arts, ensure_ascii=False))
    r = gemini(prompt)
    if not r or not isinstance(r.get('items'), list): print('사고사례 정리 실패'); return
    fp = os.path.join(DATA, 'latest.json')
    try: old = json.load(open(fp, encoding='utf-8')).get('items', [])
    except Exception: old = []
    ids = {x.get('id') for x in old}
    new = [x for x in r['items'] if x.get('o') and x.get('id') not in ids]
    allx = sorted(old + new, key=lambda x: x.get('date', ''), reverse=True)[:15]
    json.dump({'updated': NOW.isoformat(), 'items': allx}, open(fp, 'w', encoding='utf-8'), ensure_ascii=False)
    print('latest +', len(new))

if __name__ == '__main__':
    try: weather()
    except Exception as e: print('날씨 실패:', repr(e))
    try: news()
    except Exception as e: print('사고사례 실패:', repr(e))
