# Downloads the source data into tools/raw/ (run once: python tools/fetch-data.py)
#  - Wiktionary Arabic entries, extracted by kaikki.org (CC BY-SA 4.0 / GFDL)
#  - Tatoeba Arabic sentences and Arabic-English links (CC BY 2.0 FR); English sentences: eng/eng_sentences.tsv.bz2
#  - FrequencyWords Arabic 50k list from OpenSubtitles (hermitdave, CC BY-SA 4.0)
import bz2, os, shutil, urllib.request

raw = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'raw')
os.makedirs(os.path.join(raw, 'tatoeba'), exist_ok=True)
UA = {'User-Agent': 'language-app-data-builder'}

def get(url, dest, unbz2=False):
    if os.path.exists(dest):
        print('have', dest); return
    print('downloading', url)
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA)) as r, open(dest + '.part', 'wb') as f:
        src = bz2.BZ2File(r) if unbz2 else r
        shutil.copyfileobj(src, f, 1 << 20)
    os.replace(dest + '.part', dest)

T = 'https://downloads.tatoeba.org/exports/per_language/'
get(T + 'ara/ara_sentences.tsv.bz2', os.path.join(raw, 'tatoeba', 'ara_sentences.tsv'), True)
get(T + 'ara/ara-eng_links.tsv.bz2', os.path.join(raw, 'tatoeba', 'ara-eng_links.tsv'), True)
get(T + 'eng/eng_sentences.tsv.bz2', os.path.join(raw, 'tatoeba', 'eng_sentences.tsv'), True)
get('https://raw.githubusercontent.com/hermitdave/FrequencyWords/master/content/2018/ar/ar_50k.txt', os.path.join(raw, 'ar_50k.txt'))
get('https://kaikki.org/dictionary/Arabic/kaikki.org-dictionary-Arabic.jsonl', os.path.join(raw, 'kaikki-arabic.jsonl'))
print('done')
