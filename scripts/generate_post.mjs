import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

// 1. 순수 내장 파일 시스템을 활용한 경량 .env 파서
function loadEnv(filePath) {
  if (fs.existsSync(filePath)) {
    const lines = fs.readFileSync(filePath, 'utf-8').split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed && !trimmed.startsWith('#') && trimmed.includes('=')) {
        const eqIdx = trimmed.indexOf('=');
        const k = trimmed.slice(0, eqIdx).trim();
        const v = trimmed.slice(eqIdx + 1).trim().replace(/^['"]|['"]$/g, '');
        if (!process.env[k]) {
          process.env[k] = v;
        }
      }
    }
  }
}

loadEnv(path.join(rootDir, '.env'));
loadEnv(path.join(rootDir, '..', 'saehanccm.com(githup 배포)', '.env'));

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  console.error('❌ 오류: GEMINI_API_KEY 환경변수가 설정되지 않았습니다.');
  console.error('💡 [로컬 실행] .env 파일에 GEMINI_API_KEY=... 키가 올바르게 입력되어 있는지 확인해주세요.');
  console.error('💡 [GitHub Actions] GitHub 저장소의 Settings -> Secrets and variables -> Actions 에 GEMINI_API_KEY 시크릿이 등록되어 있는지 확인해주세요.');
  process.exit(1);
}
console.log(`🔑 GEMINI_API_KEY 확인됨: 길이 ${apiKey.length}자 (${apiKey.slice(0, 6)}...${apiKey.slice(-4)})`);

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// 2. 기존 포스트 목록 및 설정 로드
const postsFilePath = path.join(rootDir, 'data', 'posts.json');
let existingPosts = [];
try {
  if (fs.existsSync(postsFilePath)) {
    existingPosts = JSON.parse(fs.readFileSync(postsFilePath, 'utf-8'));
  }
} catch (e) {
  console.warn('⚠️ posts.json 읽기 실패, 신규 초기화:', e.message);
}

const topicsFilePath = path.join(rootDir, 'data', 'topics_insurance_seo_geo.json');
const topicsData = JSON.parse(fs.readFileSync(topicsFilePath, 'utf-8'));

const siteConfigFilePath = path.join(rootDir, 'data', 'site_config.json');
const siteConfig = JSON.parse(fs.readFileSync(siteConfigFilePath, 'utf-8'));

console.log(`📊 현재 등록된 칼럼 수: ${existingPosts.length}개`);

// 3. 중복되지 않는 새로운 토픽 조합 무작위 선정
const existingTitles = existingPosts.map(p => p.title).join(' | ');
const existingSlugs = new Set(existingPosts.map(p => p.id));

const randomCategory = topicsData.categories[Math.floor(Math.random() * topicsData.categories.length)];
const randomSubtopic = randomCategory.subtopics[Math.floor(Math.random() * randomCategory.subtopics.length)];
const randomVehicle = topicsData.vehicleTypes[Math.floor(Math.random() * topicsData.vehicleTypes.length)];
const randomAgeGroup = topicsData.ageGroups[Math.floor(Math.random() * topicsData.ageGroups.length)];
const randomInsurer = topicsData.insurers[Math.floor(Math.random() * topicsData.insurers.length)];
const randomTemplate = topicsData.curatedTopicTemplates[Math.floor(Math.random() * topicsData.curatedTopicTemplates.length)];

// 오늘 날짜 (KST 기준)
const now = new Date();
const kstOffset = 9 * 60; // UTC+9
const kstTime = new Date(now.getTime() + (now.getTimezoneOffset() + kstOffset) * 60000);
const yyyy = kstTime.getFullYear();
const mm = String(kstTime.getMonth() + 1).padStart(2, '0');
const dd = String(kstTime.getDate()).padStart(2, '0');
const todayIso = `${yyyy}-${mm}-${dd}`;
const todayFormatted = `${yyyy}년 ${Number(mm)}월 ${Number(dd)}일`;

// 4. Gemini 프롬프트 구성 (SEO & GEO & 보험 비교견적 전환 최적화)
const prompt = `
당신은 대한민국 대표 다이렉트 자동차보험 비교견적 전문 사이트 "${siteConfig.siteName}"의 15년 경력 공인 손해보험 수석 전문 애널리스트입니다.
Google 검색, 네이버 서치어드바이저, 그리고 Perplexity, ChatGPT Search, Google AI Overviews 등 최신 생성형 AI 검색(GEO)에 최적화된 심층 자동차보험 정보 칼럼 아티클을 1편 작성해주세요.

[추천 타겟 주제 및 컨텍스트]:
- 주요 카테고리: ${randomCategory.name} (${randomCategory.id})
- 세부 주제: ${randomSubtopic}
- 타겟 차종: ${randomVehicle}
- 타겟 운전자 연령층: ${randomAgeGroup}
- 주요 비교 손보사: ${randomInsurer} (현대해상, DB손보, KB손보, 한화손보 등 6개 손해보험사)
- 참고 템플릿: ${randomTemplate.titleTemplate} (포커스: ${randomTemplate.focus})
- 비교견적 랜딩 URL: ${siteConfig.ctaUrl}

[기존 발행된 글 목록 (동일하거나 유사한 제목 절대 중복 금지)]:
${existingTitles || '없음 (첫 번째 칼럼)'}

[핵심 작성 가이드라인 (SEO & GEO & 신뢰도 극대화)]:
1. **타이틀(title)**: 검색엔진 클릭률(CTR)과 생성형 AI의 사용자 질문에 가장 잘 부합하는 명확하고 권위 있는 제목 (30~55자). 숫자를 활용하세요(예: 3가지 절약법, 10억 추천 이유, 최대 45% 환급 등).
2. **요약문(summary)**: 2~3문장(100~140자)으로 작성. AI 검색 엔진(Perplexity, ChatGPT 등)이 즉각 인용할 수 있는 명쾌한 결론(Direct Answer) 형태로 서술.
3. **slug(id)**: 영문 소문자, 숫자, 하이픈(-)만 사용하여 3~5단어로 구성 (예: direct-car-insurance-10billion-coverage-2026).
4. **본문 HTML(contentHtml)**:
   - 본문 시작 부분에 반드시 <div class="geo-summary-box"><div class="geo-summary-title">💡 3줄 핵심 요약 (AI Direct Answer)</div><p class="geo-summary-desc">...</p></div> 포함
   - 각 소주제는 <h2>, 세부 항목은 <h3> 사용
   - <div class="geo-table-wrapper"><table>...</table></div> 형태로 옵션별 또는 보험사별 비교표(예: 대물 2억 vs 5억 vs 10억 보험료 차이, 마일리지 구간별 환급률, 주행거리별 절약액 등) 필수 1개 이상 포함
   - <div class="notice-box tip"><div class="notice-title">💡 전문가 실전 절약 팁</div><p>...</p></div> 또는 <div class="notice-box warning"><div class="notice-title">⚠️ 가입 전 주의사항</div><p>...</p></div> 강조 블록 1개 이상 포함
   - 본문 중간에 자연스럽게 1분 최저가 비교견적 CTA 배너 배치:
     <div class="intext-cta-banner"><h4>내 차 다이렉트 자동차보험료, 1분 만에 최저가 비교해보세요</h4><p>국내 주요 6대 손해보험사(현대해상, DB, KB, AXA, 한화 등)의 특약 할인율을 한 번에 계산해 드립니다.</p><a href="${siteConfig.ctaUrl}" target="_blank" rel="noopener noreferrer" class="btn-cta-large">⚡ 1분 최저가 비교견적 조회하기</a></div>
   - 정확한 보험 법률/규정(자동차손해배상보장법, 도로교통법, 손해보험협회 표준약관 등) 인용
5. **자주 묻는 질문(faqs)**:
   - 실제 운전자가 네이버나 구글, 챗GPT에 검색하는 구어체 질문 3~4개와 각 2~3문장의 명쾌한 팩트 답변
`;

// 5. 지원 모델 검색 함수
async function getAvailableModel() {
  try {
    const listUrl = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`;
    const listRes = await fetch(listUrl, { signal: AbortSignal.timeout(10000) });
    if (listRes.ok) {
      const data = await listRes.json();
      const models = (data.models || [])
        .filter(m => m.supportedGenerationMethods && m.supportedGenerationMethods.includes('generateContent'))
        .map(m => m.name.replace('models/', ''));
      
      console.log('🤖 지원 모델 목록 확인:', models.slice(0, 8).join(', '));
      const priorityOrder = [
        'gemini-3.5-flash-lite',
        'gemini-flash-lite-latest',
        'gemini-flash-latest',
        'gemini-3.8-flash',
        'gemini-3.5-flash',
        'gemini-3.1-flash-lite',
        'gemini-pro-latest'
      ];
      for (const p of priorityOrder) {
        if (models.includes(p)) return p;
      }
      if (models.length > 0) return models[0];
    } else {
      const errText = await listRes.text();
      console.warn(`⚠️ 모델 목록 조회 응답 코드 (${listRes.status}):`, errText.slice(0, 200));
    }
  } catch (e) {
    console.warn('⚠️ 모델 목록 조회 예외, 기본 모델군 시도:', e.message);
  }
  return 'gemini-3.8-flash';
}

function safeJsonParse(text) {
  let cleaned = text.trim();
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim();
  }
  try {
    return JSON.parse(cleaned);
  } catch (err) {
    console.warn('⚠️ 1차 JSON 파싱 실패, 특수문자 정제 후 재시도...');
    try {
      const sanitized = cleaned.replace(/[\u0000-\u001F\u007F-\u009F]/g, match => {
        if (match === '\n') return '\\n';
        if (match === '\r') return '\\r';
        if (match === '\t') return '\\t';
        return '';
      });
      return JSON.parse(sanitized);
    } catch (err2) {
      console.error('❌ JSON 파싱 최종 실패:', err2.message);
      console.error('📄 수신된 원본 텍스트 미리보기:\n', cleaned.slice(0, 300) + '\n...\n' + cleaned.slice(-300));
      throw err2;
    }
  }
}

// 6. Gemini 호출 및 포스트 생성 (재시도 및 지수 백오프 적용)
async function generateArticle() {
  console.log('🔍 Gemini 최적 모델 탐색 중...');
  const bestModel = await getAvailableModel();
  console.log(`✨ 기본 선택된 AI 모델: ${bestModel}`);

  const candidateModels = [
    bestModel,
    'gemini-3.5-flash-lite',
    'gemini-flash-lite-latest',
    'gemini-flash-latest',
    'gemini-3.8-flash',
    'gemini-3.5-flash',
    'gemini-3.1-flash-lite',
    'gemini-pro-latest'
  ];
  const uniqueModels = [...new Set(candidateModels.filter(Boolean))];

  let rawText = null;
  let lastError = null;

  for (const model of uniqueModels) {
    console.log(`📡 [${model}] 자동차보험 칼럼 생성 프로세스 진입...`);
    const maxRetries = 2; // 모델당 최대 2회 재시도 (총 3회 시도)
    let modelSuccess = false;

    for (let attempt = 1; attempt <= maxRetries + 1; attempt++) {
      try {
        if (attempt > 1) {
          const delay = attempt === 2 ? 3000 : 7000;
          console.log(`⏳ [${model}] ${delay / 1000}초 대기 후 재시도 (${attempt}/${maxRetries + 1})...`);
          await sleep(delay);
        }

        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
        const response = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: AbortSignal.timeout(35000),
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.7,
              maxOutputTokens: 8192,
              responseMimeType: "application/json",
              responseSchema: {
                type: "OBJECT",
                properties: {
                  id: { type: "STRING", description: "영문 소문자와 하이픈으로 구성된 고유 slug" },
                  title: { type: "STRING", description: "SEO 및 클릭률에 최적화된 기사 제목" },
                  summary: { type: "STRING", description: "2~3문장의 핵심 요약 (AI Direct Answer용)" },
                  keywords: { type: "STRING", description: "콤마로 구분된 핵심 키워드 5~7개" },
                  category: { type: "STRING", description: "discount, coverage, age-vehicle, renewal, compare 중 하나" },
                  categoryName: { type: "STRING", description: "카테고리 한글명" },
                  vehicle: { type: "STRING", description: "관련 차종 또는 '전차종'" },
                  ageGroup: { type: "STRING", description: "관련 연령대 또는 '전연령'" },
                  contentHtml: { type: "STRING", description: "h2, h3, 표, 요약박스, 팁/주의박스, 배너가 포함된 본문 HTML" },
                  faqs: {
                    type: "ARRAY",
                    items: {
                      type: "OBJECT",
                      properties: {
                        question: { type: "STRING", description: "자주 묻는 질문" },
                        answer: { type: "STRING", description: "명확한 팩트 답변" }
                      },
                      required: ["question", "answer"]
                    }
                  }
                },
                required: ["id", "title", "summary", "keywords", "category", "categoryName", "vehicle", "ageGroup", "contentHtml", "faqs"]
              }
            }
          })
        });

        if (!response.ok) {
          const errBody = await response.text();
          console.warn(`⚠️ [${model}] 응답 에러 (Status ${response.status}, 시도 ${attempt}/${maxRetries + 1}): ${errBody.slice(0, 200)}...`);
          lastError = new Error(`Status ${response.status}: ${errBody}`);
          if (response.status === 429 || response.status >= 500) {
            continue; // 일시적 쿼터/부하 에러시 재시도
          }
          break; // 404, 400 등 모델 자체 오류시 다음 모델로
        }

        const data = await response.json();
        const candidate = data.candidates?.[0];
        if (candidate?.finishReason && candidate.finishReason !== 'STOP') {
          console.warn(`⚠️ [${model}] finishReason: ${candidate.finishReason}`);
        }

        rawText = candidate?.content?.parts?.[0]?.text;
        if (rawText) {
          console.log(`✅ [${model}] 칼럼 콘텐츠 생성 성공!`);
          modelSuccess = true;
          break;
        } else {
          console.warn(`⚠️ [${model}] 텍스트 파트가 비어있습니다. candidate:`, JSON.stringify(candidate || {}));
        }
      } catch (err) {
        console.warn(`⚠️ [${model}] 네트워크/호출 예외 (시도 ${attempt}/${maxRetries + 1}):`, err.message);
        lastError = err;
      }
    }

    if (modelSuccess && rawText) {
      break;
    }
  }

  if (!rawText) {
    throw lastError || new Error('모든 Gemini 모델 호출에 실패했습니다.');
  }

  const postData = safeJsonParse(rawText);

  // slug 정제 및 중복 방지
  let slug = (postData.id || `car-insurance-guide-${Date.now()}`).toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
  if (existingSlugs.has(slug)) {
    slug = `${slug}-${Date.now().toString().slice(-4)}`;
  }
  postData.id = slug;
  postData.date = todayIso;
  postData.formattedDate = todayFormatted;

  console.log(`🎉 생성 완료: [${postData.categoryName} | ${postData.vehicle}] ${postData.title}`);

  // 7. Schema.org FAQ 및 Article JSON-LD 생성
  const faqSchemaItems = (postData.faqs || []).map(item => ({
    "@type": "Question",
    "name": item.question,
    "acceptedAnswer": {
      "@type": "Answer",
      "text": item.answer
    }
  }));

  const jsonLdData = [
    {
      "@context": "https://schema.org",
      "@type": "Article",
      "headline": postData.title,
      "description": postData.summary,
      "keywords": postData.keywords,
      "datePublished": `${todayIso}T08:30:00+09:00`,
      "dateModified": `${todayIso}T08:30:00+09:00`,
      "author": {
        "@type": "Organization",
        "name": siteConfig.siteName,
        "url": siteConfig.siteUrl
      },
      "publisher": {
        "@type": "Organization",
        "name": siteConfig.siteName,
        "logo": {
          "@type": "ImageObject",
          "url": "https://car-direct.kr/wp-content/uploads/2025/02/다이렉트자동차로고1.png"
        }
      },
      "mainEntityOfPage": {
        "@type": "WebPage",
        "@id": `${siteConfig.siteUrl}/posts/${slug}/`
      }
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      "mainEntity": faqSchemaItems
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "itemListElement": [
        {
          "@type": "ListItem",
          "position": 1,
          "name": "다이렉트 자동차보험 다나와",
          "item": `${siteConfig.siteUrl}/`
        },
        {
          "@type": "ListItem",
          "position": 2,
          "name": "보험정보 칼럼",
          "item": `${siteConfig.siteUrl}/posts/`
        },
        {
          "@type": "ListItem",
          "position": 3,
          "name": postData.categoryName,
          "item": `${siteConfig.siteUrl}/posts/?category=${postData.category}`
        },
        {
          "@type": "ListItem",
          "position": 4,
          "name": postData.title,
          "item": `${siteConfig.siteUrl}/posts/${slug}/`
        }
      ]
    }
  ];

  // FAQ HTML 생성
  const faqHtml = (postData.faqs || []).map(item => `
    <div class="faq-item">
      <div class="faq-question">${item.question}</div>
      <div class="faq-answer">${item.answer}</div>
    </div>
  `).join('');

  // 8. 개별 아티클 정적 HTML 템플릿 생성
  const postDir = path.join(rootDir, 'posts', slug);
  if (!fs.existsSync(postDir)) {
    fs.mkdirSync(postDir, { recursive: true });
  }

  const htmlContent = `<!doctype html>
<html lang="ko">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${postData.title} | ${siteConfig.siteName}</title>
  <meta name="description" content="${postData.summary}" />
  <meta name="keywords" content="${postData.keywords}" />
  <link rel="canonical" href="${siteConfig.siteUrl}/posts/${slug}/" />

  <!-- 오픈그래프 (SNS / 카카오톡 공유) -->
  <meta property="og:type" content="article" />
  <meta property="og:url" content="${siteConfig.siteUrl}/posts/${slug}/" />
  <meta property="og:title" content="${postData.title}" />
  <meta property="og:description" content="${postData.summary}" />
  <meta property="og:image" content="https://car-direct.kr/wp-content/uploads/2025/02/main_1896_758.jpg" />

  <!-- Pretendard 웹폰트 및 스타일시트 -->
  <link rel="stylesheet" as="style" crossorigin href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.css" />
  <link rel="stylesheet" href="/posts/assets/style.css" />

  <!-- Schema.org 구조화 데이터 (Article, FAQPage, BreadcrumbList) -->
  <script type="application/ld+json">
  ${JSON.stringify(jsonLdData, null, 2)}
  </script>
</head>

<body>
  <!-- 상단 헤더 -->
  <header class="site-header">
    <div class="header-container">
      <a href="/" class="brand-logo" title="${siteConfig.siteName} 메인으로 이동">
        <span class="brand-badge">비교견적</span>
        <span class="brand-name">${siteConfig.brandShort}</span>
        <span class="brand-sub">보험정보 칼럼</span>
      </a>
      <div class="header-actions">
        <a href="/" class="btn-home">HOME</a>
        <a href="/counsel.html" class="btn-home">상담신청</a>
        <a href="/coverage.html" class="btn-home">보장내용</a>
        <a href="/posts/" class="btn-home" style="color: var(--primary); font-weight: 800;">보험정보</a>
        <a href="${siteConfig.ctaUrl}" target="_blank" rel="noopener noreferrer" class="btn-cta-header">
          <span>⚡ 1분 최저가 비교견적</span>
        </a>
      </div>
    </div>
  </header>

  <!-- 아티클 본문 영역 -->
  <article class="article-container">
    <!-- 빵부스러기 (Breadcrumb) -->
    <nav class="breadcrumb" aria-label="Breadcrumb">
      <a href="/">홈</a> &gt;
      <a href="/posts/">보험정보 칼럼</a> &gt;
      <a href="/posts/">${postData.categoryName}</a> &gt;
      <span>${postData.vehicle}</span>
    </nav>

    <!-- 글 헤더 -->
    <header class="article-header">
      <div class="article-meta-tags">
        <span class="badge-cat">${postData.categoryName}</span>
        <span class="badge-tag">🚗 ${postData.vehicle}</span>
        <span class="badge-tag">👤 ${postData.ageGroup}</span>
      </div>
      <h1 class="article-title">${postData.title}</h1>
      <div class="article-meta-info">
        <span>✍️ 다이렉트 자동차보험 다나와 리서치팀</span>
        <span>📅 ${postData.formattedDate}</span>
        <span>⏱️ 소요시간 약 4분</span>
      </div>
    </header>

    <!-- 아티클 본문 -->
    <section class="article-body">
      ${postData.contentHtml}

      <!-- GEO FAQ 섹션 -->
      <div class="geo-faq-section">
        <h3 class="geo-faq-title">❓ 자주 묻는 질문 (FAQ)</h3>
        <div class="faq-list">
          ${faqHtml}
        </div>
      </div>

      <!-- 본문 하단 전환 CTA 배너 -->
      <div class="cta-banner-box">
        <h3>내 차 다이렉트 보험료, 1분 만에 최저가를 찾아보세요</h3>
        <p>현대해상, DB손해보험, KB손해보험, AXA손해보험, 한화손해보험 등 주요 6대 손해보험사 특약 할인을 실시간으로 비교해 드립니다.</p>
        <div class="cta-buttons">
          <a href="${siteConfig.ctaUrl}" target="_blank" rel="noopener noreferrer" class="btn-cta-quote">
            <span>⚡ 내 차 다이렉트 최저가 비교견적 확인</span>
          </a>
          <a href="/posts/" class="btn-cta-sub">
            <span>다른 보험 꿀팁 보기</span>
          </a>
        </div>
      </div>

      <!-- 손해보험 광고 가이드라인 준수 고지 -->
      <div class="compliance-box">
        <p>※ 본 광고는 소정의 광고비(원고료 등)를 지급받아 작성하였습니다.</p>
        <p>※ 보험계약 체결 전 반드시 상품설명서 및 약관을 확인하시기 바랍니다.</p>
        <p>※ 금융소비자는 해당 상품 또는 서비스에 대하여 설명을 받을 권리가 있습니다.</p>
        <p>※ 예금자보호법에 따라 예금보험공사가 보호하되, 보호한도는 본 은행에 있는 귀하의 모든 예금보호 대상 금융상품의 원금과 소정의 이자를 합하여 1인당 "최고 5천만원"이며, 5천만원을 초과하는 나머지 금액은 보호하지 않습니다.</p>
        <div class="deposit-protection-wrap">
          <img src="/images/deposit_protection.jpg" alt="예금보험공사 보호금융상품 1인당 최고 1억원" class="deposit-protection-img" width="72" style="width: 72px; max-width: 100%; height: auto; display: block; border-radius: 4px;" loading="lazy">
        </div>
      </div>
    </section>
  </article>

  <!-- 푸터 -->
  <footer class="site-footer">
    <div class="footer-container">
      <div class="footer-top">
        <div class="footer-brand">${siteConfig.siteName}</div>
        <div>제휴사: 현대해상 · DB손해보험 · KB손해보험 · AXA손해보험 · 한화손해보험 · 흥국화재</div>
      </div>
      <p>본 칼럼은 금융소비자의 합리적인 자동차보험 선택과 권익 보호를 위해 객관적인 공시자료 및 약관을 바탕으로 작성되었습니다.</p>
      <p class="footer-legal">© ${siteConfig.siteName}. All rights reserved.</p>
    </div>
  </footer>

  <!-- 모바일 하단 고정 비교견적 바 -->
  <aside class="mobile-sticky-bar">
    <a href="${siteConfig.ctaUrl}" target="_blank" rel="noopener noreferrer" class="mobile-quote-btn">
      <span>⚡ 내 차 다이렉트 보험료 1분 최저가 확인</span>
    </a>
  </aside>

  <script src="/posts/assets/script.js"></script>
</body>
</html>`;

  fs.writeFileSync(path.join(postDir, 'index.html'), htmlContent, 'utf-8');
  console.log(`💾 HTML 파일 저장 완료: posts/${slug}/index.html`);

  // 9. data/posts.json 업데이트
  const updatedPosts = [
    {
      id: postData.id,
      title: postData.title,
      summary: postData.summary,
      category: postData.category,
      categoryName: postData.categoryName,
      vehicle: postData.vehicle,
      ageGroup: postData.ageGroup,
      keywords: postData.keywords,
      date: postData.date,
      formattedDate: postData.formattedDate,
      url: `/posts/${slug}/`
    },
    ...existingPosts.filter(p => p.id !== postData.id)
  ];
  fs.writeFileSync(postsFilePath, JSON.stringify(updatedPosts, null, 2), 'utf-8');
  console.log(`💾 data/posts.json 갱신 완료 (총 ${updatedPosts.length}개)`);

  // 10. posts/index.html 카드 그리드 정적 재렌더링
  updateHubPage(updatedPosts);

  // 11. sitemap.xml 자동 업데이트
  updateSitemap(updatedPosts);

  console.log('🏁 모든 포스팅 파이프라인 작업이 완료되었습니다.');
}

// 허브 페이지(posts/index.html)에 최신 카드 리스트 반영
function updateHubPage(posts) {
  const hubPath = path.join(rootDir, 'posts', 'index.html');
  if (!fs.existsSync(hubPath)) return;

  let hubHtml = fs.readFileSync(hubPath, 'utf-8');

  const cardsHtml = posts.map(p => `
      <article class="post-card" data-category="${p.category}">
        <div class="card-top">
          <span class="badge-cat">${p.categoryName}</span>
          <span class="badge-tag">🚗 ${p.vehicle || '전차종'}</span>
          <span class="card-date">${p.date}</span>
        </div>
        <h3 class="card-title">
          <a href="/posts/${p.id}/">${p.title}</a>
        </h3>
        <p class="card-summary">${p.summary}</p>
        <div class="card-footer">
          <a href="/posts/${p.id}/">자세히 읽기 <span class="arrow">→</span></a>
        </div>
      </article>
  `).join('\n');

  const startMarker = '<!-- POSTS_CONTAINER_START -->';
  const endMarker = '<!-- POSTS_CONTAINER_END -->';

  const startIndex = hubHtml.indexOf(startMarker);
  const endIndex = hubHtml.indexOf(endMarker);

  if (startIndex !== -1 && endIndex !== -1) {
    const newHubHtml = hubHtml.slice(0, startIndex + startMarker.length) +
      '\n' + cardsHtml + '\n      ' +
      hubHtml.slice(endIndex);
    fs.writeFileSync(hubPath, newHubHtml, 'utf-8');
    console.log(`💾 posts/index.html 허브 카드 리스트 갱신 완료 (${posts.length}개 카드)`);
  }
}

// sitemap.xml 자동 갱신
function updateSitemap(posts) {
  const sitemapPath = path.join(rootDir, 'sitemap.xml');
  const baseUrl = siteConfig.siteUrl || 'https://car-direct.kr';

  let xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <!-- 메인 홈페이지 -->
  <url>
    <loc>${baseUrl}/</loc>
    <lastmod>${todayIso}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>
  <!-- 자동차보험 정보마당 허브 -->
  <url>
    <loc>${baseUrl}/posts/</loc>
    <lastmod>${todayIso}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.9</priority>
  </url>
  <!-- 상담신청 & 보장내용 정적 페이지 -->
  <url>
    <loc>${baseUrl}/counsel.html</loc>
    <lastmod>${todayIso}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.85</priority>
  </url>
  <url>
    <loc>${baseUrl}/coverage.html</loc>
    <lastmod>${todayIso}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.85</priority>
  </url>
`;

  posts.forEach(p => {
    xml += `  <url>
    <loc>${baseUrl}/posts/${p.id}/</loc>
    <lastmod>${p.date || todayIso}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>\n`;
  });

  xml += `</urlset>\n`;
  fs.writeFileSync(sitemapPath, xml, 'utf-8');
  console.log(`💾 sitemap.xml 갱신 완료 (총 ${posts.length + 5}개 URL 등록)`);
}

generateArticle().catch(err => {
  console.error('❌ 포스트 생성 중 오류 발생:', err);
  process.exit(1);
});
