import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const indexPath = path.join(rootDir, 'index.html');

const RESTORE_DATE_KST = '2027-03-01';

const NAV_RESTORE_RULES = [
  {
    temp: '<a href="index.html" class="nav-link">상담신청</a>',
    original: '<a href="counsel.html" class="nav-link">상담신청</a>'
  },
  {
    temp: '<a href="index.html" class="nav-link">보장내용</a>',
    original: '<a href="coverage.html" class="nav-link">보장내용</a>'
  },
  {
    temp: '<a href="index.html" class="nav-link">보험정보</a>',
    original: '<a href="/posts/" class="nav-link">보험정보</a>'
  }
];

/**
 * Returns the current date string (YYYY-MM-DD) in Asia/Seoul (UTC+9).
 */
function getKstDateString(date = new Date()) {
  const kstMs = date.getTime() + 9 * 60 * 60 * 1000;
  return new Date(kstMs).toISOString().slice(0, 10);
}

function main() {
  const args = process.argv.slice(2);
  const force = args.includes('--force');
  const dryRun = args.includes('--dry-run');
  const dateArg = args.find((arg) => arg.startsWith('--date='));
  const currentKstDate = dateArg ? dateArg.slice('--date='.length) : getKstDateString();

  if (!force && currentKstDate < RESTORE_DATE_KST) {
    console.log(`⏳ 복귀 예정일(${RESTORE_DATE_KST} KST) 이전입니다. 현재 KST 날짜: ${currentKstDate} (변경 없음)`);
    return;
  }

  const html = fs.readFileSync(indexPath, 'utf-8');
  let updated = html;

  for (const rule of NAV_RESTORE_RULES) {
    updated = updated.replaceAll(rule.temp, rule.original);
  }

  if (updated === html) {
    console.log('ℹ️ index.html 메뉴 링크가 이미 원래 상태입니다. (변경 없음)');
    return;
  }

  if (dryRun) {
    console.log(`🧪 [dry-run] ${currentKstDate} 기준 index.html 메뉴 링크 복귀 대상 확인됨`);
    return;
  }

  fs.writeFileSync(indexPath, updated, 'utf-8');
  console.log(`✅ index.html 메인 페이지 메뉴 링크를 원래대로 복귀했습니다. (KST 날짜: ${currentKstDate})`);
}

main();
