export type LeaderboardCategory = 'boilerplates' | 'ai-tools' | 'dev-infra';

export interface LeaderboardFailingCheck {
  id: string;
  title: string;
  category: string;
  weight: number;
  evidence: string;
  fix: string;
}

export interface LeaderboardEntry {
  name: string;
  url: string;
  final_url: string;
  category: LeaderboardCategory;
  handle: string;
  checked_at: string;
  score: number;
  grade: 'A' | 'B' | 'C' | 'D' | 'F';
  category_scores: {
    security: { earned: number; possible: number };
    seo: { earned: number; possible: number };
    ai_discovery: { earned: number; possible: number };
    social: { earned: number; possible: number };
    compliance: { earned: number; possible: number };
    performance: { earned: number; possible: number };
  };
  passed_count: number;
  total_checks: number;
  has_llms_txt: boolean;
  has_markdown: boolean;
  has_jsonld: boolean;
  allows_ai_bots: boolean;
  has_refund: boolean;
  has_sec_headers: boolean;
  failing_checks: LeaderboardFailingCheck[];
  fix_prompt: string;
}

export const LEADERBOARD_SNAPSHOT_DATE = '2026-12-25';

export const LEADERBOARD_ENTRIES: LeaderboardEntry[] = [
  {
    "name": "okship",
    "url": "https://okship.vyrakit.com",
    "final_url": "https://okship.vyrakit.com/",
    "category": "boilerplates",
    "handle": "",
    "checked_at": "2026-12-25T05:59:14.200Z",
    "score": 100,
    "grade": "A",
    "category_scores": {
      "security": {
        "earned": 20,
        "possible": 20
      },
      "seo": {
        "earned": 20,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 25,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 15,
        "possible": 15
      },
      "performance": {
        "earned": 10,
        "possible": 10
      }
    },
    "passed_count": 23,
    "total_checks": 23,
    "has_llms_txt": true,
    "has_markdown": true,
    "has_jsonld": true,
    "allows_ai_bots": true,
    "has_refund": true,
    "has_sec_headers": true,
    "failing_checks": [],
    "fix_prompt": "https://okship.vyrakit.com/ already scored 100/100 (Grade A) on okship's launch & AI-readiness audit. No fixes required."
  },
  {
    "name": "Clerk",
    "url": "https://clerk.com",
    "final_url": "https://clerk.com/",
    "category": "dev-infra",
    "handle": "@ClerkDev",
    "checked_at": "2026-12-25T05:59:24.369Z",
    "score": 93,
    "grade": "A",
    "category_scores": {
      "security": {
        "earned": 20,
        "possible": 20
      },
      "seo": {
        "earned": 20,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 25,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 11,
        "possible": 15
      },
      "performance": {
        "earned": 7,
        "possible": 10
      }
    },
    "passed_count": 21,
    "total_checks": 23,
    "has_llms_txt": true,
    "has_markdown": true,
    "has_jsonld": true,
    "allows_ai_bots": true,
    "has_refund": false,
    "has_sec_headers": true,
    "failing_checks": [
      {
        "id": "comp.refund",
        "title": "Refund policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /refund or /refund-policy page",
        "fix": "Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers)."
      },
      {
        "id": "perf.html_size",
        "title": "Lean HTML payload",
        "category": "performance",
        "weight": 3,
        "evidence": "HTML size: 1212.4 KB",
        "fix": "Keep initial HTML under 150 KB by deferring large inline payloads."
      }
    ],
    "fix_prompt": "Fix the following 2 failing launch & AI-readiness checks on https://clerk.com/ (current score: 93/100, Grade A):\n\n- [compliance] Refund policy accessible (-4 pts): Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers). (observed: Missing /refund or /refund-policy page)\n- [performance] Lean HTML payload (-3 pts): Keep initial HTML under 150 KB by deferring large inline payloads. (observed: HTML size: 1212.4 KB)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://clerk.com/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "Loops",
    "url": "https://loops.so",
    "final_url": "https://loops.so/",
    "category": "dev-infra",
    "handle": "@loops",
    "checked_at": "2026-12-25T08:18:34.353Z",
    "score": 93,
    "grade": "A",
    "category_scores": {
      "security": {
        "earned": 20,
        "possible": 20
      },
      "seo": {
        "earned": 20,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 25,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 11,
        "possible": 15
      },
      "performance": {
        "earned": 7,
        "possible": 10
      }
    },
    "passed_count": 21,
    "total_checks": 23,
    "has_llms_txt": true,
    "has_markdown": true,
    "has_jsonld": true,
    "allows_ai_bots": true,
    "has_refund": false,
    "has_sec_headers": true,
    "failing_checks": [
      {
        "id": "comp.refund",
        "title": "Refund policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /refund or /refund-policy page",
        "fix": "Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers)."
      },
      {
        "id": "perf.html_size",
        "title": "Lean HTML payload",
        "category": "performance",
        "weight": 3,
        "evidence": "HTML size: 1099.2 KB",
        "fix": "Keep initial HTML under 150 KB by deferring large inline payloads."
      }
    ],
    "fix_prompt": "Fix the following 2 failing launch & AI-readiness checks on https://loops.so/ (current score: 93/100, Grade A):\n\n- [compliance] Refund policy accessible (-4 pts): Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers). (observed: Missing /refund or /refund-policy page)\n- [performance] Lean HTML payload (-3 pts): Keep initial HTML under 150 KB by deferring large inline payloads. (observed: HTML size: 1099.2 KB)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://loops.so/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "OpenRouter",
    "url": "https://openrouter.ai",
    "final_url": "https://openrouter.ai/",
    "category": "ai-tools",
    "handle": "@OpenRouterAI",
    "checked_at": "2026-12-25T05:59:20.696Z",
    "score": 93,
    "grade": "A",
    "category_scores": {
      "security": {
        "earned": 20,
        "possible": 20
      },
      "seo": {
        "earned": 20,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 25,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 11,
        "possible": 15
      },
      "performance": {
        "earned": 7,
        "possible": 10
      }
    },
    "passed_count": 21,
    "total_checks": 23,
    "has_llms_txt": true,
    "has_markdown": true,
    "has_jsonld": true,
    "allows_ai_bots": true,
    "has_refund": false,
    "has_sec_headers": true,
    "failing_checks": [
      {
        "id": "comp.refund",
        "title": "Refund policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /refund or /refund-policy page",
        "fix": "Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers)."
      },
      {
        "id": "perf.html_size",
        "title": "Lean HTML payload",
        "category": "performance",
        "weight": 3,
        "evidence": "HTML size: 437.5 KB",
        "fix": "Keep initial HTML under 150 KB by deferring large inline payloads."
      }
    ],
    "fix_prompt": "Fix the following 2 failing launch & AI-readiness checks on https://openrouter.ai/ (current score: 93/100, Grade A):\n\n- [compliance] Refund policy accessible (-4 pts): Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers). (observed: Missing /refund or /refund-policy page)\n- [performance] Lean HTML payload (-3 pts): Keep initial HTML under 150 KB by deferring large inline payloads. (observed: HTML size: 437.5 KB)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://openrouter.ai/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "Supabase",
    "url": "https://supabase.com",
    "final_url": "https://supabase.com/",
    "category": "dev-infra",
    "handle": "@supabase",
    "checked_at": "2026-12-25T05:59:22.679Z",
    "score": 93,
    "grade": "A",
    "category_scores": {
      "security": {
        "earned": 20,
        "possible": 20
      },
      "seo": {
        "earned": 20,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 25,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 11,
        "possible": 15
      },
      "performance": {
        "earned": 7,
        "possible": 10
      }
    },
    "passed_count": 21,
    "total_checks": 23,
    "has_llms_txt": true,
    "has_markdown": true,
    "has_jsonld": true,
    "allows_ai_bots": true,
    "has_refund": false,
    "has_sec_headers": true,
    "failing_checks": [
      {
        "id": "comp.refund",
        "title": "Refund policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /refund or /refund-policy page",
        "fix": "Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers)."
      },
      {
        "id": "perf.html_size",
        "title": "Lean HTML payload",
        "category": "performance",
        "weight": 3,
        "evidence": "HTML size: 379.0 KB",
        "fix": "Keep initial HTML under 150 KB by deferring large inline payloads."
      }
    ],
    "fix_prompt": "Fix the following 2 failing launch & AI-readiness checks on https://supabase.com/ (current score: 93/100, Grade A):\n\n- [compliance] Refund policy accessible (-4 pts): Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers). (observed: Missing /refund or /refund-policy page)\n- [performance] Lean HTML payload (-3 pts): Keep initial HTML under 150 KB by deferring large inline payloads. (observed: HTML size: 379.0 KB)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://supabase.com/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "Twenty",
    "url": "https://twenty.com",
    "final_url": "https://twenty.com/",
    "category": "dev-infra",
    "handle": "@twentycrm",
    "checked_at": "2026-12-25T08:18:35.382Z",
    "score": 93,
    "grade": "A",
    "category_scores": {
      "security": {
        "earned": 20,
        "possible": 20
      },
      "seo": {
        "earned": 20,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 25,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 11,
        "possible": 15
      },
      "performance": {
        "earned": 7,
        "possible": 10
      }
    },
    "passed_count": 21,
    "total_checks": 23,
    "has_llms_txt": true,
    "has_markdown": true,
    "has_jsonld": true,
    "allows_ai_bots": true,
    "has_refund": false,
    "has_sec_headers": true,
    "failing_checks": [
      {
        "id": "comp.refund",
        "title": "Refund policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /refund or /refund-policy page",
        "fix": "Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers)."
      },
      {
        "id": "perf.html_size",
        "title": "Lean HTML payload",
        "category": "performance",
        "weight": 3,
        "evidence": "HTML size: 555.2 KB",
        "fix": "Keep initial HTML under 150 KB by deferring large inline payloads."
      }
    ],
    "fix_prompt": "Fix the following 2 failing launch & AI-readiness checks on https://twenty.com/ (current score: 93/100, Grade A):\n\n- [compliance] Refund policy accessible (-4 pts): Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers). (observed: Missing /refund or /refund-policy page)\n- [performance] Lean HTML payload (-3 pts): Keep initial HTML under 150 KB by deferring large inline payloads. (observed: HTML size: 555.2 KB)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://twenty.com/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "Vercel",
    "url": "https://vercel.com",
    "final_url": "https://vercel.com/",
    "category": "dev-infra",
    "handle": "@vercel",
    "checked_at": "2026-12-25T05:59:22.343Z",
    "score": 93,
    "grade": "A",
    "category_scores": {
      "security": {
        "earned": 20,
        "possible": 20
      },
      "seo": {
        "earned": 20,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 25,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 11,
        "possible": 15
      },
      "performance": {
        "earned": 7,
        "possible": 10
      }
    },
    "passed_count": 21,
    "total_checks": 23,
    "has_llms_txt": true,
    "has_markdown": true,
    "has_jsonld": true,
    "allows_ai_bots": true,
    "has_refund": false,
    "has_sec_headers": true,
    "failing_checks": [
      {
        "id": "comp.refund",
        "title": "Refund policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /refund or /refund-policy page",
        "fix": "Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers)."
      },
      {
        "id": "perf.html_size",
        "title": "Lean HTML payload",
        "category": "performance",
        "weight": 3,
        "evidence": "HTML size: 607.6 KB",
        "fix": "Keep initial HTML under 150 KB by deferring large inline payloads."
      }
    ],
    "fix_prompt": "Fix the following 2 failing launch & AI-readiness checks on https://vercel.com/ (current score: 93/100, Grade A):\n\n- [compliance] Refund policy accessible (-4 pts): Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers). (observed: Missing /refund or /refund-policy page)\n- [performance] Lean HTML payload (-3 pts): Keep initial HTML under 150 KB by deferring large inline payloads. (observed: HTML size: 607.6 KB)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://vercel.com/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "Cursor",
    "url": "https://cursor.com",
    "final_url": "https://cursor.com/",
    "category": "ai-tools",
    "handle": "@cursor_ai",
    "checked_at": "2026-12-25T05:59:16.906Z",
    "score": 93,
    "grade": "A",
    "category_scores": {
      "security": {
        "earned": 20,
        "possible": 20
      },
      "seo": {
        "earned": 20,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 20,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 15,
        "possible": 15
      },
      "performance": {
        "earned": 8,
        "possible": 10
      }
    },
    "passed_count": 21,
    "total_checks": 23,
    "has_llms_txt": true,
    "has_markdown": false,
    "has_jsonld": true,
    "allows_ai_bots": true,
    "has_refund": true,
    "has_sec_headers": true,
    "failing_checks": [
      {
        "id": "ai.markdown_negotiation",
        "title": "Markdown content negotiation",
        "category": "ai_discovery",
        "weight": 5,
        "evidence": "Accept: text/markdown returned text/html; charset=utf-8",
        "fix": "Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs."
      },
      {
        "id": "perf.html_size",
        "title": "Lean HTML payload",
        "category": "performance",
        "weight": 3,
        "evidence": "HTML size: 243.6 KB",
        "fix": "Keep initial HTML under 150 KB by deferring large inline payloads."
      }
    ],
    "fix_prompt": "Fix the following 2 failing launch & AI-readiness checks on https://cursor.com/ (current score: 93/100, Grade A):\n\n- [ai_discovery] Markdown content negotiation (-5 pts): Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs. (observed: Accept: text/markdown returned text/html; charset=utf-8)\n- [performance] Lean HTML payload (-2 pts): Keep initial HTML under 150 KB by deferring large inline payloads. (observed: HTML size: 243.6 KB)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://cursor.com/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "Creem",
    "url": "https://www.creem.io",
    "final_url": "https://www.creem.io/",
    "category": "dev-infra",
    "handle": "@creem_io",
    "checked_at": "2026-12-25T08:18:33.156Z",
    "score": 92,
    "grade": "A",
    "category_scores": {
      "security": {
        "earned": 20,
        "possible": 20
      },
      "seo": {
        "earned": 20,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 20,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 15,
        "possible": 15
      },
      "performance": {
        "earned": 7,
        "possible": 10
      }
    },
    "passed_count": 21,
    "total_checks": 23,
    "has_llms_txt": true,
    "has_markdown": false,
    "has_jsonld": true,
    "allows_ai_bots": true,
    "has_refund": true,
    "has_sec_headers": true,
    "failing_checks": [
      {
        "id": "ai.markdown_negotiation",
        "title": "Markdown content negotiation",
        "category": "ai_discovery",
        "weight": 5,
        "evidence": "Accept: text/markdown returned text/html; charset=utf-8",
        "fix": "Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs."
      },
      {
        "id": "perf.html_size",
        "title": "Lean HTML payload",
        "category": "performance",
        "weight": 3,
        "evidence": "HTML size: 431.0 KB",
        "fix": "Keep initial HTML under 150 KB by deferring large inline payloads."
      }
    ],
    "fix_prompt": "Fix the following 2 failing launch & AI-readiness checks on https://www.creem.io/ (current score: 92/100, Grade A):\n\n- [ai_discovery] Markdown content negotiation (-5 pts): Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs. (observed: Accept: text/markdown returned text/html; charset=utf-8)\n- [performance] Lean HTML payload (-3 pts): Keep initial HTML under 150 KB by deferring large inline payloads. (observed: HTML size: 431.0 KB)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://www.creem.io/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "Linear",
    "url": "https://linear.app",
    "final_url": "https://linear.app/",
    "category": "ai-tools",
    "handle": "@linear",
    "checked_at": "2026-12-25T05:59:21.806Z",
    "score": 92,
    "grade": "A",
    "category_scores": {
      "security": {
        "earned": 20,
        "possible": 20
      },
      "seo": {
        "earned": 20,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 20,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 15,
        "possible": 15
      },
      "performance": {
        "earned": 7,
        "possible": 10
      }
    },
    "passed_count": 21,
    "total_checks": 23,
    "has_llms_txt": true,
    "has_markdown": true,
    "has_jsonld": false,
    "allows_ai_bots": true,
    "has_refund": true,
    "has_sec_headers": true,
    "failing_checks": [
      {
        "id": "ai.json_ld",
        "title": "Structured JSON-LD present",
        "category": "ai_discovery",
        "weight": 5,
        "evidence": "No JSON-LD structured data found",
        "fix": "Embed Organization / SoftwareApplication JSON-LD in the homepage <head>."
      },
      {
        "id": "perf.html_size",
        "title": "Lean HTML payload",
        "category": "performance",
        "weight": 3,
        "evidence": "HTML size: 762.5 KB",
        "fix": "Keep initial HTML under 150 KB by deferring large inline payloads."
      }
    ],
    "fix_prompt": "Fix the following 2 failing launch & AI-readiness checks on https://linear.app/ (current score: 92/100, Grade A):\n\n- [ai_discovery] Structured JSON-LD present (-5 pts): Embed Organization / SoftwareApplication JSON-LD in the homepage <head>. (observed: No JSON-LD structured data found)\n- [performance] Lean HTML payload (-3 pts): Keep initial HTML under 150 KB by deferring large inline payloads. (observed: HTML size: 762.5 KB)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://linear.app/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "ElevenLabs",
    "url": "https://elevenlabs.io",
    "final_url": "https://elevenlabs.io/",
    "category": "ai-tools",
    "handle": "@elevenlabsio",
    "checked_at": "2026-12-25T08:18:28.422Z",
    "score": 91,
    "grade": "A",
    "category_scores": {
      "security": {
        "earned": 18,
        "possible": 20
      },
      "seo": {
        "earned": 20,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 25,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 11,
        "possible": 15
      },
      "performance": {
        "earned": 7,
        "possible": 10
      }
    },
    "passed_count": 20,
    "total_checks": 23,
    "has_llms_txt": true,
    "has_markdown": true,
    "has_jsonld": true,
    "allows_ai_bots": true,
    "has_refund": false,
    "has_sec_headers": false,
    "failing_checks": [
      {
        "id": "sec.headers",
        "title": "Security headers configured",
        "category": "security",
        "weight": 4,
        "evidence": "Found 1/3 (x-content-type-options, content-security-policy, x-frame-options)",
        "fix": "Configure X-Content-Type-Options: nosniff, X-Frame-Options: DENY, and a Content-Security-Policy header."
      },
      {
        "id": "comp.refund",
        "title": "Refund policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /refund or /refund-policy page",
        "fix": "Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers)."
      },
      {
        "id": "perf.html_size",
        "title": "Lean HTML payload",
        "category": "performance",
        "weight": 3,
        "evidence": "HTML size: 1032.3 KB",
        "fix": "Keep initial HTML under 150 KB by deferring large inline payloads."
      }
    ],
    "fix_prompt": "Fix the following 3 failing launch & AI-readiness checks on https://elevenlabs.io/ (current score: 91/100, Grade A):\n\n- [security] Security headers configured (-2 pts): Configure X-Content-Type-Options: nosniff, X-Frame-Options: DENY, and a Content-Security-Policy header. (observed: Found 1/3 (x-content-type-options, content-security-policy, x-frame-options))\n- [compliance] Refund policy accessible (-4 pts): Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers). (observed: Missing /refund or /refund-policy page)\n- [performance] Lean HTML payload (-3 pts): Keep initial HTML under 150 KB by deferring large inline payloads. (observed: HTML size: 1032.3 KB)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://elevenlabs.io/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "Langfuse",
    "url": "https://langfuse.com",
    "final_url": "https://langfuse.com/",
    "category": "ai-tools",
    "handle": "@langfuse",
    "checked_at": "2026-12-25T08:18:26.739Z",
    "score": 90,
    "grade": "A",
    "category_scores": {
      "security": {
        "earned": 20,
        "possible": 20
      },
      "seo": {
        "earned": 20,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 25,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 8,
        "possible": 15
      },
      "performance": {
        "earned": 7,
        "possible": 10
      }
    },
    "passed_count": 20,
    "total_checks": 23,
    "has_llms_txt": true,
    "has_markdown": true,
    "has_jsonld": true,
    "allows_ai_bots": true,
    "has_refund": false,
    "has_sec_headers": true,
    "failing_checks": [
      {
        "id": "comp.refund",
        "title": "Refund policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /refund or /refund-policy page",
        "fix": "Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers)."
      },
      {
        "id": "comp.contact",
        "title": "Contact email or page visible",
        "category": "compliance",
        "weight": 3,
        "evidence": "No mailto:, contact link, or support email detected",
        "fix": "Add a visible support email or /contact link in your footer."
      },
      {
        "id": "perf.html_size",
        "title": "Lean HTML payload",
        "category": "performance",
        "weight": 3,
        "evidence": "HTML size: 677.9 KB",
        "fix": "Keep initial HTML under 150 KB by deferring large inline payloads."
      }
    ],
    "fix_prompt": "Fix the following 3 failing launch & AI-readiness checks on https://langfuse.com/ (current score: 90/100, Grade A):\n\n- [compliance] Refund policy accessible (-4 pts): Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers). (observed: Missing /refund or /refund-policy page)\n- [compliance] Contact email or page visible (-3 pts): Add a visible support email or /contact link in your footer. (observed: No mailto:, contact link, or support email detected)\n- [performance] Lean HTML payload (-3 pts): Keep initial HTML under 150 KB by deferring large inline payloads. (observed: HTML size: 677.9 KB)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://langfuse.com/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "Render",
    "url": "https://render.com",
    "final_url": "https://render.com/",
    "category": "dev-infra",
    "handle": "@render",
    "checked_at": "2026-12-25T08:18:30.779Z",
    "score": 90,
    "grade": "A",
    "category_scores": {
      "security": {
        "earned": 20,
        "possible": 20
      },
      "seo": {
        "earned": 17,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 25,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 11,
        "possible": 15
      },
      "performance": {
        "earned": 7,
        "possible": 10
      }
    },
    "passed_count": 20,
    "total_checks": 23,
    "has_llms_txt": true,
    "has_markdown": true,
    "has_jsonld": true,
    "allows_ai_bots": true,
    "has_refund": false,
    "has_sec_headers": true,
    "failing_checks": [
      {
        "id": "seo.sitemap",
        "title": "sitemap.xml reachable",
        "category": "seo",
        "weight": 3,
        "evidence": "sitemap.xml missing or invalid XML",
        "fix": "Serve a valid /sitemap.xml listing all public routes."
      },
      {
        "id": "comp.refund",
        "title": "Refund policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /refund or /refund-policy page",
        "fix": "Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers)."
      },
      {
        "id": "perf.html_size",
        "title": "Lean HTML payload",
        "category": "performance",
        "weight": 3,
        "evidence": "HTML size: 758.8 KB",
        "fix": "Keep initial HTML under 150 KB by deferring large inline payloads."
      }
    ],
    "fix_prompt": "Fix the following 3 failing launch & AI-readiness checks on https://render.com/ (current score: 90/100, Grade A):\n\n- [seo] sitemap.xml reachable (-3 pts): Serve a valid /sitemap.xml listing all public routes. (observed: sitemap.xml missing or invalid XML)\n- [compliance] Refund policy accessible (-4 pts): Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers). (observed: Missing /refund or /refund-policy page)\n- [performance] Lean HTML payload (-3 pts): Keep initial HTML under 150 KB by deferring large inline payloads. (observed: HTML size: 758.8 KB)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://render.com/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "Turso",
    "url": "https://turso.tech",
    "final_url": "https://turso.tech/",
    "category": "dev-infra",
    "handle": "@tursodatabase",
    "checked_at": "2026-12-25T08:18:31.069Z",
    "score": 90,
    "grade": "A",
    "category_scores": {
      "security": {
        "earned": 20,
        "possible": 20
      },
      "seo": {
        "earned": 20,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 25,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 7,
        "possible": 15
      },
      "performance": {
        "earned": 8,
        "possible": 10
      }
    },
    "passed_count": 20,
    "total_checks": 23,
    "has_llms_txt": true,
    "has_markdown": true,
    "has_jsonld": true,
    "allows_ai_bots": true,
    "has_refund": false,
    "has_sec_headers": true,
    "failing_checks": [
      {
        "id": "comp.terms",
        "title": "Terms of service accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Link found but terms page returned non-200",
        "fix": "Publish an accessible /terms (or /tos) page covering acceptable use and liability."
      },
      {
        "id": "comp.refund",
        "title": "Refund policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /refund or /refund-policy page",
        "fix": "Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers)."
      },
      {
        "id": "perf.html_size",
        "title": "Lean HTML payload",
        "category": "performance",
        "weight": 3,
        "evidence": "HTML size: 153.1 KB",
        "fix": "Keep initial HTML under 150 KB by deferring large inline payloads."
      }
    ],
    "fix_prompt": "Fix the following 3 failing launch & AI-readiness checks on https://turso.tech/ (current score: 90/100, Grade A):\n\n- [compliance] Terms of service accessible (-4 pts): Publish an accessible /terms (or /tos) page covering acceptable use and liability. (observed: Link found but terms page returned non-200)\n- [compliance] Refund policy accessible (-4 pts): Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers). (observed: Missing /refund or /refund-policy page)\n- [performance] Lean HTML payload (-2 pts): Keep initial HTML under 150 KB by deferring large inline payloads. (observed: HTML size: 153.1 KB)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://turso.tech/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "Cal.com",
    "url": "https://cal.com",
    "final_url": "https://cal.com/",
    "category": "dev-infra",
    "handle": "@calcom",
    "checked_at": "2026-12-25T05:59:24.885Z",
    "score": 89,
    "grade": "B",
    "category_scores": {
      "security": {
        "earned": 16,
        "possible": 20
      },
      "seo": {
        "earned": 20,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 25,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 11,
        "possible": 15
      },
      "performance": {
        "earned": 7,
        "possible": 10
      }
    },
    "passed_count": 20,
    "total_checks": 23,
    "has_llms_txt": true,
    "has_markdown": true,
    "has_jsonld": true,
    "allows_ai_bots": true,
    "has_refund": false,
    "has_sec_headers": false,
    "failing_checks": [
      {
        "id": "sec.headers",
        "title": "Security headers configured",
        "category": "security",
        "weight": 4,
        "evidence": "Found 0/3 (x-content-type-options, content-security-policy, x-frame-options)",
        "fix": "Configure X-Content-Type-Options: nosniff, X-Frame-Options: DENY, and a Content-Security-Policy header."
      },
      {
        "id": "comp.refund",
        "title": "Refund policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /refund or /refund-policy page",
        "fix": "Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers)."
      },
      {
        "id": "perf.html_size",
        "title": "Lean HTML payload",
        "category": "performance",
        "weight": 3,
        "evidence": "HTML size: 783.1 KB",
        "fix": "Keep initial HTML under 150 KB by deferring large inline payloads."
      }
    ],
    "fix_prompt": "Fix the following 3 failing launch & AI-readiness checks on https://cal.com/ (current score: 89/100, Grade B):\n\n- [security] Security headers configured (-4 pts): Configure X-Content-Type-Options: nosniff, X-Frame-Options: DENY, and a Content-Security-Policy header. (observed: Found 0/3 (x-content-type-options, content-security-policy, x-frame-options))\n- [compliance] Refund policy accessible (-4 pts): Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers). (observed: Missing /refund or /refund-policy page)\n- [performance] Lean HTML payload (-3 pts): Keep initial HTML under 150 KB by deferring large inline payloads. (observed: HTML size: 783.1 KB)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://cal.com/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "Fireworks AI",
    "url": "https://fireworks.ai",
    "final_url": "https://fireworks.ai/",
    "category": "ai-tools",
    "handle": "@FireworksAI_HQ",
    "checked_at": "2026-12-25T08:18:29.188Z",
    "score": 89,
    "grade": "B",
    "category_scores": {
      "security": {
        "earned": 20,
        "possible": 20
      },
      "seo": {
        "earned": 20,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 25,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 7,
        "possible": 15
      },
      "performance": {
        "earned": 7,
        "possible": 10
      }
    },
    "passed_count": 20,
    "total_checks": 23,
    "has_llms_txt": true,
    "has_markdown": true,
    "has_jsonld": true,
    "allows_ai_bots": true,
    "has_refund": false,
    "has_sec_headers": true,
    "failing_checks": [
      {
        "id": "comp.terms",
        "title": "Terms of service accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Link found but terms page returned non-200",
        "fix": "Publish an accessible /terms (or /tos) page covering acceptable use and liability."
      },
      {
        "id": "comp.refund",
        "title": "Refund policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /refund or /refund-policy page",
        "fix": "Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers)."
      },
      {
        "id": "perf.html_size",
        "title": "Lean HTML payload",
        "category": "performance",
        "weight": 3,
        "evidence": "HTML size: 510.5 KB",
        "fix": "Keep initial HTML under 150 KB by deferring large inline payloads."
      }
    ],
    "fix_prompt": "Fix the following 3 failing launch & AI-readiness checks on https://fireworks.ai/ (current score: 89/100, Grade B):\n\n- [compliance] Terms of service accessible (-4 pts): Publish an accessible /terms (or /tos) page covering acceptable use and liability. (observed: Link found but terms page returned non-200)\n- [compliance] Refund policy accessible (-4 pts): Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers). (observed: Missing /refund or /refund-policy page)\n- [performance] Lean HTML payload (-3 pts): Keep initial HTML under 150 KB by deferring large inline payloads. (observed: HTML size: 510.5 KB)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://fireworks.ai/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "Windsurf",
    "url": "https://windsurf.com",
    "final_url": "https://devin.ai/desktop",
    "category": "ai-tools",
    "handle": "@windsurf_ai",
    "checked_at": "2026-12-25T05:59:17.846Z",
    "score": 89,
    "grade": "B",
    "category_scores": {
      "security": {
        "earned": 20,
        "possible": 20
      },
      "seo": {
        "earned": 20,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 25,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 7,
        "possible": 15
      },
      "performance": {
        "earned": 7,
        "possible": 10
      }
    },
    "passed_count": 20,
    "total_checks": 23,
    "has_llms_txt": true,
    "has_markdown": true,
    "has_jsonld": true,
    "allows_ai_bots": true,
    "has_refund": false,
    "has_sec_headers": true,
    "failing_checks": [
      {
        "id": "comp.terms",
        "title": "Terms of service accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Link found but terms page returned non-200",
        "fix": "Publish an accessible /terms (or /tos) page covering acceptable use and liability."
      },
      {
        "id": "comp.refund",
        "title": "Refund policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /refund or /refund-policy page",
        "fix": "Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers)."
      },
      {
        "id": "perf.html_size",
        "title": "Lean HTML payload",
        "category": "performance",
        "weight": 3,
        "evidence": "HTML size: 1014.1 KB",
        "fix": "Keep initial HTML under 150 KB by deferring large inline payloads."
      }
    ],
    "fix_prompt": "Fix the following 3 failing launch & AI-readiness checks on https://devin.ai/desktop (current score: 89/100, Grade B):\n\n- [compliance] Terms of service accessible (-4 pts): Publish an accessible /terms (or /tos) page covering acceptable use and liability. (observed: Link found but terms page returned non-200)\n- [compliance] Refund policy accessible (-4 pts): Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers). (observed: Missing /refund or /refund-policy page)\n- [performance] Lean HTML payload (-3 pts): Keep initial HTML under 150 KB by deferring large inline payloads. (observed: HTML size: 1014.1 KB)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://devin.ai/desktop --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "Achromatic",
    "url": "https://achromatic.dev",
    "final_url": "https://www.achromatic.dev/",
    "category": "boilerplates",
    "handle": "@achromaticdev",
    "checked_at": "2026-12-25T08:18:26.216Z",
    "score": 88,
    "grade": "B",
    "category_scores": {
      "security": {
        "earned": 20,
        "possible": 20
      },
      "seo": {
        "earned": 20,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 20,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 11,
        "possible": 15
      },
      "performance": {
        "earned": 7,
        "possible": 10
      }
    },
    "passed_count": 20,
    "total_checks": 23,
    "has_llms_txt": true,
    "has_markdown": false,
    "has_jsonld": true,
    "allows_ai_bots": true,
    "has_refund": false,
    "has_sec_headers": true,
    "failing_checks": [
      {
        "id": "ai.markdown_negotiation",
        "title": "Markdown content negotiation",
        "category": "ai_discovery",
        "weight": 5,
        "evidence": "Accept: text/markdown returned text/html; charset=utf-8",
        "fix": "Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs."
      },
      {
        "id": "comp.refund",
        "title": "Refund policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /refund or /refund-policy page",
        "fix": "Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers)."
      },
      {
        "id": "perf.html_size",
        "title": "Lean HTML payload",
        "category": "performance",
        "weight": 3,
        "evidence": "HTML size: 422.8 KB",
        "fix": "Keep initial HTML under 150 KB by deferring large inline payloads."
      }
    ],
    "fix_prompt": "Fix the following 3 failing launch & AI-readiness checks on https://www.achromatic.dev/ (current score: 88/100, Grade B):\n\n- [ai_discovery] Markdown content negotiation (-5 pts): Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs. (observed: Accept: text/markdown returned text/html; charset=utf-8)\n- [compliance] Refund policy accessible (-4 pts): Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers). (observed: Missing /refund or /refund-policy page)\n- [performance] Lean HTML payload (-3 pts): Keep initial HTML under 150 KB by deferring large inline payloads. (observed: HTML size: 422.8 KB)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://www.achromatic.dev/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "Prisma",
    "url": "https://www.prisma.io",
    "final_url": "https://www.prisma.io/",
    "category": "dev-infra",
    "handle": "@prisma",
    "checked_at": "2026-12-25T08:18:32.414Z",
    "score": 88,
    "grade": "B",
    "category_scores": {
      "security": {
        "earned": 20,
        "possible": 20
      },
      "seo": {
        "earned": 20,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 20,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 11,
        "possible": 15
      },
      "performance": {
        "earned": 7,
        "possible": 10
      }
    },
    "passed_count": 20,
    "total_checks": 23,
    "has_llms_txt": true,
    "has_markdown": false,
    "has_jsonld": true,
    "allows_ai_bots": true,
    "has_refund": false,
    "has_sec_headers": true,
    "failing_checks": [
      {
        "id": "ai.markdown_negotiation",
        "title": "Markdown content negotiation",
        "category": "ai_discovery",
        "weight": 5,
        "evidence": "Accept: text/markdown returned text/plain; charset=utf-8",
        "fix": "Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs."
      },
      {
        "id": "comp.refund",
        "title": "Refund policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /refund or /refund-policy page",
        "fix": "Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers)."
      },
      {
        "id": "perf.html_size",
        "title": "Lean HTML payload",
        "category": "performance",
        "weight": 3,
        "evidence": "HTML size: 577.8 KB",
        "fix": "Keep initial HTML under 150 KB by deferring large inline payloads."
      }
    ],
    "fix_prompt": "Fix the following 3 failing launch & AI-readiness checks on https://www.prisma.io/ (current score: 88/100, Grade B):\n\n- [ai_discovery] Markdown content negotiation (-5 pts): Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs. (observed: Accept: text/markdown returned text/plain; charset=utf-8)\n- [compliance] Refund policy accessible (-4 pts): Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers). (observed: Missing /refund or /refund-policy page)\n- [performance] Lean HTML payload (-3 pts): Keep initial HTML under 150 KB by deferring large inline payloads. (observed: HTML size: 577.8 KB)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://www.prisma.io/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "Upstash",
    "url": "https://upstash.com",
    "final_url": "https://upstash.com/",
    "category": "dev-infra",
    "handle": "@upstash",
    "checked_at": "2026-12-25T08:18:30.866Z",
    "score": 87,
    "grade": "B",
    "category_scores": {
      "security": {
        "earned": 18,
        "possible": 20
      },
      "seo": {
        "earned": 20,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 25,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 7,
        "possible": 15
      },
      "performance": {
        "earned": 7,
        "possible": 10
      }
    },
    "passed_count": 19,
    "total_checks": 23,
    "has_llms_txt": true,
    "has_markdown": true,
    "has_jsonld": true,
    "allows_ai_bots": true,
    "has_refund": false,
    "has_sec_headers": false,
    "failing_checks": [
      {
        "id": "sec.headers",
        "title": "Security headers configured",
        "category": "security",
        "weight": 4,
        "evidence": "Found 1/3 (x-content-type-options, content-security-policy, x-frame-options)",
        "fix": "Configure X-Content-Type-Options: nosniff, X-Frame-Options: DENY, and a Content-Security-Policy header."
      },
      {
        "id": "comp.terms",
        "title": "Terms of service accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Link found but terms page returned non-200",
        "fix": "Publish an accessible /terms (or /tos) page covering acceptable use and liability."
      },
      {
        "id": "comp.refund",
        "title": "Refund policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /refund or /refund-policy page",
        "fix": "Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers)."
      },
      {
        "id": "perf.html_size",
        "title": "Lean HTML payload",
        "category": "performance",
        "weight": 3,
        "evidence": "HTML size: 617.9 KB",
        "fix": "Keep initial HTML under 150 KB by deferring large inline payloads."
      }
    ],
    "fix_prompt": "Fix the following 4 failing launch & AI-readiness checks on https://upstash.com/ (current score: 87/100, Grade B):\n\n- [security] Security headers configured (-2 pts): Configure X-Content-Type-Options: nosniff, X-Frame-Options: DENY, and a Content-Security-Policy header. (observed: Found 1/3 (x-content-type-options, content-security-policy, x-frame-options))\n- [compliance] Terms of service accessible (-4 pts): Publish an accessible /terms (or /tos) page covering acceptable use and liability. (observed: Link found but terms page returned non-200)\n- [compliance] Refund policy accessible (-4 pts): Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers). (observed: Missing /refund or /refund-policy page)\n- [performance] Lean HTML payload (-3 pts): Keep initial HTML under 150 KB by deferring large inline payloads. (observed: HTML size: 617.9 KB)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://upstash.com/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "Appwrite",
    "url": "https://appwrite.io",
    "final_url": "https://appwrite.io/",
    "category": "dev-infra",
    "handle": "@appwrite",
    "checked_at": "2026-12-25T08:18:33.286Z",
    "score": 86,
    "grade": "B",
    "category_scores": {
      "security": {
        "earned": 12,
        "possible": 20
      },
      "seo": {
        "earned": 20,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 25,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 11,
        "possible": 15
      },
      "performance": {
        "earned": 8,
        "possible": 10
      }
    },
    "passed_count": 19,
    "total_checks": 23,
    "has_llms_txt": true,
    "has_markdown": true,
    "has_jsonld": true,
    "allows_ai_bots": true,
    "has_refund": false,
    "has_sec_headers": false,
    "failing_checks": [
      {
        "id": "sec.hsts",
        "title": "HSTS header present",
        "category": "security",
        "weight": 4,
        "evidence": "Missing strict-transport-security header",
        "fix": "Add Strict-Transport-Security: max-age=31536000; includeSubDomains."
      },
      {
        "id": "sec.headers",
        "title": "Security headers configured",
        "category": "security",
        "weight": 4,
        "evidence": "Found 0/3 (x-content-type-options, content-security-policy, x-frame-options)",
        "fix": "Configure X-Content-Type-Options: nosniff, X-Frame-Options: DENY, and a Content-Security-Policy header."
      },
      {
        "id": "comp.refund",
        "title": "Refund policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /refund or /refund-policy page",
        "fix": "Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers)."
      },
      {
        "id": "perf.html_size",
        "title": "Lean HTML payload",
        "category": "performance",
        "weight": 3,
        "evidence": "HTML size: 249.9 KB",
        "fix": "Keep initial HTML under 150 KB by deferring large inline payloads."
      }
    ],
    "fix_prompt": "Fix the following 4 failing launch & AI-readiness checks on https://appwrite.io/ (current score: 86/100, Grade B):\n\n- [security] HSTS header present (-4 pts): Add Strict-Transport-Security: max-age=31536000; includeSubDomains. (observed: Missing strict-transport-security header)\n- [security] Security headers configured (-4 pts): Configure X-Content-Type-Options: nosniff, X-Frame-Options: DENY, and a Content-Security-Policy header. (observed: Found 0/3 (x-content-type-options, content-security-policy, x-frame-options))\n- [compliance] Refund policy accessible (-4 pts): Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers). (observed: Missing /refund or /refund-policy page)\n- [performance] Lean HTML payload (-2 pts): Keep initial HTML under 150 KB by deferring large inline payloads. (observed: HTML size: 249.9 KB)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://appwrite.io/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "Polar",
    "url": "https://polar.sh",
    "final_url": "https://polar.sh/",
    "category": "dev-infra",
    "handle": "@polar_sh",
    "checked_at": "2026-12-25T08:18:32.670Z",
    "score": 86,
    "grade": "B",
    "category_scores": {
      "security": {
        "earned": 20,
        "possible": 20
      },
      "seo": {
        "earned": 20,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 25,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 3,
        "possible": 15
      },
      "performance": {
        "earned": 8,
        "possible": 10
      }
    },
    "passed_count": 19,
    "total_checks": 23,
    "has_llms_txt": true,
    "has_markdown": true,
    "has_jsonld": true,
    "allows_ai_bots": true,
    "has_refund": false,
    "has_sec_headers": true,
    "failing_checks": [
      {
        "id": "comp.privacy",
        "title": "Privacy policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /privacy or /privacy-policy page",
        "fix": "Publish an accessible /privacy (or /privacy-policy) page before applying for Paddle/Stripe approval."
      },
      {
        "id": "comp.terms",
        "title": "Terms of service accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /terms or /tos page",
        "fix": "Publish an accessible /terms (or /tos) page covering acceptable use and liability."
      },
      {
        "id": "comp.refund",
        "title": "Refund policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /refund or /refund-policy page",
        "fix": "Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers)."
      },
      {
        "id": "perf.html_size",
        "title": "Lean HTML payload",
        "category": "performance",
        "weight": 3,
        "evidence": "HTML size: 275.3 KB",
        "fix": "Keep initial HTML under 150 KB by deferring large inline payloads."
      }
    ],
    "fix_prompt": "Fix the following 4 failing launch & AI-readiness checks on https://polar.sh/ (current score: 86/100, Grade B):\n\n- [compliance] Privacy policy accessible (-4 pts): Publish an accessible /privacy (or /privacy-policy) page before applying for Paddle/Stripe approval. (observed: Missing /privacy or /privacy-policy page)\n- [compliance] Terms of service accessible (-4 pts): Publish an accessible /terms (or /tos) page covering acceptable use and liability. (observed: Missing /terms or /tos page)\n- [compliance] Refund policy accessible (-4 pts): Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers). (observed: Missing /refund or /refund-policy page)\n- [performance] Lean HTML payload (-2 pts): Keep initial HTML under 150 KB by deferring large inline payloads. (observed: HTML size: 275.3 KB)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://polar.sh/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "Trigger.dev",
    "url": "https://trigger.dev",
    "final_url": "https://trigger.dev/",
    "category": "dev-infra",
    "handle": "@triggerdotdev",
    "checked_at": "2026-12-25T08:18:33.044Z",
    "score": 86,
    "grade": "B",
    "category_scores": {
      "security": {
        "earned": 20,
        "possible": 20
      },
      "seo": {
        "earned": 20,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 25,
        "possible": 25
      },
      "social": {
        "earned": 7,
        "possible": 10
      },
      "compliance": {
        "earned": 7,
        "possible": 15
      },
      "performance": {
        "earned": 7,
        "possible": 10
      }
    },
    "passed_count": 19,
    "total_checks": 23,
    "has_llms_txt": true,
    "has_markdown": true,
    "has_jsonld": true,
    "allows_ai_bots": true,
    "has_refund": false,
    "has_sec_headers": true,
    "failing_checks": [
      {
        "id": "social.og_tags",
        "title": "Open Graph meta tags complete",
        "category": "social",
        "weight": 5,
        "evidence": "og:title=true, og:description=false, og:image=true",
        "fix": "Add og:title, og:description, and og:image (1200x630) meta tags."
      },
      {
        "id": "comp.privacy",
        "title": "Privacy policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Link found but privacy page returned non-200",
        "fix": "Publish an accessible /privacy (or /privacy-policy) page before applying for Paddle/Stripe approval."
      },
      {
        "id": "comp.refund",
        "title": "Refund policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /refund or /refund-policy page",
        "fix": "Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers)."
      },
      {
        "id": "perf.html_size",
        "title": "Lean HTML payload",
        "category": "performance",
        "weight": 3,
        "evidence": "HTML size: 515.8 KB",
        "fix": "Keep initial HTML under 150 KB by deferring large inline payloads."
      }
    ],
    "fix_prompt": "Fix the following 4 failing launch & AI-readiness checks on https://trigger.dev/ (current score: 86/100, Grade B):\n\n- [social] Open Graph meta tags complete (-3 pts): Add og:title, og:description, and og:image (1200x630) meta tags. (observed: og:title=true, og:description=false, og:image=true)\n- [compliance] Privacy policy accessible (-4 pts): Publish an accessible /privacy (or /privacy-policy) page before applying for Paddle/Stripe approval. (observed: Link found but privacy page returned non-200)\n- [compliance] Refund policy accessible (-4 pts): Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers). (observed: Missing /refund or /refund-policy page)\n- [performance] Lean HTML payload (-3 pts): Keep initial HTML under 150 KB by deferring large inline payloads. (observed: HTML size: 515.8 KB)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://trigger.dev/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "v0",
    "url": "https://v0.app",
    "final_url": "https://v0.app/",
    "category": "ai-tools",
    "handle": "@v0",
    "checked_at": "2026-12-25T05:59:20.208Z",
    "score": 86,
    "grade": "B",
    "category_scores": {
      "security": {
        "earned": 20,
        "possible": 20
      },
      "seo": {
        "earned": 20,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 17,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 12,
        "possible": 15
      },
      "performance": {
        "earned": 7,
        "possible": 10
      }
    },
    "passed_count": 20,
    "total_checks": 23,
    "has_llms_txt": false,
    "has_markdown": true,
    "has_jsonld": true,
    "allows_ai_bots": true,
    "has_refund": true,
    "has_sec_headers": true,
    "failing_checks": [
      {
        "id": "ai.llms_txt",
        "title": "llms.txt published",
        "category": "ai_discovery",
        "weight": 8,
        "evidence": "Missing or malformed /llms.txt",
        "fix": "Publish /llms.txt starting with \"# Brand\" followed by a blockquote summary and H2 link sections."
      },
      {
        "id": "comp.contact",
        "title": "Contact email or page visible",
        "category": "compliance",
        "weight": 3,
        "evidence": "No mailto:, contact link, or support email detected",
        "fix": "Add a visible support email or /contact link in your footer."
      },
      {
        "id": "perf.html_size",
        "title": "Lean HTML payload",
        "category": "performance",
        "weight": 3,
        "evidence": "HTML size: 895.4 KB",
        "fix": "Keep initial HTML under 150 KB by deferring large inline payloads."
      }
    ],
    "fix_prompt": "Fix the following 3 failing launch & AI-readiness checks on https://v0.app/ (current score: 86/100, Grade B):\n\n- [ai_discovery] llms.txt published (-8 pts): Publish /llms.txt starting with \"# Brand\" followed by a blockquote summary and H2 link sections. (observed: Missing or malformed /llms.txt)\n- [compliance] Contact email or page visible (-3 pts): Add a visible support email or /contact link in your footer. (observed: No mailto:, contact link, or support email detected)\n- [performance] Lean HTML payload (-3 pts): Keep initial HTML under 150 KB by deferring large inline payloads. (observed: HTML size: 895.4 KB)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://v0.app/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "Neon",
    "url": "https://neon.com",
    "final_url": "https://neon.com/",
    "category": "dev-infra",
    "handle": "@neondatabase",
    "checked_at": "2026-12-25T05:59:23.043Z",
    "score": 85,
    "grade": "B",
    "category_scores": {
      "security": {
        "earned": 16,
        "possible": 20
      },
      "seo": {
        "earned": 20,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 25,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 7,
        "possible": 15
      },
      "performance": {
        "earned": 7,
        "possible": 10
      }
    },
    "passed_count": 19,
    "total_checks": 23,
    "has_llms_txt": true,
    "has_markdown": true,
    "has_jsonld": true,
    "allows_ai_bots": true,
    "has_refund": false,
    "has_sec_headers": false,
    "failing_checks": [
      {
        "id": "sec.headers",
        "title": "Security headers configured",
        "category": "security",
        "weight": 4,
        "evidence": "Found 0/3 (x-content-type-options, content-security-policy, x-frame-options)",
        "fix": "Configure X-Content-Type-Options: nosniff, X-Frame-Options: DENY, and a Content-Security-Policy header."
      },
      {
        "id": "comp.terms",
        "title": "Terms of service accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Link found but terms page returned non-200",
        "fix": "Publish an accessible /terms (or /tos) page covering acceptable use and liability."
      },
      {
        "id": "comp.refund",
        "title": "Refund policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /refund or /refund-policy page",
        "fix": "Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers)."
      },
      {
        "id": "perf.html_size",
        "title": "Lean HTML payload",
        "category": "performance",
        "weight": 3,
        "evidence": "HTML size: 417.9 KB",
        "fix": "Keep initial HTML under 150 KB by deferring large inline payloads."
      }
    ],
    "fix_prompt": "Fix the following 4 failing launch & AI-readiness checks on https://neon.com/ (current score: 85/100, Grade B):\n\n- [security] Security headers configured (-4 pts): Configure X-Content-Type-Options: nosniff, X-Frame-Options: DENY, and a Content-Security-Policy header. (observed: Found 0/3 (x-content-type-options, content-security-policy, x-frame-options))\n- [compliance] Terms of service accessible (-4 pts): Publish an accessible /terms (or /tos) page covering acceptable use and liability. (observed: Link found but terms page returned non-200)\n- [compliance] Refund policy accessible (-4 pts): Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers). (observed: Missing /refund or /refund-policy page)\n- [performance] Lean HTML payload (-3 pts): Keep initial HTML under 150 KB by deferring large inline payloads. (observed: HTML size: 417.9 KB)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://neon.com/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "Resend",
    "url": "https://resend.com",
    "final_url": "https://resend.com/",
    "category": "dev-infra",
    "handle": "@resend",
    "checked_at": "2026-12-25T05:59:23.867Z",
    "score": 85,
    "grade": "B",
    "category_scores": {
      "security": {
        "earned": 20,
        "possible": 20
      },
      "seo": {
        "earned": 20,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 25,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 3,
        "possible": 15
      },
      "performance": {
        "earned": 7,
        "possible": 10
      }
    },
    "passed_count": 19,
    "total_checks": 23,
    "has_llms_txt": true,
    "has_markdown": true,
    "has_jsonld": true,
    "allows_ai_bots": true,
    "has_refund": false,
    "has_sec_headers": true,
    "failing_checks": [
      {
        "id": "comp.privacy",
        "title": "Privacy policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /privacy or /privacy-policy page",
        "fix": "Publish an accessible /privacy (or /privacy-policy) page before applying for Paddle/Stripe approval."
      },
      {
        "id": "comp.terms",
        "title": "Terms of service accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /terms or /tos page",
        "fix": "Publish an accessible /terms (or /tos) page covering acceptable use and liability."
      },
      {
        "id": "comp.refund",
        "title": "Refund policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /refund or /refund-policy page",
        "fix": "Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers)."
      },
      {
        "id": "perf.html_size",
        "title": "Lean HTML payload",
        "category": "performance",
        "weight": 3,
        "evidence": "HTML size: 599.4 KB",
        "fix": "Keep initial HTML under 150 KB by deferring large inline payloads."
      }
    ],
    "fix_prompt": "Fix the following 4 failing launch & AI-readiness checks on https://resend.com/ (current score: 85/100, Grade B):\n\n- [compliance] Privacy policy accessible (-4 pts): Publish an accessible /privacy (or /privacy-policy) page before applying for Paddle/Stripe approval. (observed: Missing /privacy or /privacy-policy page)\n- [compliance] Terms of service accessible (-4 pts): Publish an accessible /terms (or /tos) page covering acceptable use and liability. (observed: Missing /terms or /tos page)\n- [compliance] Refund policy accessible (-4 pts): Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers). (observed: Missing /refund or /refund-policy page)\n- [performance] Lean HTML payload (-3 pts): Keep initial HTML under 150 KB by deferring large inline payloads. (observed: HTML size: 599.4 KB)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://resend.com/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "Raycast",
    "url": "https://www.raycast.com",
    "final_url": "https://www.raycast.com/",
    "category": "ai-tools",
    "handle": "@raycastapp",
    "checked_at": "2026-12-25T05:59:22.285Z",
    "score": 85,
    "grade": "B",
    "category_scores": {
      "security": {
        "earned": 20,
        "possible": 20
      },
      "seo": {
        "earned": 20,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 20,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 8,
        "possible": 15
      },
      "performance": {
        "earned": 7,
        "possible": 10
      }
    },
    "passed_count": 19,
    "total_checks": 23,
    "has_llms_txt": true,
    "has_markdown": false,
    "has_jsonld": true,
    "allows_ai_bots": true,
    "has_refund": false,
    "has_sec_headers": true,
    "failing_checks": [
      {
        "id": "ai.markdown_negotiation",
        "title": "Markdown content negotiation",
        "category": "ai_discovery",
        "weight": 5,
        "evidence": "Accept: text/markdown returned text/html; charset=utf-8",
        "fix": "Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs."
      },
      {
        "id": "comp.refund",
        "title": "Refund policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /refund or /refund-policy page",
        "fix": "Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers)."
      },
      {
        "id": "comp.contact",
        "title": "Contact email or page visible",
        "category": "compliance",
        "weight": 3,
        "evidence": "No mailto:, contact link, or support email detected",
        "fix": "Add a visible support email or /contact link in your footer."
      },
      {
        "id": "perf.html_size",
        "title": "Lean HTML payload",
        "category": "performance",
        "weight": 3,
        "evidence": "HTML size: 343.9 KB",
        "fix": "Keep initial HTML under 150 KB by deferring large inline payloads."
      }
    ],
    "fix_prompt": "Fix the following 4 failing launch & AI-readiness checks on https://www.raycast.com/ (current score: 85/100, Grade B):\n\n- [ai_discovery] Markdown content negotiation (-5 pts): Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs. (observed: Accept: text/markdown returned text/html; charset=utf-8)\n- [compliance] Refund policy accessible (-4 pts): Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers). (observed: Missing /refund or /refund-policy page)\n- [compliance] Contact email or page visible (-3 pts): Add a visible support email or /contact link in your footer. (observed: No mailto:, contact link, or support email detected)\n- [performance] Lean HTML payload (-3 pts): Keep initial HTML under 150 KB by deferring large inline payloads. (observed: HTML size: 343.9 KB)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://www.raycast.com/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "Stripe",
    "url": "https://stripe.com",
    "final_url": "https://stripe.com/",
    "category": "dev-infra",
    "handle": "@stripe",
    "checked_at": "2026-12-25T05:59:23.058Z",
    "score": 85,
    "grade": "B",
    "category_scores": {
      "security": {
        "earned": 20,
        "possible": 20
      },
      "seo": {
        "earned": 17,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 20,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 11,
        "possible": 15
      },
      "performance": {
        "earned": 7,
        "possible": 10
      }
    },
    "passed_count": 19,
    "total_checks": 23,
    "has_llms_txt": true,
    "has_markdown": false,
    "has_jsonld": true,
    "allows_ai_bots": true,
    "has_refund": false,
    "has_sec_headers": true,
    "failing_checks": [
      {
        "id": "seo.sitemap",
        "title": "sitemap.xml reachable",
        "category": "seo",
        "weight": 3,
        "evidence": "sitemap.xml missing or invalid XML",
        "fix": "Serve a valid /sitemap.xml listing all public routes."
      },
      {
        "id": "ai.markdown_negotiation",
        "title": "Markdown content negotiation",
        "category": "ai_discovery",
        "weight": 5,
        "evidence": "Accept: text/markdown returned text/html; charset=utf-8",
        "fix": "Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs."
      },
      {
        "id": "comp.refund",
        "title": "Refund policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /refund or /refund-policy page",
        "fix": "Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers)."
      },
      {
        "id": "perf.html_size",
        "title": "Lean HTML payload",
        "category": "performance",
        "weight": 3,
        "evidence": "HTML size: 440.3 KB",
        "fix": "Keep initial HTML under 150 KB by deferring large inline payloads."
      }
    ],
    "fix_prompt": "Fix the following 4 failing launch & AI-readiness checks on https://stripe.com/ (current score: 85/100, Grade B):\n\n- [seo] sitemap.xml reachable (-3 pts): Serve a valid /sitemap.xml listing all public routes. (observed: sitemap.xml missing or invalid XML)\n- [ai_discovery] Markdown content negotiation (-5 pts): Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs. (observed: Accept: text/markdown returned text/html; charset=utf-8)\n- [compliance] Refund policy accessible (-4 pts): Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers). (observed: Missing /refund or /refund-policy page)\n- [performance] Lean HTML payload (-3 pts): Keep initial HTML under 150 KB by deferring large inline payloads. (observed: HTML size: 440.3 KB)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://stripe.com/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "Makerkit",
    "url": "https://makerkit.dev",
    "final_url": "https://makerkit.dev/",
    "category": "boilerplates",
    "handle": "@makerkit_dev",
    "checked_at": "2026-12-25T05:59:15.667Z",
    "score": 84,
    "grade": "B",
    "category_scores": {
      "security": {
        "earned": 16,
        "possible": 20
      },
      "seo": {
        "earned": 20,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 20,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 11,
        "possible": 15
      },
      "performance": {
        "earned": 7,
        "possible": 10
      }
    },
    "passed_count": 19,
    "total_checks": 23,
    "has_llms_txt": true,
    "has_markdown": false,
    "has_jsonld": true,
    "allows_ai_bots": true,
    "has_refund": false,
    "has_sec_headers": false,
    "failing_checks": [
      {
        "id": "sec.headers",
        "title": "Security headers configured",
        "category": "security",
        "weight": 4,
        "evidence": "Found 0/3 (x-content-type-options, content-security-policy, x-frame-options)",
        "fix": "Configure X-Content-Type-Options: nosniff, X-Frame-Options: DENY, and a Content-Security-Policy header."
      },
      {
        "id": "ai.markdown_negotiation",
        "title": "Markdown content negotiation",
        "category": "ai_discovery",
        "weight": 5,
        "evidence": "Accept: text/markdown returned text/html; charset=utf-8",
        "fix": "Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs."
      },
      {
        "id": "comp.refund",
        "title": "Refund policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /refund or /refund-policy page",
        "fix": "Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers)."
      },
      {
        "id": "perf.html_size",
        "title": "Lean HTML payload",
        "category": "performance",
        "weight": 3,
        "evidence": "HTML size: 942.8 KB",
        "fix": "Keep initial HTML under 150 KB by deferring large inline payloads."
      }
    ],
    "fix_prompt": "Fix the following 4 failing launch & AI-readiness checks on https://makerkit.dev/ (current score: 84/100, Grade B):\n\n- [security] Security headers configured (-4 pts): Configure X-Content-Type-Options: nosniff, X-Frame-Options: DENY, and a Content-Security-Policy header. (observed: Found 0/3 (x-content-type-options, content-security-policy, x-frame-options))\n- [ai_discovery] Markdown content negotiation (-5 pts): Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs. (observed: Accept: text/markdown returned text/html; charset=utf-8)\n- [compliance] Refund policy accessible (-4 pts): Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers). (observed: Missing /refund or /refund-policy page)\n- [performance] Lean HTML payload (-3 pts): Keep initial HTML under 150 KB by deferring large inline payloads. (observed: HTML size: 942.8 KB)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://makerkit.dev/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "Mistral AI",
    "url": "https://mistral.ai",
    "final_url": "https://mistral.ai/",
    "category": "ai-tools",
    "handle": "@MistralAI",
    "checked_at": "2026-12-25T08:18:28.078Z",
    "score": 84,
    "grade": "B",
    "category_scores": {
      "security": {
        "earned": 20,
        "possible": 20
      },
      "seo": {
        "earned": 20,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 20,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 7,
        "possible": 15
      },
      "performance": {
        "earned": 7,
        "possible": 10
      }
    },
    "passed_count": 19,
    "total_checks": 23,
    "has_llms_txt": true,
    "has_markdown": false,
    "has_jsonld": true,
    "allows_ai_bots": true,
    "has_refund": false,
    "has_sec_headers": true,
    "failing_checks": [
      {
        "id": "ai.markdown_negotiation",
        "title": "Markdown content negotiation",
        "category": "ai_discovery",
        "weight": 5,
        "evidence": "Accept: text/markdown returned text/html; charset=UTF-8",
        "fix": "Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs."
      },
      {
        "id": "comp.privacy",
        "title": "Privacy policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Link found but privacy page returned non-200",
        "fix": "Publish an accessible /privacy (or /privacy-policy) page before applying for Paddle/Stripe approval."
      },
      {
        "id": "comp.refund",
        "title": "Refund policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /refund or /refund-policy page",
        "fix": "Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers)."
      },
      {
        "id": "perf.html_size",
        "title": "Lean HTML payload",
        "category": "performance",
        "weight": 3,
        "evidence": "HTML size: 322.0 KB",
        "fix": "Keep initial HTML under 150 KB by deferring large inline payloads."
      }
    ],
    "fix_prompt": "Fix the following 4 failing launch & AI-readiness checks on https://mistral.ai/ (current score: 84/100, Grade B):\n\n- [ai_discovery] Markdown content negotiation (-5 pts): Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs. (observed: Accept: text/markdown returned text/html; charset=UTF-8)\n- [compliance] Privacy policy accessible (-4 pts): Publish an accessible /privacy (or /privacy-policy) page before applying for Paddle/Stripe approval. (observed: Link found but privacy page returned non-200)\n- [compliance] Refund policy accessible (-4 pts): Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers). (observed: Missing /refund or /refund-policy page)\n- [performance] Lean HTML payload (-3 pts): Keep initial HTML under 150 KB by deferring large inline payloads. (observed: HTML size: 322.0 KB)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://mistral.ai/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "Warp",
    "url": "https://www.warp.dev",
    "final_url": "https://www.warp.dev/",
    "category": "ai-tools",
    "handle": "@warpdotdev",
    "checked_at": "2026-12-25T08:18:29.411Z",
    "score": 84,
    "grade": "B",
    "category_scores": {
      "security": {
        "earned": 20,
        "possible": 20
      },
      "seo": {
        "earned": 20,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 20,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 7,
        "possible": 15
      },
      "performance": {
        "earned": 7,
        "possible": 10
      }
    },
    "passed_count": 19,
    "total_checks": 23,
    "has_llms_txt": true,
    "has_markdown": false,
    "has_jsonld": true,
    "allows_ai_bots": true,
    "has_refund": false,
    "has_sec_headers": true,
    "failing_checks": [
      {
        "id": "ai.markdown_negotiation",
        "title": "Markdown content negotiation",
        "category": "ai_discovery",
        "weight": 5,
        "evidence": "Accept: text/markdown returned text/html; charset=utf-8",
        "fix": "Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs."
      },
      {
        "id": "comp.terms",
        "title": "Terms of service accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Link found but terms page returned non-200",
        "fix": "Publish an accessible /terms (or /tos) page covering acceptable use and liability."
      },
      {
        "id": "comp.refund",
        "title": "Refund policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /refund or /refund-policy page",
        "fix": "Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers)."
      },
      {
        "id": "perf.html_size",
        "title": "Lean HTML payload",
        "category": "performance",
        "weight": 3,
        "evidence": "HTML size: 382.8 KB",
        "fix": "Keep initial HTML under 150 KB by deferring large inline payloads."
      }
    ],
    "fix_prompt": "Fix the following 4 failing launch & AI-readiness checks on https://www.warp.dev/ (current score: 84/100, Grade B):\n\n- [ai_discovery] Markdown content negotiation (-5 pts): Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs. (observed: Accept: text/markdown returned text/html; charset=utf-8)\n- [compliance] Terms of service accessible (-4 pts): Publish an accessible /terms (or /tos) page covering acceptable use and liability. (observed: Link found but terms page returned non-200)\n- [compliance] Refund policy accessible (-4 pts): Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers). (observed: Missing /refund or /refund-policy page)\n- [performance] Lean HTML payload (-3 pts): Keep initial HTML under 150 KB by deferring large inline payloads. (observed: HTML size: 382.8 KB)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://www.warp.dev/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "Convex",
    "url": "https://www.convex.dev",
    "final_url": "https://www.convex.dev/",
    "category": "dev-infra",
    "handle": "@convex_dev",
    "checked_at": "2026-12-25T08:18:31.312Z",
    "score": 83,
    "grade": "B",
    "category_scores": {
      "security": {
        "earned": 20,
        "possible": 20
      },
      "seo": {
        "earned": 20,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 25,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 0,
        "possible": 15
      },
      "performance": {
        "earned": 8,
        "possible": 10
      }
    },
    "passed_count": 18,
    "total_checks": 23,
    "has_llms_txt": true,
    "has_markdown": true,
    "has_jsonld": true,
    "allows_ai_bots": true,
    "has_refund": false,
    "has_sec_headers": true,
    "failing_checks": [
      {
        "id": "comp.privacy",
        "title": "Privacy policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /privacy or /privacy-policy page",
        "fix": "Publish an accessible /privacy (or /privacy-policy) page before applying for Paddle/Stripe approval."
      },
      {
        "id": "comp.terms",
        "title": "Terms of service accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /terms or /tos page",
        "fix": "Publish an accessible /terms (or /tos) page covering acceptable use and liability."
      },
      {
        "id": "comp.refund",
        "title": "Refund policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /refund or /refund-policy page",
        "fix": "Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers)."
      },
      {
        "id": "comp.contact",
        "title": "Contact email or page visible",
        "category": "compliance",
        "weight": 3,
        "evidence": "No mailto:, contact link, or support email detected",
        "fix": "Add a visible support email or /contact link in your footer."
      },
      {
        "id": "perf.html_size",
        "title": "Lean HTML payload",
        "category": "performance",
        "weight": 3,
        "evidence": "HTML size: 280.5 KB",
        "fix": "Keep initial HTML under 150 KB by deferring large inline payloads."
      }
    ],
    "fix_prompt": "Fix the following 5 failing launch & AI-readiness checks on https://www.convex.dev/ (current score: 83/100, Grade B):\n\n- [compliance] Privacy policy accessible (-4 pts): Publish an accessible /privacy (or /privacy-policy) page before applying for Paddle/Stripe approval. (observed: Missing /privacy or /privacy-policy page)\n- [compliance] Terms of service accessible (-4 pts): Publish an accessible /terms (or /tos) page covering acceptable use and liability. (observed: Missing /terms or /tos page)\n- [compliance] Refund policy accessible (-4 pts): Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers). (observed: Missing /refund or /refund-policy page)\n- [compliance] Contact email or page visible (-3 pts): Add a visible support email or /contact link in your footer. (observed: No mailto:, contact link, or support email detected)\n- [performance] Lean HTML payload (-2 pts): Keep initial HTML under 150 KB by deferring large inline payloads. (observed: HTML size: 280.5 KB)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://www.convex.dev/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "Mintlify",
    "url": "https://mintlify.com",
    "final_url": "https://www.mintlify.com/",
    "category": "ai-tools",
    "handle": "@mintlify",
    "checked_at": "2026-12-25T08:18:28.760Z",
    "score": 83,
    "grade": "B",
    "category_scores": {
      "security": {
        "earned": 18,
        "possible": 20
      },
      "seo": {
        "earned": 20,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 25,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 3,
        "possible": 15
      },
      "performance": {
        "earned": 7,
        "possible": 10
      }
    },
    "passed_count": 18,
    "total_checks": 23,
    "has_llms_txt": true,
    "has_markdown": true,
    "has_jsonld": true,
    "allows_ai_bots": true,
    "has_refund": false,
    "has_sec_headers": false,
    "failing_checks": [
      {
        "id": "sec.headers",
        "title": "Security headers configured",
        "category": "security",
        "weight": 4,
        "evidence": "Found 1/3 (x-content-type-options, content-security-policy, x-frame-options)",
        "fix": "Configure X-Content-Type-Options: nosniff, X-Frame-Options: DENY, and a Content-Security-Policy header."
      },
      {
        "id": "comp.privacy",
        "title": "Privacy policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Link found but privacy page returned non-200",
        "fix": "Publish an accessible /privacy (or /privacy-policy) page before applying for Paddle/Stripe approval."
      },
      {
        "id": "comp.terms",
        "title": "Terms of service accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Link found but terms page returned non-200",
        "fix": "Publish an accessible /terms (or /tos) page covering acceptable use and liability."
      },
      {
        "id": "comp.refund",
        "title": "Refund policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /refund or /refund-policy page",
        "fix": "Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers)."
      },
      {
        "id": "perf.html_size",
        "title": "Lean HTML payload",
        "category": "performance",
        "weight": 3,
        "evidence": "HTML size: 422.9 KB",
        "fix": "Keep initial HTML under 150 KB by deferring large inline payloads."
      }
    ],
    "fix_prompt": "Fix the following 5 failing launch & AI-readiness checks on https://www.mintlify.com/ (current score: 83/100, Grade B):\n\n- [security] Security headers configured (-2 pts): Configure X-Content-Type-Options: nosniff, X-Frame-Options: DENY, and a Content-Security-Policy header. (observed: Found 1/3 (x-content-type-options, content-security-policy, x-frame-options))\n- [compliance] Privacy policy accessible (-4 pts): Publish an accessible /privacy (or /privacy-policy) page before applying for Paddle/Stripe approval. (observed: Link found but privacy page returned non-200)\n- [compliance] Terms of service accessible (-4 pts): Publish an accessible /terms (or /tos) page covering acceptable use and liability. (observed: Link found but terms page returned non-200)\n- [compliance] Refund policy accessible (-4 pts): Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers). (observed: Missing /refund or /refund-policy page)\n- [performance] Lean HTML payload (-3 pts): Keep initial HTML under 150 KB by deferring large inline payloads. (observed: HTML size: 422.9 KB)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://www.mintlify.com/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "TurboStarter",
    "url": "https://turbostarter.dev",
    "final_url": "https://www.turbostarter.dev/",
    "category": "boilerplates",
    "handle": "@turbostarter",
    "checked_at": "2026-12-25T08:18:28.030Z",
    "score": 83,
    "grade": "B",
    "category_scores": {
      "security": {
        "earned": 18,
        "possible": 20
      },
      "seo": {
        "earned": 20,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 25,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 3,
        "possible": 15
      },
      "performance": {
        "earned": 7,
        "possible": 10
      }
    },
    "passed_count": 18,
    "total_checks": 23,
    "has_llms_txt": true,
    "has_markdown": true,
    "has_jsonld": true,
    "allows_ai_bots": true,
    "has_refund": false,
    "has_sec_headers": false,
    "failing_checks": [
      {
        "id": "sec.headers",
        "title": "Security headers configured",
        "category": "security",
        "weight": 4,
        "evidence": "Found 1/3 (x-content-type-options, content-security-policy, x-frame-options)",
        "fix": "Configure X-Content-Type-Options: nosniff, X-Frame-Options: DENY, and a Content-Security-Policy header."
      },
      {
        "id": "comp.privacy",
        "title": "Privacy policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Link found but privacy page returned non-200",
        "fix": "Publish an accessible /privacy (or /privacy-policy) page before applying for Paddle/Stripe approval."
      },
      {
        "id": "comp.terms",
        "title": "Terms of service accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Link found but terms page returned non-200",
        "fix": "Publish an accessible /terms (or /tos) page covering acceptable use and liability."
      },
      {
        "id": "comp.refund",
        "title": "Refund policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /refund or /refund-policy page",
        "fix": "Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers)."
      },
      {
        "id": "perf.html_size",
        "title": "Lean HTML payload",
        "category": "performance",
        "weight": 3,
        "evidence": "HTML size: 876.0 KB",
        "fix": "Keep initial HTML under 150 KB by deferring large inline payloads."
      }
    ],
    "fix_prompt": "Fix the following 5 failing launch & AI-readiness checks on https://www.turbostarter.dev/ (current score: 83/100, Grade B):\n\n- [security] Security headers configured (-2 pts): Configure X-Content-Type-Options: nosniff, X-Frame-Options: DENY, and a Content-Security-Policy header. (observed: Found 1/3 (x-content-type-options, content-security-policy, x-frame-options))\n- [compliance] Privacy policy accessible (-4 pts): Publish an accessible /privacy (or /privacy-policy) page before applying for Paddle/Stripe approval. (observed: Link found but privacy page returned non-200)\n- [compliance] Terms of service accessible (-4 pts): Publish an accessible /terms (or /tos) page covering acceptable use and liability. (observed: Link found but terms page returned non-200)\n- [compliance] Refund policy accessible (-4 pts): Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers). (observed: Missing /refund or /refund-policy page)\n- [performance] Lean HTML payload (-3 pts): Keep initial HTML under 150 KB by deferring large inline payloads. (observed: HTML size: 876.0 KB)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://www.turbostarter.dev/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "Dub.co",
    "url": "https://dub.co",
    "final_url": "https://dub.co/",
    "category": "dev-infra",
    "handle": "@dubdotco",
    "checked_at": "2026-12-25T05:59:24.823Z",
    "score": 83,
    "grade": "B",
    "category_scores": {
      "security": {
        "earned": 18,
        "possible": 20
      },
      "seo": {
        "earned": 17,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 20,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 11,
        "possible": 15
      },
      "performance": {
        "earned": 7,
        "possible": 10
      }
    },
    "passed_count": 18,
    "total_checks": 23,
    "has_llms_txt": true,
    "has_markdown": false,
    "has_jsonld": true,
    "allows_ai_bots": true,
    "has_refund": false,
    "has_sec_headers": false,
    "failing_checks": [
      {
        "id": "sec.headers",
        "title": "Security headers configured",
        "category": "security",
        "weight": 4,
        "evidence": "Found 1/3 (x-content-type-options, content-security-policy, x-frame-options)",
        "fix": "Configure X-Content-Type-Options: nosniff, X-Frame-Options: DENY, and a Content-Security-Policy header."
      },
      {
        "id": "seo.canonical",
        "title": "Canonical URL set",
        "category": "seo",
        "weight": 3,
        "evidence": "Missing canonical link tag",
        "fix": "Add <link rel=\"canonical\" href=\"https://yourdomain.com/\"> in <head>."
      },
      {
        "id": "ai.markdown_negotiation",
        "title": "Markdown content negotiation",
        "category": "ai_discovery",
        "weight": 5,
        "evidence": "Accept: text/markdown returned text/html; charset=utf-8",
        "fix": "Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs."
      },
      {
        "id": "comp.refund",
        "title": "Refund policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /refund or /refund-policy page",
        "fix": "Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers)."
      },
      {
        "id": "perf.html_size",
        "title": "Lean HTML payload",
        "category": "performance",
        "weight": 3,
        "evidence": "HTML size: 620.4 KB",
        "fix": "Keep initial HTML under 150 KB by deferring large inline payloads."
      }
    ],
    "fix_prompt": "Fix the following 5 failing launch & AI-readiness checks on https://dub.co/ (current score: 83/100, Grade B):\n\n- [security] Security headers configured (-2 pts): Configure X-Content-Type-Options: nosniff, X-Frame-Options: DENY, and a Content-Security-Policy header. (observed: Found 1/3 (x-content-type-options, content-security-policy, x-frame-options))\n- [seo] Canonical URL set (-3 pts): Add <link rel=\"canonical\" href=\"https://yourdomain.com/\"> in <head>. (observed: Missing canonical link tag)\n- [ai_discovery] Markdown content negotiation (-5 pts): Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs. (observed: Accept: text/markdown returned text/html; charset=utf-8)\n- [compliance] Refund policy accessible (-4 pts): Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers). (observed: Missing /refund or /refund-policy page)\n- [performance] Lean HTML payload (-3 pts): Keep initial HTML under 150 KB by deferring large inline payloads. (observed: HTML size: 620.4 KB)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://dub.co/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "Fly.io",
    "url": "https://fly.io",
    "final_url": "https://fly.io/",
    "category": "dev-infra",
    "handle": "@flydotio",
    "checked_at": "2026-12-25T08:18:31.805Z",
    "score": 83,
    "grade": "B",
    "category_scores": {
      "security": {
        "earned": 16,
        "possible": 20
      },
      "seo": {
        "earned": 20,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 20,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 7,
        "possible": 15
      },
      "performance": {
        "earned": 10,
        "possible": 10
      }
    },
    "passed_count": 19,
    "total_checks": 23,
    "has_llms_txt": true,
    "has_markdown": false,
    "has_jsonld": true,
    "allows_ai_bots": true,
    "has_refund": false,
    "has_sec_headers": true,
    "failing_checks": [
      {
        "id": "sec.hsts",
        "title": "HSTS header present",
        "category": "security",
        "weight": 4,
        "evidence": "Missing strict-transport-security header",
        "fix": "Add Strict-Transport-Security: max-age=31536000; includeSubDomains."
      },
      {
        "id": "ai.markdown_negotiation",
        "title": "Markdown content negotiation",
        "category": "ai_discovery",
        "weight": 5,
        "evidence": "Accept: text/markdown returned text/plain; charset=utf-8",
        "fix": "Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs."
      },
      {
        "id": "comp.terms",
        "title": "Terms of service accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Link found but terms page returned non-200",
        "fix": "Publish an accessible /terms (or /tos) page covering acceptable use and liability."
      },
      {
        "id": "comp.refund",
        "title": "Refund policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /refund or /refund-policy page",
        "fix": "Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers)."
      }
    ],
    "fix_prompt": "Fix the following 4 failing launch & AI-readiness checks on https://fly.io/ (current score: 83/100, Grade B):\n\n- [security] HSTS header present (-4 pts): Add Strict-Transport-Security: max-age=31536000; includeSubDomains. (observed: Missing strict-transport-security header)\n- [ai_discovery] Markdown content negotiation (-5 pts): Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs. (observed: Accept: text/markdown returned text/plain; charset=utf-8)\n- [compliance] Terms of service accessible (-4 pts): Publish an accessible /terms (or /tos) page covering acceptable use and liability. (observed: Link found but terms page returned non-200)\n- [compliance] Refund policy accessible (-4 pts): Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers). (observed: Missing /refund or /refund-policy page)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://fly.io/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "Plausible",
    "url": "https://plausible.io",
    "final_url": "https://plausible.io/",
    "category": "dev-infra",
    "handle": "@PlausibleHQ",
    "checked_at": "2026-12-25T08:18:33.802Z",
    "score": 83,
    "grade": "B",
    "category_scores": {
      "security": {
        "earned": 12,
        "possible": 20
      },
      "seo": {
        "earned": 20,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 20,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 11,
        "possible": 15
      },
      "performance": {
        "earned": 10,
        "possible": 10
      }
    },
    "passed_count": 19,
    "total_checks": 23,
    "has_llms_txt": true,
    "has_markdown": false,
    "has_jsonld": true,
    "allows_ai_bots": true,
    "has_refund": false,
    "has_sec_headers": false,
    "failing_checks": [
      {
        "id": "sec.hsts",
        "title": "HSTS header present",
        "category": "security",
        "weight": 4,
        "evidence": "Missing strict-transport-security header",
        "fix": "Add Strict-Transport-Security: max-age=31536000; includeSubDomains."
      },
      {
        "id": "sec.headers",
        "title": "Security headers configured",
        "category": "security",
        "weight": 4,
        "evidence": "Found 0/3 (x-content-type-options, content-security-policy, x-frame-options)",
        "fix": "Configure X-Content-Type-Options: nosniff, X-Frame-Options: DENY, and a Content-Security-Policy header."
      },
      {
        "id": "ai.markdown_negotiation",
        "title": "Markdown content negotiation",
        "category": "ai_discovery",
        "weight": 5,
        "evidence": "Accept: text/markdown returned text/html; charset=utf-8",
        "fix": "Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs."
      },
      {
        "id": "comp.refund",
        "title": "Refund policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /refund or /refund-policy page",
        "fix": "Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers)."
      }
    ],
    "fix_prompt": "Fix the following 4 failing launch & AI-readiness checks on https://plausible.io/ (current score: 83/100, Grade B):\n\n- [security] HSTS header present (-4 pts): Add Strict-Transport-Security: max-age=31536000; includeSubDomains. (observed: Missing strict-transport-security header)\n- [security] Security headers configured (-4 pts): Configure X-Content-Type-Options: nosniff, X-Frame-Options: DENY, and a Content-Security-Policy header. (observed: Found 0/3 (x-content-type-options, content-security-policy, x-frame-options))\n- [ai_discovery] Markdown content negotiation (-5 pts): Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs. (observed: Accept: text/markdown returned text/html; charset=utf-8)\n- [compliance] Refund policy accessible (-4 pts): Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers). (observed: Missing /refund or /refund-policy page)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://plausible.io/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "Railway",
    "url": "https://railway.com",
    "final_url": "https://railway.com/",
    "category": "dev-infra",
    "handle": "@Railway",
    "checked_at": "2026-12-25T08:18:30.317Z",
    "score": 82,
    "grade": "B",
    "category_scores": {
      "security": {
        "earned": 16,
        "possible": 20
      },
      "seo": {
        "earned": 20,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 25,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 3,
        "possible": 15
      },
      "performance": {
        "earned": 8,
        "possible": 10
      }
    },
    "passed_count": 18,
    "total_checks": 23,
    "has_llms_txt": true,
    "has_markdown": true,
    "has_jsonld": true,
    "allows_ai_bots": true,
    "has_refund": false,
    "has_sec_headers": true,
    "failing_checks": [
      {
        "id": "sec.hsts",
        "title": "HSTS header present",
        "category": "security",
        "weight": 4,
        "evidence": "Missing strict-transport-security header",
        "fix": "Add Strict-Transport-Security: max-age=31536000; includeSubDomains."
      },
      {
        "id": "comp.privacy",
        "title": "Privacy policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Link found but privacy page returned non-200",
        "fix": "Publish an accessible /privacy (or /privacy-policy) page before applying for Paddle/Stripe approval."
      },
      {
        "id": "comp.terms",
        "title": "Terms of service accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Link found but terms page returned non-200",
        "fix": "Publish an accessible /terms (or /tos) page covering acceptable use and liability."
      },
      {
        "id": "comp.refund",
        "title": "Refund policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /refund or /refund-policy page",
        "fix": "Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers)."
      },
      {
        "id": "perf.html_size",
        "title": "Lean HTML payload",
        "category": "performance",
        "weight": 3,
        "evidence": "HTML size: 228.5 KB",
        "fix": "Keep initial HTML under 150 KB by deferring large inline payloads."
      }
    ],
    "fix_prompt": "Fix the following 5 failing launch & AI-readiness checks on https://railway.com/ (current score: 82/100, Grade B):\n\n- [security] HSTS header present (-4 pts): Add Strict-Transport-Security: max-age=31536000; includeSubDomains. (observed: Missing strict-transport-security header)\n- [compliance] Privacy policy accessible (-4 pts): Publish an accessible /privacy (or /privacy-policy) page before applying for Paddle/Stripe approval. (observed: Link found but privacy page returned non-200)\n- [compliance] Terms of service accessible (-4 pts): Publish an accessible /terms (or /tos) page covering acceptable use and liability. (observed: Link found but terms page returned non-200)\n- [compliance] Refund policy accessible (-4 pts): Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers). (observed: Missing /refund or /refund-policy page)\n- [performance] Lean HTML payload (-2 pts): Keep initial HTML under 150 KB by deferring large inline payloads. (observed: HTML size: 228.5 KB)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://railway.com/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "Inngest",
    "url": "https://www.inngest.com",
    "final_url": "https://www.inngest.com/",
    "category": "dev-infra",
    "handle": "@inngest",
    "checked_at": "2026-12-25T08:18:32.537Z",
    "score": 82,
    "grade": "B",
    "category_scores": {
      "security": {
        "earned": 16,
        "possible": 20
      },
      "seo": {
        "earned": 20,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 20,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 8,
        "possible": 15
      },
      "performance": {
        "earned": 8,
        "possible": 10
      }
    },
    "passed_count": 18,
    "total_checks": 23,
    "has_llms_txt": true,
    "has_markdown": false,
    "has_jsonld": true,
    "allows_ai_bots": true,
    "has_refund": false,
    "has_sec_headers": false,
    "failing_checks": [
      {
        "id": "sec.headers",
        "title": "Security headers configured",
        "category": "security",
        "weight": 4,
        "evidence": "Found 0/3 (x-content-type-options, content-security-policy, x-frame-options)",
        "fix": "Configure X-Content-Type-Options: nosniff, X-Frame-Options: DENY, and a Content-Security-Policy header."
      },
      {
        "id": "ai.markdown_negotiation",
        "title": "Markdown content negotiation",
        "category": "ai_discovery",
        "weight": 5,
        "evidence": "Accept: text/markdown returned text/html; charset=utf-8",
        "fix": "Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs."
      },
      {
        "id": "comp.refund",
        "title": "Refund policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /refund or /refund-policy page",
        "fix": "Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers)."
      },
      {
        "id": "comp.contact",
        "title": "Contact email or page visible",
        "category": "compliance",
        "weight": 3,
        "evidence": "No mailto:, contact link, or support email detected",
        "fix": "Add a visible support email or /contact link in your footer."
      },
      {
        "id": "perf.html_size",
        "title": "Lean HTML payload",
        "category": "performance",
        "weight": 3,
        "evidence": "HTML size: 269.4 KB",
        "fix": "Keep initial HTML under 150 KB by deferring large inline payloads."
      }
    ],
    "fix_prompt": "Fix the following 5 failing launch & AI-readiness checks on https://www.inngest.com/ (current score: 82/100, Grade B):\n\n- [security] Security headers configured (-4 pts): Configure X-Content-Type-Options: nosniff, X-Frame-Options: DENY, and a Content-Security-Policy header. (observed: Found 0/3 (x-content-type-options, content-security-policy, x-frame-options))\n- [ai_discovery] Markdown content negotiation (-5 pts): Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs. (observed: Accept: text/markdown returned text/html; charset=utf-8)\n- [compliance] Refund policy accessible (-4 pts): Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers). (observed: Missing /refund or /refund-policy page)\n- [compliance] Contact email or page visible (-3 pts): Add a visible support email or /contact link in your footer. (observed: No mailto:, contact link, or support email detected)\n- [performance] Lean HTML payload (-2 pts): Keep initial HTML under 150 KB by deferring large inline payloads. (observed: HTML size: 269.4 KB)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://www.inngest.com/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "Bolt.new",
    "url": "https://bolt.new",
    "final_url": "https://bolt.new/",
    "category": "ai-tools",
    "handle": "@boltdotnew",
    "checked_at": "2026-12-25T05:59:19.822Z",
    "score": 82,
    "grade": "B",
    "category_scores": {
      "security": {
        "earned": 20,
        "possible": 20
      },
      "seo": {
        "earned": 20,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 12,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 12,
        "possible": 15
      },
      "performance": {
        "earned": 8,
        "possible": 10
      }
    },
    "passed_count": 19,
    "total_checks": 23,
    "has_llms_txt": false,
    "has_markdown": false,
    "has_jsonld": true,
    "allows_ai_bots": true,
    "has_refund": true,
    "has_sec_headers": true,
    "failing_checks": [
      {
        "id": "ai.llms_txt",
        "title": "llms.txt published",
        "category": "ai_discovery",
        "weight": 8,
        "evidence": "Missing or malformed /llms.txt",
        "fix": "Publish /llms.txt starting with \"# Brand\" followed by a blockquote summary and H2 link sections."
      },
      {
        "id": "ai.markdown_negotiation",
        "title": "Markdown content negotiation",
        "category": "ai_discovery",
        "weight": 5,
        "evidence": "Accept: text/markdown returned text/html",
        "fix": "Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs."
      },
      {
        "id": "comp.contact",
        "title": "Contact email or page visible",
        "category": "compliance",
        "weight": 3,
        "evidence": "No mailto:, contact link, or support email detected",
        "fix": "Add a visible support email or /contact link in your footer."
      },
      {
        "id": "perf.html_size",
        "title": "Lean HTML payload",
        "category": "performance",
        "weight": 3,
        "evidence": "HTML size: 161.8 KB",
        "fix": "Keep initial HTML under 150 KB by deferring large inline payloads."
      }
    ],
    "fix_prompt": "Fix the following 4 failing launch & AI-readiness checks on https://bolt.new/ (current score: 82/100, Grade B):\n\n- [ai_discovery] llms.txt published (-8 pts): Publish /llms.txt starting with \"# Brand\" followed by a blockquote summary and H2 link sections. (observed: Missing or malformed /llms.txt)\n- [ai_discovery] Markdown content negotiation (-5 pts): Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs. (observed: Accept: text/markdown returned text/html)\n- [compliance] Contact email or page visible (-3 pts): Add a visible support email or /contact link in your footer. (observed: No mailto:, contact link, or support email detected)\n- [performance] Lean HTML payload (-2 pts): Keep initial HTML under 150 KB by deferring large inline payloads. (observed: HTML size: 161.8 KB)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://bolt.new/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "Open SaaS",
    "url": "https://opensaas.sh",
    "final_url": "https://opensaas.sh/",
    "category": "boilerplates",
    "handle": "@WaspLang",
    "checked_at": "2026-12-25T05:59:15.657Z",
    "score": 81,
    "grade": "B",
    "category_scores": {
      "security": {
        "earned": 12,
        "possible": 20
      },
      "seo": {
        "earned": 17,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 20,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 12,
        "possible": 15
      },
      "performance": {
        "earned": 10,
        "possible": 10
      }
    },
    "passed_count": 18,
    "total_checks": 23,
    "has_llms_txt": true,
    "has_markdown": false,
    "has_jsonld": true,
    "allows_ai_bots": true,
    "has_refund": true,
    "has_sec_headers": false,
    "failing_checks": [
      {
        "id": "sec.hsts",
        "title": "HSTS header present",
        "category": "security",
        "weight": 4,
        "evidence": "Missing strict-transport-security header",
        "fix": "Add Strict-Transport-Security: max-age=31536000; includeSubDomains."
      },
      {
        "id": "sec.headers",
        "title": "Security headers configured",
        "category": "security",
        "weight": 4,
        "evidence": "Found 0/3 (x-content-type-options, content-security-policy, x-frame-options)",
        "fix": "Configure X-Content-Type-Options: nosniff, X-Frame-Options: DENY, and a Content-Security-Policy header."
      },
      {
        "id": "seo.canonical",
        "title": "Canonical URL set",
        "category": "seo",
        "weight": 3,
        "evidence": "Missing canonical link tag",
        "fix": "Add <link rel=\"canonical\" href=\"https://yourdomain.com/\"> in <head>."
      },
      {
        "id": "ai.markdown_negotiation",
        "title": "Markdown content negotiation",
        "category": "ai_discovery",
        "weight": 5,
        "evidence": "Accept: text/markdown returned text/html; charset=utf-8",
        "fix": "Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs."
      },
      {
        "id": "comp.contact",
        "title": "Contact email or page visible",
        "category": "compliance",
        "weight": 3,
        "evidence": "No mailto:, contact link, or support email detected",
        "fix": "Add a visible support email or /contact link in your footer."
      }
    ],
    "fix_prompt": "Fix the following 5 failing launch & AI-readiness checks on https://opensaas.sh/ (current score: 81/100, Grade B):\n\n- [security] HSTS header present (-4 pts): Add Strict-Transport-Security: max-age=31536000; includeSubDomains. (observed: Missing strict-transport-security header)\n- [security] Security headers configured (-4 pts): Configure X-Content-Type-Options: nosniff, X-Frame-Options: DENY, and a Content-Security-Policy header. (observed: Found 0/3 (x-content-type-options, content-security-policy, x-frame-options))\n- [seo] Canonical URL set (-3 pts): Add <link rel=\"canonical\" href=\"https://yourdomain.com/\"> in <head>. (observed: Missing canonical link tag)\n- [ai_discovery] Markdown content negotiation (-5 pts): Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs. (observed: Accept: text/markdown returned text/html; charset=utf-8)\n- [compliance] Contact email or page visible (-3 pts): Add a visible support email or /contact link in your footer. (observed: No mailto:, contact link, or support email detected)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://opensaas.sh/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "PostHog",
    "url": "https://posthog.com",
    "final_url": "https://posthog.com/",
    "category": "ai-tools",
    "handle": "@posthog",
    "checked_at": "2026-12-25T05:59:21.440Z",
    "score": 81,
    "grade": "B",
    "category_scores": {
      "security": {
        "earned": 16,
        "possible": 20
      },
      "seo": {
        "earned": 20,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 20,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 8,
        "possible": 15
      },
      "performance": {
        "earned": 7,
        "possible": 10
      }
    },
    "passed_count": 18,
    "total_checks": 23,
    "has_llms_txt": true,
    "has_markdown": false,
    "has_jsonld": true,
    "allows_ai_bots": true,
    "has_refund": false,
    "has_sec_headers": false,
    "failing_checks": [
      {
        "id": "sec.headers",
        "title": "Security headers configured",
        "category": "security",
        "weight": 4,
        "evidence": "Found 0/3 (x-content-type-options, content-security-policy, x-frame-options)",
        "fix": "Configure X-Content-Type-Options: nosniff, X-Frame-Options: DENY, and a Content-Security-Policy header."
      },
      {
        "id": "ai.markdown_negotiation",
        "title": "Markdown content negotiation",
        "category": "ai_discovery",
        "weight": 5,
        "evidence": "Accept: text/markdown returned text/html; charset=utf-8",
        "fix": "Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs."
      },
      {
        "id": "comp.refund",
        "title": "Refund policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /refund or /refund-policy page",
        "fix": "Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers)."
      },
      {
        "id": "comp.contact",
        "title": "Contact email or page visible",
        "category": "compliance",
        "weight": 3,
        "evidence": "No mailto:, contact link, or support email detected",
        "fix": "Add a visible support email or /contact link in your footer."
      },
      {
        "id": "perf.html_size",
        "title": "Lean HTML payload",
        "category": "performance",
        "weight": 3,
        "evidence": "HTML size: 1869.9 KB",
        "fix": "Keep initial HTML under 150 KB by deferring large inline payloads."
      }
    ],
    "fix_prompt": "Fix the following 5 failing launch & AI-readiness checks on https://posthog.com/ (current score: 81/100, Grade B):\n\n- [security] Security headers configured (-4 pts): Configure X-Content-Type-Options: nosniff, X-Frame-Options: DENY, and a Content-Security-Policy header. (observed: Found 0/3 (x-content-type-options, content-security-policy, x-frame-options))\n- [ai_discovery] Markdown content negotiation (-5 pts): Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs. (observed: Accept: text/markdown returned text/html; charset=utf-8)\n- [compliance] Refund policy accessible (-4 pts): Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers). (observed: Missing /refund or /refund-policy page)\n- [compliance] Contact email or page visible (-3 pts): Add a visible support email or /contact link in your footer. (observed: No mailto:, contact link, or support email detected)\n- [performance] Lean HTML payload (-3 pts): Keep initial HTML under 150 KB by deferring large inline payloads. (observed: HTML size: 1869.9 KB)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://posthog.com/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "GitHub",
    "url": "https://github.com",
    "final_url": "https://github.com/",
    "category": "dev-infra",
    "handle": "@github",
    "checked_at": "2026-12-25T08:18:29.911Z",
    "score": 81,
    "grade": "B",
    "category_scores": {
      "security": {
        "earned": 20,
        "possible": 20
      },
      "seo": {
        "earned": 17,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 15,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 12,
        "possible": 15
      },
      "performance": {
        "earned": 7,
        "possible": 10
      }
    },
    "passed_count": 18,
    "total_checks": 23,
    "has_llms_txt": true,
    "has_markdown": false,
    "has_jsonld": false,
    "allows_ai_bots": true,
    "has_refund": true,
    "has_sec_headers": true,
    "failing_checks": [
      {
        "id": "seo.sitemap",
        "title": "sitemap.xml reachable",
        "category": "seo",
        "weight": 3,
        "evidence": "sitemap.xml missing or invalid XML",
        "fix": "Serve a valid /sitemap.xml listing all public routes."
      },
      {
        "id": "ai.json_ld",
        "title": "Structured JSON-LD present",
        "category": "ai_discovery",
        "weight": 5,
        "evidence": "No JSON-LD structured data found",
        "fix": "Embed Organization / SoftwareApplication JSON-LD in the homepage <head>."
      },
      {
        "id": "ai.markdown_negotiation",
        "title": "Markdown content negotiation",
        "category": "ai_discovery",
        "weight": 5,
        "evidence": "Accept: text/markdown returned text/html; charset=utf-8",
        "fix": "Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs."
      },
      {
        "id": "comp.contact",
        "title": "Contact email or page visible",
        "category": "compliance",
        "weight": 3,
        "evidence": "No mailto:, contact link, or support email detected",
        "fix": "Add a visible support email or /contact link in your footer."
      },
      {
        "id": "perf.html_size",
        "title": "Lean HTML payload",
        "category": "performance",
        "weight": 3,
        "evidence": "HTML size: 520.2 KB",
        "fix": "Keep initial HTML under 150 KB by deferring large inline payloads."
      }
    ],
    "fix_prompt": "Fix the following 5 failing launch & AI-readiness checks on https://github.com/ (current score: 81/100, Grade B):\n\n- [seo] sitemap.xml reachable (-3 pts): Serve a valid /sitemap.xml listing all public routes. (observed: sitemap.xml missing or invalid XML)\n- [ai_discovery] Structured JSON-LD present (-5 pts): Embed Organization / SoftwareApplication JSON-LD in the homepage <head>. (observed: No JSON-LD structured data found)\n- [ai_discovery] Markdown content negotiation (-5 pts): Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs. (observed: Accept: text/markdown returned text/html; charset=utf-8)\n- [compliance] Contact email or page visible (-3 pts): Add a visible support email or /contact link in your footer. (observed: No mailto:, contact link, or support email detected)\n- [performance] Lean HTML payload (-3 pts): Keep initial HTML under 150 KB by deferring large inline payloads. (observed: HTML size: 520.2 KB)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://github.com/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "Anthropic",
    "url": "https://www.anthropic.com",
    "final_url": "https://www.anthropic.com/",
    "category": "ai-tools",
    "handle": "@AnthropicAI",
    "checked_at": "2026-12-25T05:59:19.435Z",
    "score": 81,
    "grade": "B",
    "category_scores": {
      "security": {
        "earned": 20,
        "possible": 20
      },
      "seo": {
        "earned": 20,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 12,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 11,
        "possible": 15
      },
      "performance": {
        "earned": 8,
        "possible": 10
      }
    },
    "passed_count": 19,
    "total_checks": 23,
    "has_llms_txt": false,
    "has_markdown": false,
    "has_jsonld": true,
    "allows_ai_bots": true,
    "has_refund": false,
    "has_sec_headers": true,
    "failing_checks": [
      {
        "id": "ai.llms_txt",
        "title": "llms.txt published",
        "category": "ai_discovery",
        "weight": 8,
        "evidence": "Missing or malformed /llms.txt",
        "fix": "Publish /llms.txt starting with \"# Brand\" followed by a blockquote summary and H2 link sections."
      },
      {
        "id": "ai.markdown_negotiation",
        "title": "Markdown content negotiation",
        "category": "ai_discovery",
        "weight": 5,
        "evidence": "Accept: text/markdown returned text/html; charset=utf-8",
        "fix": "Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs."
      },
      {
        "id": "comp.refund",
        "title": "Refund policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /refund or /refund-policy page",
        "fix": "Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers)."
      },
      {
        "id": "perf.html_size",
        "title": "Lean HTML payload",
        "category": "performance",
        "weight": 3,
        "evidence": "HTML size: 178.0 KB",
        "fix": "Keep initial HTML under 150 KB by deferring large inline payloads."
      }
    ],
    "fix_prompt": "Fix the following 4 failing launch & AI-readiness checks on https://www.anthropic.com/ (current score: 81/100, Grade B):\n\n- [ai_discovery] llms.txt published (-8 pts): Publish /llms.txt starting with \"# Brand\" followed by a blockquote summary and H2 link sections. (observed: Missing or malformed /llms.txt)\n- [ai_discovery] Markdown content negotiation (-5 pts): Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs. (observed: Accept: text/markdown returned text/html; charset=utf-8)\n- [compliance] Refund policy accessible (-4 pts): Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers). (observed: Missing /refund or /refund-policy page)\n- [performance] Lean HTML payload (-2 pts): Keep initial HTML under 150 KB by deferring large inline payloads. (observed: HTML size: 178.0 KB)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://www.anthropic.com/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "Zed",
    "url": "https://zed.dev",
    "final_url": "https://zed.dev/",
    "category": "ai-tools",
    "handle": "@zeddotdev",
    "checked_at": "2026-12-25T08:18:30.434Z",
    "score": 80,
    "grade": "B",
    "category_scores": {
      "security": {
        "earned": 20,
        "possible": 20
      },
      "seo": {
        "earned": 17,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 15,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 11,
        "possible": 15
      },
      "performance": {
        "earned": 7,
        "possible": 10
      }
    },
    "passed_count": 18,
    "total_checks": 23,
    "has_llms_txt": true,
    "has_markdown": false,
    "has_jsonld": false,
    "allows_ai_bots": true,
    "has_refund": false,
    "has_sec_headers": true,
    "failing_checks": [
      {
        "id": "seo.canonical",
        "title": "Canonical URL set",
        "category": "seo",
        "weight": 3,
        "evidence": "Missing canonical link tag",
        "fix": "Add <link rel=\"canonical\" href=\"https://yourdomain.com/\"> in <head>."
      },
      {
        "id": "ai.json_ld",
        "title": "Structured JSON-LD present",
        "category": "ai_discovery",
        "weight": 5,
        "evidence": "No JSON-LD structured data found",
        "fix": "Embed Organization / SoftwareApplication JSON-LD in the homepage <head>."
      },
      {
        "id": "ai.markdown_negotiation",
        "title": "Markdown content negotiation",
        "category": "ai_discovery",
        "weight": 5,
        "evidence": "Accept: text/markdown returned text/html; charset=utf-8",
        "fix": "Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs."
      },
      {
        "id": "comp.refund",
        "title": "Refund policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /refund or /refund-policy page",
        "fix": "Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers)."
      },
      {
        "id": "perf.html_size",
        "title": "Lean HTML payload",
        "category": "performance",
        "weight": 3,
        "evidence": "HTML size: 2102.5 KB",
        "fix": "Keep initial HTML under 150 KB by deferring large inline payloads."
      }
    ],
    "fix_prompt": "Fix the following 5 failing launch & AI-readiness checks on https://zed.dev/ (current score: 80/100, Grade B):\n\n- [seo] Canonical URL set (-3 pts): Add <link rel=\"canonical\" href=\"https://yourdomain.com/\"> in <head>. (observed: Missing canonical link tag)\n- [ai_discovery] Structured JSON-LD present (-5 pts): Embed Organization / SoftwareApplication JSON-LD in the homepage <head>. (observed: No JSON-LD structured data found)\n- [ai_discovery] Markdown content negotiation (-5 pts): Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs. (observed: Accept: text/markdown returned text/html; charset=utf-8)\n- [compliance] Refund policy accessible (-4 pts): Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers). (observed: Missing /refund or /refund-policy page)\n- [performance] Lean HTML payload (-3 pts): Keep initial HTML under 150 KB by deferring large inline payloads. (observed: HTML size: 2102.5 KB)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://zed.dev/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "Helicone",
    "url": "https://www.helicone.ai",
    "final_url": "https://www.helicone.ai/",
    "category": "ai-tools",
    "handle": "@helicone_ai",
    "checked_at": "2026-12-25T08:18:26.863Z",
    "score": 79,
    "grade": "C",
    "category_scores": {
      "security": {
        "earned": 16,
        "possible": 20
      },
      "seo": {
        "earned": 17,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 15,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 11,
        "possible": 15
      },
      "performance": {
        "earned": 10,
        "possible": 10
      }
    },
    "passed_count": 18,
    "total_checks": 23,
    "has_llms_txt": true,
    "has_markdown": false,
    "has_jsonld": false,
    "allows_ai_bots": true,
    "has_refund": false,
    "has_sec_headers": false,
    "failing_checks": [
      {
        "id": "sec.headers",
        "title": "Security headers configured",
        "category": "security",
        "weight": 4,
        "evidence": "Found 0/3 (x-content-type-options, content-security-policy, x-frame-options)",
        "fix": "Configure X-Content-Type-Options: nosniff, X-Frame-Options: DENY, and a Content-Security-Policy header."
      },
      {
        "id": "seo.canonical",
        "title": "Canonical URL set",
        "category": "seo",
        "weight": 3,
        "evidence": "Missing canonical link tag",
        "fix": "Add <link rel=\"canonical\" href=\"https://yourdomain.com/\"> in <head>."
      },
      {
        "id": "ai.json_ld",
        "title": "Structured JSON-LD present",
        "category": "ai_discovery",
        "weight": 5,
        "evidence": "No JSON-LD structured data found",
        "fix": "Embed Organization / SoftwareApplication JSON-LD in the homepage <head>."
      },
      {
        "id": "ai.markdown_negotiation",
        "title": "Markdown content negotiation",
        "category": "ai_discovery",
        "weight": 5,
        "evidence": "Accept: text/markdown returned text/html; charset=utf-8",
        "fix": "Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs."
      },
      {
        "id": "comp.refund",
        "title": "Refund policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /refund or /refund-policy page",
        "fix": "Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers)."
      }
    ],
    "fix_prompt": "Fix the following 5 failing launch & AI-readiness checks on https://www.helicone.ai/ (current score: 79/100, Grade C):\n\n- [security] Security headers configured (-4 pts): Configure X-Content-Type-Options: nosniff, X-Frame-Options: DENY, and a Content-Security-Policy header. (observed: Found 0/3 (x-content-type-options, content-security-policy, x-frame-options))\n- [seo] Canonical URL set (-3 pts): Add <link rel=\"canonical\" href=\"https://yourdomain.com/\"> in <head>. (observed: Missing canonical link tag)\n- [ai_discovery] Structured JSON-LD present (-5 pts): Embed Organization / SoftwareApplication JSON-LD in the homepage <head>. (observed: No JSON-LD structured data found)\n- [ai_discovery] Markdown content negotiation (-5 pts): Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs. (observed: Accept: text/markdown returned text/html; charset=utf-8)\n- [compliance] Refund policy accessible (-4 pts): Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers). (observed: Missing /refund or /refund-policy page)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://www.helicone.ai/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "ShipAny",
    "url": "https://shipany.ai",
    "final_url": "https://shipany.ai/",
    "category": "boilerplates",
    "handle": "@shipany_ai",
    "checked_at": "2026-12-25T05:59:20.026Z",
    "score": 78,
    "grade": "C",
    "category_scores": {
      "security": {
        "earned": 12,
        "possible": 20
      },
      "seo": {
        "earned": 20,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 20,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 11,
        "possible": 15
      },
      "performance": {
        "earned": 5,
        "possible": 10
      }
    },
    "passed_count": 18,
    "total_checks": 23,
    "has_llms_txt": true,
    "has_markdown": false,
    "has_jsonld": true,
    "allows_ai_bots": true,
    "has_refund": true,
    "has_sec_headers": false,
    "failing_checks": [
      {
        "id": "sec.hsts",
        "title": "HSTS header present",
        "category": "security",
        "weight": 4,
        "evidence": "Missing strict-transport-security header",
        "fix": "Add Strict-Transport-Security: max-age=31536000; includeSubDomains."
      },
      {
        "id": "sec.headers",
        "title": "Security headers configured",
        "category": "security",
        "weight": 4,
        "evidence": "Found 0/3 (x-content-type-options, content-security-policy, x-frame-options)",
        "fix": "Configure X-Content-Type-Options: nosniff, X-Frame-Options: DENY, and a Content-Security-Policy header."
      },
      {
        "id": "ai.markdown_negotiation",
        "title": "Markdown content negotiation",
        "category": "ai_discovery",
        "weight": 5,
        "evidence": "Accept: text/markdown returned application/json",
        "fix": "Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs."
      },
      {
        "id": "comp.terms",
        "title": "Terms of service accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Link found but terms page returned non-200",
        "fix": "Publish an accessible /terms (or /tos) page covering acceptable use and liability."
      },
      {
        "id": "perf.ttfb",
        "title": "Fast initial TTFB",
        "category": "performance",
        "weight": 5,
        "evidence": "TTFB: 2065 ms",
        "fix": "Cache static pages at the CDN edge to keep TTFB under 800ms."
      }
    ],
    "fix_prompt": "Fix the following 5 failing launch & AI-readiness checks on https://shipany.ai/ (current score: 78/100, Grade C):\n\n- [security] HSTS header present (-4 pts): Add Strict-Transport-Security: max-age=31536000; includeSubDomains. (observed: Missing strict-transport-security header)\n- [security] Security headers configured (-4 pts): Configure X-Content-Type-Options: nosniff, X-Frame-Options: DENY, and a Content-Security-Policy header. (observed: Found 0/3 (x-content-type-options, content-security-policy, x-frame-options))\n- [ai_discovery] Markdown content negotiation (-5 pts): Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs. (observed: Accept: text/markdown returned application/json)\n- [compliance] Terms of service accessible (-4 pts): Publish an accessible /terms (or /tos) page covering acceptable use and liability. (observed: Link found but terms page returned non-200)\n- [performance] Fast initial TTFB (-5 pts): Cache static pages at the CDN edge to keep TTFB under 800ms. (observed: TTFB: 2065 ms)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://shipany.ai/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "Hugging Face",
    "url": "https://huggingface.co",
    "final_url": "https://huggingface.co/",
    "category": "ai-tools",
    "handle": "@huggingface",
    "checked_at": "2026-12-25T08:18:27.424Z",
    "score": 78,
    "grade": "C",
    "category_scores": {
      "security": {
        "earned": 18,
        "possible": 20
      },
      "seo": {
        "earned": 20,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 7,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 15,
        "possible": 15
      },
      "performance": {
        "earned": 8,
        "possible": 10
      }
    },
    "passed_count": 18,
    "total_checks": 23,
    "has_llms_txt": false,
    "has_markdown": false,
    "has_jsonld": false,
    "allows_ai_bots": true,
    "has_refund": true,
    "has_sec_headers": false,
    "failing_checks": [
      {
        "id": "sec.headers",
        "title": "Security headers configured",
        "category": "security",
        "weight": 4,
        "evidence": "Found 1/3 (x-content-type-options, content-security-policy, x-frame-options)",
        "fix": "Configure X-Content-Type-Options: nosniff, X-Frame-Options: DENY, and a Content-Security-Policy header."
      },
      {
        "id": "ai.llms_txt",
        "title": "llms.txt published",
        "category": "ai_discovery",
        "weight": 8,
        "evidence": "Missing or malformed /llms.txt",
        "fix": "Publish /llms.txt starting with \"# Brand\" followed by a blockquote summary and H2 link sections."
      },
      {
        "id": "ai.json_ld",
        "title": "Structured JSON-LD present",
        "category": "ai_discovery",
        "weight": 5,
        "evidence": "No JSON-LD structured data found",
        "fix": "Embed Organization / SoftwareApplication JSON-LD in the homepage <head>."
      },
      {
        "id": "ai.markdown_negotiation",
        "title": "Markdown content negotiation",
        "category": "ai_discovery",
        "weight": 5,
        "evidence": "Accept: text/markdown returned text/html; charset=utf-8",
        "fix": "Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs."
      },
      {
        "id": "perf.html_size",
        "title": "Lean HTML payload",
        "category": "performance",
        "weight": 3,
        "evidence": "HTML size: 177.4 KB",
        "fix": "Keep initial HTML under 150 KB by deferring large inline payloads."
      }
    ],
    "fix_prompt": "Fix the following 5 failing launch & AI-readiness checks on https://huggingface.co/ (current score: 78/100, Grade C):\n\n- [security] Security headers configured (-2 pts): Configure X-Content-Type-Options: nosniff, X-Frame-Options: DENY, and a Content-Security-Policy header. (observed: Found 1/3 (x-content-type-options, content-security-policy, x-frame-options))\n- [ai_discovery] llms.txt published (-8 pts): Publish /llms.txt starting with \"# Brand\" followed by a blockquote summary and H2 link sections. (observed: Missing or malformed /llms.txt)\n- [ai_discovery] Structured JSON-LD present (-5 pts): Embed Organization / SoftwareApplication JSON-LD in the homepage <head>. (observed: No JSON-LD structured data found)\n- [ai_discovery] Markdown content negotiation (-5 pts): Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs. (observed: Accept: text/markdown returned text/html; charset=utf-8)\n- [performance] Lean HTML payload (-2 pts): Keep initial HTML under 150 KB by deferring large inline payloads. (observed: HTML size: 177.4 KB)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://huggingface.co/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "ShipFast",
    "url": "https://shipfa.st",
    "final_url": "https://shipfa.st/",
    "category": "boilerplates",
    "handle": "@marc_louvion",
    "checked_at": "2026-12-25T05:59:15.928Z",
    "score": 77,
    "grade": "C",
    "category_scores": {
      "security": {
        "earned": 16,
        "possible": 20
      },
      "seo": {
        "earned": 20,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 12,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 11,
        "possible": 15
      },
      "performance": {
        "earned": 8,
        "possible": 10
      }
    },
    "passed_count": 18,
    "total_checks": 23,
    "has_llms_txt": false,
    "has_markdown": false,
    "has_jsonld": true,
    "allows_ai_bots": true,
    "has_refund": false,
    "has_sec_headers": false,
    "failing_checks": [
      {
        "id": "sec.headers",
        "title": "Security headers configured",
        "category": "security",
        "weight": 4,
        "evidence": "Found 0/3 (x-content-type-options, content-security-policy, x-frame-options)",
        "fix": "Configure X-Content-Type-Options: nosniff, X-Frame-Options: DENY, and a Content-Security-Policy header."
      },
      {
        "id": "ai.llms_txt",
        "title": "llms.txt published",
        "category": "ai_discovery",
        "weight": 8,
        "evidence": "Missing or malformed /llms.txt",
        "fix": "Publish /llms.txt starting with \"# Brand\" followed by a blockquote summary and H2 link sections."
      },
      {
        "id": "ai.markdown_negotiation",
        "title": "Markdown content negotiation",
        "category": "ai_discovery",
        "weight": 5,
        "evidence": "Accept: text/markdown returned text/html; charset=utf-8",
        "fix": "Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs."
      },
      {
        "id": "comp.refund",
        "title": "Refund policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /refund or /refund-policy page",
        "fix": "Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers)."
      },
      {
        "id": "perf.html_size",
        "title": "Lean HTML payload",
        "category": "performance",
        "weight": 3,
        "evidence": "HTML size: 209.7 KB",
        "fix": "Keep initial HTML under 150 KB by deferring large inline payloads."
      }
    ],
    "fix_prompt": "Fix the following 5 failing launch & AI-readiness checks on https://shipfa.st/ (current score: 77/100, Grade C):\n\n- [security] Security headers configured (-4 pts): Configure X-Content-Type-Options: nosniff, X-Frame-Options: DENY, and a Content-Security-Policy header. (observed: Found 0/3 (x-content-type-options, content-security-policy, x-frame-options))\n- [ai_discovery] llms.txt published (-8 pts): Publish /llms.txt starting with \"# Brand\" followed by a blockquote summary and H2 link sections. (observed: Missing or malformed /llms.txt)\n- [ai_discovery] Markdown content negotiation (-5 pts): Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs. (observed: Accept: text/markdown returned text/html; charset=utf-8)\n- [compliance] Refund policy accessible (-4 pts): Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers). (observed: Missing /refund or /refund-policy page)\n- [performance] Lean HTML payload (-2 pts): Keep initial HTML under 150 KB by deferring large inline payloads. (observed: HTML size: 209.7 KB)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://shipfa.st/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "supastarter",
    "url": "https://supastarter.dev",
    "final_url": "https://supastarter.dev/",
    "category": "boilerplates",
    "handle": "@supastarter",
    "checked_at": "2026-12-25T05:59:14.155Z",
    "score": 76,
    "grade": "C",
    "category_scores": {
      "security": {
        "earned": 16,
        "possible": 20
      },
      "seo": {
        "earned": 20,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 20,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 3,
        "possible": 15
      },
      "performance": {
        "earned": 7,
        "possible": 10
      }
    },
    "passed_count": 17,
    "total_checks": 23,
    "has_llms_txt": true,
    "has_markdown": false,
    "has_jsonld": true,
    "allows_ai_bots": true,
    "has_refund": false,
    "has_sec_headers": false,
    "failing_checks": [
      {
        "id": "sec.headers",
        "title": "Security headers configured",
        "category": "security",
        "weight": 4,
        "evidence": "Found 0/3 (x-content-type-options, content-security-policy, x-frame-options)",
        "fix": "Configure X-Content-Type-Options: nosniff, X-Frame-Options: DENY, and a Content-Security-Policy header."
      },
      {
        "id": "ai.markdown_negotiation",
        "title": "Markdown content negotiation",
        "category": "ai_discovery",
        "weight": 5,
        "evidence": "Accept: text/markdown returned text/html; charset=utf-8",
        "fix": "Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs."
      },
      {
        "id": "comp.privacy",
        "title": "Privacy policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Link found but privacy page returned non-200",
        "fix": "Publish an accessible /privacy (or /privacy-policy) page before applying for Paddle/Stripe approval."
      },
      {
        "id": "comp.terms",
        "title": "Terms of service accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Link found but terms page returned non-200",
        "fix": "Publish an accessible /terms (or /tos) page covering acceptable use and liability."
      },
      {
        "id": "comp.refund",
        "title": "Refund policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /refund or /refund-policy page",
        "fix": "Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers)."
      },
      {
        "id": "perf.html_size",
        "title": "Lean HTML payload",
        "category": "performance",
        "weight": 3,
        "evidence": "HTML size: 869.0 KB",
        "fix": "Keep initial HTML under 150 KB by deferring large inline payloads."
      }
    ],
    "fix_prompt": "Fix the following 6 failing launch & AI-readiness checks on https://supastarter.dev/ (current score: 76/100, Grade C):\n\n- [security] Security headers configured (-4 pts): Configure X-Content-Type-Options: nosniff, X-Frame-Options: DENY, and a Content-Security-Policy header. (observed: Found 0/3 (x-content-type-options, content-security-policy, x-frame-options))\n- [ai_discovery] Markdown content negotiation (-5 pts): Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs. (observed: Accept: text/markdown returned text/html; charset=utf-8)\n- [compliance] Privacy policy accessible (-4 pts): Publish an accessible /privacy (or /privacy-policy) page before applying for Paddle/Stripe approval. (observed: Link found but privacy page returned non-200)\n- [compliance] Terms of service accessible (-4 pts): Publish an accessible /terms (or /tos) page covering acceptable use and liability. (observed: Link found but terms page returned non-200)\n- [compliance] Refund policy accessible (-4 pts): Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers). (observed: Missing /refund or /refund-policy page)\n- [performance] Lean HTML payload (-3 pts): Keep initial HTML under 150 KB by deferring large inline payloads. (observed: HTML size: 869.0 KB)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://supastarter.dev/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "Next.js",
    "url": "https://nextjs.org",
    "final_url": "https://nextjs.org/",
    "category": "dev-infra",
    "handle": "@nextjs",
    "checked_at": "2026-12-25T08:18:30.146Z",
    "score": 76,
    "grade": "C",
    "category_scores": {
      "security": {
        "earned": 20,
        "possible": 20
      },
      "seo": {
        "earned": 17,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 18,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 3,
        "possible": 15
      },
      "performance": {
        "earned": 8,
        "possible": 10
      }
    },
    "passed_count": 17,
    "total_checks": 23,
    "has_llms_txt": true,
    "has_markdown": true,
    "has_jsonld": true,
    "allows_ai_bots": false,
    "has_refund": false,
    "has_sec_headers": true,
    "failing_checks": [
      {
        "id": "seo.robots",
        "title": "robots.txt reachable",
        "category": "seo",
        "weight": 3,
        "evidence": "robots.txt missing or unreachable",
        "fix": "Serve /robots.txt allowing crawlers and referencing your sitemap."
      },
      {
        "id": "ai.crawlers",
        "title": "AI search crawlers allowed",
        "category": "ai_discovery",
        "weight": 7,
        "evidence": "robots.txt unavailable",
        "fix": "Allow GPTBot, ClaudeBot, PerplexityBot, Google-Extended, and OAI-SearchBot in /robots.txt."
      },
      {
        "id": "comp.privacy",
        "title": "Privacy policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Link found but privacy page returned non-200",
        "fix": "Publish an accessible /privacy (or /privacy-policy) page before applying for Paddle/Stripe approval."
      },
      {
        "id": "comp.terms",
        "title": "Terms of service accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /terms or /tos page",
        "fix": "Publish an accessible /terms (or /tos) page covering acceptable use and liability."
      },
      {
        "id": "comp.refund",
        "title": "Refund policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /refund or /refund-policy page",
        "fix": "Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers)."
      },
      {
        "id": "perf.html_size",
        "title": "Lean HTML payload",
        "category": "performance",
        "weight": 3,
        "evidence": "HTML size: 261.6 KB",
        "fix": "Keep initial HTML under 150 KB by deferring large inline payloads."
      }
    ],
    "fix_prompt": "Fix the following 6 failing launch & AI-readiness checks on https://nextjs.org/ (current score: 76/100, Grade C):\n\n- [seo] robots.txt reachable (-3 pts): Serve /robots.txt allowing crawlers and referencing your sitemap. (observed: robots.txt missing or unreachable)\n- [ai_discovery] AI search crawlers allowed (-7 pts): Allow GPTBot, ClaudeBot, PerplexityBot, Google-Extended, and OAI-SearchBot in /robots.txt. (observed: robots.txt unavailable)\n- [compliance] Privacy policy accessible (-4 pts): Publish an accessible /privacy (or /privacy-policy) page before applying for Paddle/Stripe approval. (observed: Link found but privacy page returned non-200)\n- [compliance] Terms of service accessible (-4 pts): Publish an accessible /terms (or /tos) page covering acceptable use and liability. (observed: Missing /terms or /tos page)\n- [compliance] Refund policy accessible (-4 pts): Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers). (observed: Missing /refund or /refund-policy page)\n- [performance] Lean HTML payload (-2 pts): Keep initial HTML under 150 KB by deferring large inline payloads. (observed: HTML size: 261.6 KB)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://nextjs.org/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "Together AI",
    "url": "https://www.together.ai",
    "final_url": "https://www.together.ai/",
    "category": "ai-tools",
    "handle": "@togethercompute",
    "checked_at": "2026-12-25T08:18:28.191Z",
    "score": 76,
    "grade": "C",
    "category_scores": {
      "security": {
        "earned": 16,
        "possible": 20
      },
      "seo": {
        "earned": 20,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 18,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 7,
        "possible": 15
      },
      "performance": {
        "earned": 5,
        "possible": 10
      }
    },
    "passed_count": 17,
    "total_checks": 23,
    "has_llms_txt": true,
    "has_markdown": true,
    "has_jsonld": true,
    "allows_ai_bots": false,
    "has_refund": false,
    "has_sec_headers": true,
    "failing_checks": [
      {
        "id": "sec.hsts",
        "title": "HSTS header present",
        "category": "security",
        "weight": 4,
        "evidence": "Missing strict-transport-security header",
        "fix": "Add Strict-Transport-Security: max-age=31536000; includeSubDomains."
      },
      {
        "id": "ai.crawlers",
        "title": "AI search crawlers allowed",
        "category": "ai_discovery",
        "weight": 7,
        "evidence": "Blocked: Google-Extended",
        "fix": "Allow GPTBot, ClaudeBot, PerplexityBot, Google-Extended, and OAI-SearchBot in /robots.txt."
      },
      {
        "id": "comp.terms",
        "title": "Terms of service accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Link found but terms page returned non-200",
        "fix": "Publish an accessible /terms (or /tos) page covering acceptable use and liability."
      },
      {
        "id": "comp.refund",
        "title": "Refund policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /refund or /refund-policy page",
        "fix": "Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers)."
      },
      {
        "id": "perf.html_size",
        "title": "Lean HTML payload",
        "category": "performance",
        "weight": 3,
        "evidence": "HTML size: 1286.1 KB",
        "fix": "Keep initial HTML under 150 KB by deferring large inline payloads."
      },
      {
        "id": "perf.blocking_scripts",
        "title": "No render-blocking head scripts",
        "category": "performance",
        "weight": 2,
        "evidence": "2 blocking <script src> tag(s) in <head>",
        "fix": "Add defer/async or move scripts to the bottom of the document."
      }
    ],
    "fix_prompt": "Fix the following 6 failing launch & AI-readiness checks on https://www.together.ai/ (current score: 76/100, Grade C):\n\n- [security] HSTS header present (-4 pts): Add Strict-Transport-Security: max-age=31536000; includeSubDomains. (observed: Missing strict-transport-security header)\n- [ai_discovery] AI search crawlers allowed (-7 pts): Allow GPTBot, ClaudeBot, PerplexityBot, Google-Extended, and OAI-SearchBot in /robots.txt. (observed: Blocked: Google-Extended)\n- [compliance] Terms of service accessible (-4 pts): Publish an accessible /terms (or /tos) page covering acceptable use and liability. (observed: Link found but terms page returned non-200)\n- [compliance] Refund policy accessible (-4 pts): Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers). (observed: Missing /refund or /refund-policy page)\n- [performance] Lean HTML payload (-3 pts): Keep initial HTML under 150 KB by deferring large inline payloads. (observed: HTML size: 1286.1 KB)\n- [performance] No render-blocking head scripts (-2 pts): Add defer/async or move scripts to the bottom of the document. (observed: 2 blocking <script src> tag(s) in <head>)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://www.together.ai/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "Next.js Templates",
    "url": "https://nextjstemplates.com",
    "final_url": "https://nextjstemplates.com/",
    "category": "boilerplates",
    "handle": "",
    "checked_at": "2026-12-25T05:59:17.477Z",
    "score": 76,
    "grade": "C",
    "category_scores": {
      "security": {
        "earned": 20,
        "possible": 20
      },
      "seo": {
        "earned": 20,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 7,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 12,
        "possible": 15
      },
      "performance": {
        "earned": 7,
        "possible": 10
      }
    },
    "passed_count": 18,
    "total_checks": 23,
    "has_llms_txt": false,
    "has_markdown": false,
    "has_jsonld": false,
    "allows_ai_bots": true,
    "has_refund": true,
    "has_sec_headers": true,
    "failing_checks": [
      {
        "id": "ai.llms_txt",
        "title": "llms.txt published",
        "category": "ai_discovery",
        "weight": 8,
        "evidence": "Missing or malformed /llms.txt",
        "fix": "Publish /llms.txt starting with \"# Brand\" followed by a blockquote summary and H2 link sections."
      },
      {
        "id": "ai.json_ld",
        "title": "Structured JSON-LD present",
        "category": "ai_discovery",
        "weight": 5,
        "evidence": "No JSON-LD structured data found",
        "fix": "Embed Organization / SoftwareApplication JSON-LD in the homepage <head>."
      },
      {
        "id": "ai.markdown_negotiation",
        "title": "Markdown content negotiation",
        "category": "ai_discovery",
        "weight": 5,
        "evidence": "Accept: text/markdown returned text/html; charset=utf-8",
        "fix": "Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs."
      },
      {
        "id": "comp.contact",
        "title": "Contact email or page visible",
        "category": "compliance",
        "weight": 3,
        "evidence": "No mailto:, contact link, or support email detected",
        "fix": "Add a visible support email or /contact link in your footer."
      },
      {
        "id": "perf.html_size",
        "title": "Lean HTML payload",
        "category": "performance",
        "weight": 3,
        "evidence": "HTML size: 2218.4 KB",
        "fix": "Keep initial HTML under 150 KB by deferring large inline payloads."
      }
    ],
    "fix_prompt": "Fix the following 5 failing launch & AI-readiness checks on https://nextjstemplates.com/ (current score: 76/100, Grade C):\n\n- [ai_discovery] llms.txt published (-8 pts): Publish /llms.txt starting with \"# Brand\" followed by a blockquote summary and H2 link sections. (observed: Missing or malformed /llms.txt)\n- [ai_discovery] Structured JSON-LD present (-5 pts): Embed Organization / SoftwareApplication JSON-LD in the homepage <head>. (observed: No JSON-LD structured data found)\n- [ai_discovery] Markdown content negotiation (-5 pts): Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs. (observed: Accept: text/markdown returned text/html; charset=utf-8)\n- [compliance] Contact email or page visible (-3 pts): Add a visible support email or /contact link in your footer. (observed: No mailto:, contact link, or support email detected)\n- [performance] Lean HTML payload (-3 pts): Keep initial HTML under 150 KB by deferring large inline payloads. (observed: HTML size: 2218.4 KB)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://nextjstemplates.com/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "shadcn/ui",
    "url": "https://ui.shadcn.com",
    "final_url": "https://ui.shadcn.com/",
    "category": "ai-tools",
    "handle": "@shadcn",
    "checked_at": "2026-12-25T08:18:29.550Z",
    "score": 73,
    "grade": "C",
    "category_scores": {
      "security": {
        "earned": 16,
        "possible": 20
      },
      "seo": {
        "earned": 20,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 20,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 0,
        "possible": 15
      },
      "performance": {
        "earned": 7,
        "possible": 10
      }
    },
    "passed_count": 16,
    "total_checks": 23,
    "has_llms_txt": true,
    "has_markdown": false,
    "has_jsonld": true,
    "allows_ai_bots": true,
    "has_refund": false,
    "has_sec_headers": false,
    "failing_checks": [
      {
        "id": "sec.headers",
        "title": "Security headers configured",
        "category": "security",
        "weight": 4,
        "evidence": "Found 0/3 (x-content-type-options, content-security-policy, x-frame-options)",
        "fix": "Configure X-Content-Type-Options: nosniff, X-Frame-Options: DENY, and a Content-Security-Policy header."
      },
      {
        "id": "ai.markdown_negotiation",
        "title": "Markdown content negotiation",
        "category": "ai_discovery",
        "weight": 5,
        "evidence": "Accept: text/markdown returned text/html; charset=utf-8",
        "fix": "Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs."
      },
      {
        "id": "comp.privacy",
        "title": "Privacy policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /privacy or /privacy-policy page",
        "fix": "Publish an accessible /privacy (or /privacy-policy) page before applying for Paddle/Stripe approval."
      },
      {
        "id": "comp.terms",
        "title": "Terms of service accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /terms or /tos page",
        "fix": "Publish an accessible /terms (or /tos) page covering acceptable use and liability."
      },
      {
        "id": "comp.refund",
        "title": "Refund policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /refund or /refund-policy page",
        "fix": "Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers)."
      },
      {
        "id": "comp.contact",
        "title": "Contact email or page visible",
        "category": "compliance",
        "weight": 3,
        "evidence": "No mailto:, contact link, or support email detected",
        "fix": "Add a visible support email or /contact link in your footer."
      },
      {
        "id": "perf.html_size",
        "title": "Lean HTML payload",
        "category": "performance",
        "weight": 3,
        "evidence": "HTML size: 703.6 KB",
        "fix": "Keep initial HTML under 150 KB by deferring large inline payloads."
      }
    ],
    "fix_prompt": "Fix the following 7 failing launch & AI-readiness checks on https://ui.shadcn.com/ (current score: 73/100, Grade C):\n\n- [security] Security headers configured (-4 pts): Configure X-Content-Type-Options: nosniff, X-Frame-Options: DENY, and a Content-Security-Policy header. (observed: Found 0/3 (x-content-type-options, content-security-policy, x-frame-options))\n- [ai_discovery] Markdown content negotiation (-5 pts): Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs. (observed: Accept: text/markdown returned text/html; charset=utf-8)\n- [compliance] Privacy policy accessible (-4 pts): Publish an accessible /privacy (or /privacy-policy) page before applying for Paddle/Stripe approval. (observed: Missing /privacy or /privacy-policy page)\n- [compliance] Terms of service accessible (-4 pts): Publish an accessible /terms (or /tos) page covering acceptable use and liability. (observed: Missing /terms or /tos page)\n- [compliance] Refund policy accessible (-4 pts): Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers). (observed: Missing /refund or /refund-policy page)\n- [compliance] Contact email or page visible (-3 pts): Add a visible support email or /contact link in your footer. (observed: No mailto:, contact link, or support email detected)\n- [performance] Lean HTML payload (-3 pts): Keep initial HTML under 150 KB by deferring large inline payloads. (observed: HTML size: 703.6 KB)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://ui.shadcn.com/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "Lemon Squeezy",
    "url": "https://www.lemonsqueezy.com",
    "final_url": "https://www.lemonsqueezy.com/",
    "category": "dev-infra",
    "handle": "@lmsqueezy",
    "checked_at": "2026-12-25T05:59:23.431Z",
    "score": 73,
    "grade": "C",
    "category_scores": {
      "security": {
        "earned": 20,
        "possible": 20
      },
      "seo": {
        "earned": 20,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 7,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 8,
        "possible": 15
      },
      "performance": {
        "earned": 8,
        "possible": 10
      }
    },
    "passed_count": 17,
    "total_checks": 23,
    "has_llms_txt": false,
    "has_markdown": false,
    "has_jsonld": false,
    "allows_ai_bots": true,
    "has_refund": false,
    "has_sec_headers": true,
    "failing_checks": [
      {
        "id": "ai.llms_txt",
        "title": "llms.txt published",
        "category": "ai_discovery",
        "weight": 8,
        "evidence": "Missing or malformed /llms.txt",
        "fix": "Publish /llms.txt starting with \"# Brand\" followed by a blockquote summary and H2 link sections."
      },
      {
        "id": "ai.json_ld",
        "title": "Structured JSON-LD present",
        "category": "ai_discovery",
        "weight": 5,
        "evidence": "No JSON-LD structured data found",
        "fix": "Embed Organization / SoftwareApplication JSON-LD in the homepage <head>."
      },
      {
        "id": "ai.markdown_negotiation",
        "title": "Markdown content negotiation",
        "category": "ai_discovery",
        "weight": 5,
        "evidence": "Accept: text/markdown returned text/html; charset=utf-8",
        "fix": "Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs."
      },
      {
        "id": "comp.refund",
        "title": "Refund policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /refund or /refund-policy page",
        "fix": "Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers)."
      },
      {
        "id": "comp.contact",
        "title": "Contact email or page visible",
        "category": "compliance",
        "weight": 3,
        "evidence": "No mailto:, contact link, or support email detected",
        "fix": "Add a visible support email or /contact link in your footer."
      },
      {
        "id": "perf.blocking_scripts",
        "title": "No render-blocking head scripts",
        "category": "performance",
        "weight": 2,
        "evidence": "1 blocking <script src> tag(s) in <head>",
        "fix": "Add defer/async or move scripts to the bottom of the document."
      }
    ],
    "fix_prompt": "Fix the following 6 failing launch & AI-readiness checks on https://www.lemonsqueezy.com/ (current score: 73/100, Grade C):\n\n- [ai_discovery] llms.txt published (-8 pts): Publish /llms.txt starting with \"# Brand\" followed by a blockquote summary and H2 link sections. (observed: Missing or malformed /llms.txt)\n- [ai_discovery] Structured JSON-LD present (-5 pts): Embed Organization / SoftwareApplication JSON-LD in the homepage <head>. (observed: No JSON-LD structured data found)\n- [ai_discovery] Markdown content negotiation (-5 pts): Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs. (observed: Accept: text/markdown returned text/html; charset=utf-8)\n- [compliance] Refund policy accessible (-4 pts): Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers). (observed: Missing /refund or /refund-policy page)\n- [compliance] Contact email or page visible (-3 pts): Add a visible support email or /contact link in your footer. (observed: No mailto:, contact link, or support email detected)\n- [performance] No render-blocking head scripts (-2 pts): Add defer/async or move scripts to the bottom of the document. (observed: 1 blocking <script src> tag(s) in <head>)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://www.lemonsqueezy.com/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "Documenso",
    "url": "https://documenso.com",
    "final_url": "https://documenso.com/",
    "category": "dev-infra",
    "handle": "@documenso",
    "checked_at": "2026-12-25T08:18:33.214Z",
    "score": 72,
    "grade": "C",
    "category_scores": {
      "security": {
        "earned": 18,
        "possible": 20
      },
      "seo": {
        "earned": 17,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 12,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 8,
        "possible": 15
      },
      "performance": {
        "earned": 7,
        "possible": 10
      }
    },
    "passed_count": 16,
    "total_checks": 23,
    "has_llms_txt": false,
    "has_markdown": true,
    "has_jsonld": false,
    "allows_ai_bots": true,
    "has_refund": false,
    "has_sec_headers": false,
    "failing_checks": [
      {
        "id": "sec.headers",
        "title": "Security headers configured",
        "category": "security",
        "weight": 4,
        "evidence": "Found 1/3 (x-content-type-options, content-security-policy, x-frame-options)",
        "fix": "Configure X-Content-Type-Options: nosniff, X-Frame-Options: DENY, and a Content-Security-Policy header."
      },
      {
        "id": "seo.h1",
        "title": "Primary H1 heading present",
        "category": "seo",
        "weight": 3,
        "evidence": "Missing <h1>",
        "fix": "Include one clear <h1> describing the product on the homepage."
      },
      {
        "id": "ai.llms_txt",
        "title": "llms.txt published",
        "category": "ai_discovery",
        "weight": 8,
        "evidence": "Missing or malformed /llms.txt",
        "fix": "Publish /llms.txt starting with \"# Brand\" followed by a blockquote summary and H2 link sections."
      },
      {
        "id": "ai.json_ld",
        "title": "Structured JSON-LD present",
        "category": "ai_discovery",
        "weight": 5,
        "evidence": "No JSON-LD structured data found",
        "fix": "Embed Organization / SoftwareApplication JSON-LD in the homepage <head>."
      },
      {
        "id": "comp.refund",
        "title": "Refund policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /refund or /refund-policy page",
        "fix": "Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers)."
      },
      {
        "id": "comp.contact",
        "title": "Contact email or page visible",
        "category": "compliance",
        "weight": 3,
        "evidence": "No mailto:, contact link, or support email detected",
        "fix": "Add a visible support email or /contact link in your footer."
      },
      {
        "id": "perf.html_size",
        "title": "Lean HTML payload",
        "category": "performance",
        "weight": 3,
        "evidence": "HTML size: 1354.8 KB",
        "fix": "Keep initial HTML under 150 KB by deferring large inline payloads."
      }
    ],
    "fix_prompt": "Fix the following 7 failing launch & AI-readiness checks on https://documenso.com/ (current score: 72/100, Grade C):\n\n- [security] Security headers configured (-2 pts): Configure X-Content-Type-Options: nosniff, X-Frame-Options: DENY, and a Content-Security-Policy header. (observed: Found 1/3 (x-content-type-options, content-security-policy, x-frame-options))\n- [seo] Primary H1 heading present (-3 pts): Include one clear <h1> describing the product on the homepage. (observed: Missing <h1>)\n- [ai_discovery] llms.txt published (-8 pts): Publish /llms.txt starting with \"# Brand\" followed by a blockquote summary and H2 link sections. (observed: Missing or malformed /llms.txt)\n- [ai_discovery] Structured JSON-LD present (-5 pts): Embed Organization / SoftwareApplication JSON-LD in the homepage <head>. (observed: No JSON-LD structured data found)\n- [compliance] Refund policy accessible (-4 pts): Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers). (observed: Missing /refund or /refund-policy page)\n- [compliance] Contact email or page visible (-3 pts): Add a visible support email or /contact link in your footer. (observed: No mailto:, contact link, or support email detected)\n- [performance] Lean HTML payload (-3 pts): Keep initial HTML under 150 KB by deferring large inline payloads. (observed: HTML size: 1354.8 KB)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://documenso.com/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "OpenAI",
    "url": "https://openai.com",
    "final_url": "https://openai.com/",
    "category": "ai-tools",
    "handle": "@OpenAI",
    "checked_at": "2026-12-25T05:59:21.023Z",
    "score": 72,
    "grade": "C",
    "category_scores": {
      "security": {
        "earned": 20,
        "possible": 20
      },
      "seo": {
        "earned": 17,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 7,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 11,
        "possible": 15
      },
      "performance": {
        "earned": 7,
        "possible": 10
      }
    },
    "passed_count": 17,
    "total_checks": 23,
    "has_llms_txt": false,
    "has_markdown": false,
    "has_jsonld": false,
    "allows_ai_bots": true,
    "has_refund": false,
    "has_sec_headers": true,
    "failing_checks": [
      {
        "id": "seo.h1",
        "title": "Primary H1 heading present",
        "category": "seo",
        "weight": 3,
        "evidence": "Missing <h1>",
        "fix": "Include one clear <h1> describing the product on the homepage."
      },
      {
        "id": "ai.llms_txt",
        "title": "llms.txt published",
        "category": "ai_discovery",
        "weight": 8,
        "evidence": "Missing or malformed /llms.txt",
        "fix": "Publish /llms.txt starting with \"# Brand\" followed by a blockquote summary and H2 link sections."
      },
      {
        "id": "ai.json_ld",
        "title": "Structured JSON-LD present",
        "category": "ai_discovery",
        "weight": 5,
        "evidence": "No JSON-LD structured data found",
        "fix": "Embed Organization / SoftwareApplication JSON-LD in the homepage <head>."
      },
      {
        "id": "ai.markdown_negotiation",
        "title": "Markdown content negotiation",
        "category": "ai_discovery",
        "weight": 5,
        "evidence": "Accept: text/markdown returned text/html; charset=utf-8",
        "fix": "Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs."
      },
      {
        "id": "comp.refund",
        "title": "Refund policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /refund or /refund-policy page",
        "fix": "Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers)."
      },
      {
        "id": "perf.html_size",
        "title": "Lean HTML payload",
        "category": "performance",
        "weight": 3,
        "evidence": "HTML size: 446.3 KB",
        "fix": "Keep initial HTML under 150 KB by deferring large inline payloads."
      }
    ],
    "fix_prompt": "Fix the following 6 failing launch & AI-readiness checks on https://openai.com/ (current score: 72/100, Grade C):\n\n- [seo] Primary H1 heading present (-3 pts): Include one clear <h1> describing the product on the homepage. (observed: Missing <h1>)\n- [ai_discovery] llms.txt published (-8 pts): Publish /llms.txt starting with \"# Brand\" followed by a blockquote summary and H2 link sections. (observed: Missing or malformed /llms.txt)\n- [ai_discovery] Structured JSON-LD present (-5 pts): Embed Organization / SoftwareApplication JSON-LD in the homepage <head>. (observed: No JSON-LD structured data found)\n- [ai_discovery] Markdown content negotiation (-5 pts): Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs. (observed: Accept: text/markdown returned text/html; charset=utf-8)\n- [compliance] Refund policy accessible (-4 pts): Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers). (observed: Missing /refund or /refund-policy page)\n- [performance] Lean HTML payload (-3 pts): Keep initial HTML under 150 KB by deferring large inline payloads. (observed: HTML size: 446.3 KB)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://openai.com/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "Groq",
    "url": "https://groq.com",
    "final_url": "https://groq.com/",
    "category": "ai-tools",
    "handle": "@GroqInc",
    "checked_at": "2026-12-25T08:18:27.918Z",
    "score": 69,
    "grade": "C",
    "category_scores": {
      "security": {
        "earned": 18,
        "possible": 20
      },
      "seo": {
        "earned": 17,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 7,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 7,
        "possible": 15
      },
      "performance": {
        "earned": 10,
        "possible": 10
      }
    },
    "passed_count": 16,
    "total_checks": 23,
    "has_llms_txt": false,
    "has_markdown": false,
    "has_jsonld": false,
    "allows_ai_bots": true,
    "has_refund": false,
    "has_sec_headers": false,
    "failing_checks": [
      {
        "id": "sec.headers",
        "title": "Security headers configured",
        "category": "security",
        "weight": 4,
        "evidence": "Found 1/3 (x-content-type-options, content-security-policy, x-frame-options)",
        "fix": "Configure X-Content-Type-Options: nosniff, X-Frame-Options: DENY, and a Content-Security-Policy header."
      },
      {
        "id": "seo.canonical",
        "title": "Canonical URL set",
        "category": "seo",
        "weight": 3,
        "evidence": "Missing canonical link tag",
        "fix": "Add <link rel=\"canonical\" href=\"https://yourdomain.com/\"> in <head>."
      },
      {
        "id": "ai.llms_txt",
        "title": "llms.txt published",
        "category": "ai_discovery",
        "weight": 8,
        "evidence": "Missing or malformed /llms.txt",
        "fix": "Publish /llms.txt starting with \"# Brand\" followed by a blockquote summary and H2 link sections."
      },
      {
        "id": "ai.json_ld",
        "title": "Structured JSON-LD present",
        "category": "ai_discovery",
        "weight": 5,
        "evidence": "No JSON-LD structured data found",
        "fix": "Embed Organization / SoftwareApplication JSON-LD in the homepage <head>."
      },
      {
        "id": "ai.markdown_negotiation",
        "title": "Markdown content negotiation",
        "category": "ai_discovery",
        "weight": 5,
        "evidence": "Accept: text/markdown returned text/html; charset=utf-8",
        "fix": "Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs."
      },
      {
        "id": "comp.terms",
        "title": "Terms of service accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /terms or /tos page",
        "fix": "Publish an accessible /terms (or /tos) page covering acceptable use and liability."
      },
      {
        "id": "comp.refund",
        "title": "Refund policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /refund or /refund-policy page",
        "fix": "Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers)."
      }
    ],
    "fix_prompt": "Fix the following 7 failing launch & AI-readiness checks on https://groq.com/ (current score: 69/100, Grade C):\n\n- [security] Security headers configured (-2 pts): Configure X-Content-Type-Options: nosniff, X-Frame-Options: DENY, and a Content-Security-Policy header. (observed: Found 1/3 (x-content-type-options, content-security-policy, x-frame-options))\n- [seo] Canonical URL set (-3 pts): Add <link rel=\"canonical\" href=\"https://yourdomain.com/\"> in <head>. (observed: Missing canonical link tag)\n- [ai_discovery] llms.txt published (-8 pts): Publish /llms.txt starting with \"# Brand\" followed by a blockquote summary and H2 link sections. (observed: Missing or malformed /llms.txt)\n- [ai_discovery] Structured JSON-LD present (-5 pts): Embed Organization / SoftwareApplication JSON-LD in the homepage <head>. (observed: No JSON-LD structured data found)\n- [ai_discovery] Markdown content negotiation (-5 pts): Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs. (observed: Accept: text/markdown returned text/html; charset=utf-8)\n- [compliance] Terms of service accessible (-4 pts): Publish an accessible /terms (or /tos) page covering acceptable use and liability. (observed: Missing /terms or /tos page)\n- [compliance] Refund policy accessible (-4 pts): Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers). (observed: Missing /refund or /refund-policy page)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://groq.com/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "Paddle",
    "url": "https://www.paddle.com",
    "final_url": "https://www.paddle.com/",
    "category": "dev-infra",
    "handle": "@PaddleHQ",
    "checked_at": "2026-12-25T05:59:23.976Z",
    "score": 69,
    "grade": "C",
    "category_scores": {
      "security": {
        "earned": 20,
        "possible": 20
      },
      "seo": {
        "earned": 20,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 7,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 4,
        "possible": 15
      },
      "performance": {
        "earned": 8,
        "possible": 10
      }
    },
    "passed_count": 16,
    "total_checks": 23,
    "has_llms_txt": false,
    "has_markdown": false,
    "has_jsonld": false,
    "allows_ai_bots": true,
    "has_refund": false,
    "has_sec_headers": true,
    "failing_checks": [
      {
        "id": "ai.llms_txt",
        "title": "llms.txt published",
        "category": "ai_discovery",
        "weight": 8,
        "evidence": "Missing or malformed /llms.txt",
        "fix": "Publish /llms.txt starting with \"# Brand\" followed by a blockquote summary and H2 link sections."
      },
      {
        "id": "ai.json_ld",
        "title": "Structured JSON-LD present",
        "category": "ai_discovery",
        "weight": 5,
        "evidence": "No JSON-LD structured data found",
        "fix": "Embed Organization / SoftwareApplication JSON-LD in the homepage <head>."
      },
      {
        "id": "ai.markdown_negotiation",
        "title": "Markdown content negotiation",
        "category": "ai_discovery",
        "weight": 5,
        "evidence": "Accept: text/markdown returned text/html",
        "fix": "Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs."
      },
      {
        "id": "comp.terms",
        "title": "Terms of service accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Link found but terms page returned non-200",
        "fix": "Publish an accessible /terms (or /tos) page covering acceptable use and liability."
      },
      {
        "id": "comp.refund",
        "title": "Refund policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /refund or /refund-policy page",
        "fix": "Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers)."
      },
      {
        "id": "comp.contact",
        "title": "Contact email or page visible",
        "category": "compliance",
        "weight": 3,
        "evidence": "No mailto:, contact link, or support email detected",
        "fix": "Add a visible support email or /contact link in your footer."
      },
      {
        "id": "perf.html_size",
        "title": "Lean HTML payload",
        "category": "performance",
        "weight": 3,
        "evidence": "HTML size: 146.6 KB",
        "fix": "Keep initial HTML under 150 KB by deferring large inline payloads."
      }
    ],
    "fix_prompt": "Fix the following 7 failing launch & AI-readiness checks on https://www.paddle.com/ (current score: 69/100, Grade C):\n\n- [ai_discovery] llms.txt published (-8 pts): Publish /llms.txt starting with \"# Brand\" followed by a blockquote summary and H2 link sections. (observed: Missing or malformed /llms.txt)\n- [ai_discovery] Structured JSON-LD present (-5 pts): Embed Organization / SoftwareApplication JSON-LD in the homepage <head>. (observed: No JSON-LD structured data found)\n- [ai_discovery] Markdown content negotiation (-5 pts): Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs. (observed: Accept: text/markdown returned text/html)\n- [compliance] Terms of service accessible (-4 pts): Publish an accessible /terms (or /tos) page covering acceptable use and liability. (observed: Link found but terms page returned non-200)\n- [compliance] Refund policy accessible (-4 pts): Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers). (observed: Missing /refund or /refund-policy page)\n- [compliance] Contact email or page visible (-3 pts): Add a visible support email or /contact link in your footer. (observed: No mailto:, contact link, or support email detected)\n- [performance] Lean HTML payload (-2 pts): Keep initial HTML under 150 KB by deferring large inline payloads. (observed: HTML size: 146.6 KB)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://www.paddle.com/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "Shipped.club",
    "url": "https://shipped.club",
    "final_url": "https://shipped.club/",
    "category": "boilerplates",
    "handle": "@ikoichi",
    "checked_at": "2026-12-25T05:59:17.141Z",
    "score": 69,
    "grade": "C",
    "category_scores": {
      "security": {
        "earned": 16,
        "possible": 20
      },
      "seo": {
        "earned": 17,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 7,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 11,
        "possible": 15
      },
      "performance": {
        "earned": 8,
        "possible": 10
      }
    },
    "passed_count": 16,
    "total_checks": 23,
    "has_llms_txt": false,
    "has_markdown": false,
    "has_jsonld": false,
    "allows_ai_bots": true,
    "has_refund": false,
    "has_sec_headers": false,
    "failing_checks": [
      {
        "id": "sec.headers",
        "title": "Security headers configured",
        "category": "security",
        "weight": 4,
        "evidence": "Found 0/3 (x-content-type-options, content-security-policy, x-frame-options)",
        "fix": "Configure X-Content-Type-Options: nosniff, X-Frame-Options: DENY, and a Content-Security-Policy header."
      },
      {
        "id": "seo.canonical",
        "title": "Canonical URL set",
        "category": "seo",
        "weight": 3,
        "evidence": "Missing canonical link tag",
        "fix": "Add <link rel=\"canonical\" href=\"https://yourdomain.com/\"> in <head>."
      },
      {
        "id": "ai.llms_txt",
        "title": "llms.txt published",
        "category": "ai_discovery",
        "weight": 8,
        "evidence": "Missing or malformed /llms.txt",
        "fix": "Publish /llms.txt starting with \"# Brand\" followed by a blockquote summary and H2 link sections."
      },
      {
        "id": "ai.json_ld",
        "title": "Structured JSON-LD present",
        "category": "ai_discovery",
        "weight": 5,
        "evidence": "No JSON-LD structured data found",
        "fix": "Embed Organization / SoftwareApplication JSON-LD in the homepage <head>."
      },
      {
        "id": "ai.markdown_negotiation",
        "title": "Markdown content negotiation",
        "category": "ai_discovery",
        "weight": 5,
        "evidence": "Accept: text/markdown returned text/html; charset=utf-8",
        "fix": "Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs."
      },
      {
        "id": "comp.refund",
        "title": "Refund policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /refund or /refund-policy page",
        "fix": "Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers)."
      },
      {
        "id": "perf.html_size",
        "title": "Lean HTML payload",
        "category": "performance",
        "weight": 3,
        "evidence": "HTML size: 235.9 KB",
        "fix": "Keep initial HTML under 150 KB by deferring large inline payloads."
      }
    ],
    "fix_prompt": "Fix the following 7 failing launch & AI-readiness checks on https://shipped.club/ (current score: 69/100, Grade C):\n\n- [security] Security headers configured (-4 pts): Configure X-Content-Type-Options: nosniff, X-Frame-Options: DENY, and a Content-Security-Policy header. (observed: Found 0/3 (x-content-type-options, content-security-policy, x-frame-options))\n- [seo] Canonical URL set (-3 pts): Add <link rel=\"canonical\" href=\"https://yourdomain.com/\"> in <head>. (observed: Missing canonical link tag)\n- [ai_discovery] llms.txt published (-8 pts): Publish /llms.txt starting with \"# Brand\" followed by a blockquote summary and H2 link sections. (observed: Missing or malformed /llms.txt)\n- [ai_discovery] Structured JSON-LD present (-5 pts): Embed Organization / SoftwareApplication JSON-LD in the homepage <head>. (observed: No JSON-LD structured data found)\n- [ai_discovery] Markdown content negotiation (-5 pts): Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs. (observed: Accept: text/markdown returned text/html; charset=utf-8)\n- [compliance] Refund policy accessible (-4 pts): Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers). (observed: Missing /refund or /refund-policy page)\n- [performance] Lean HTML payload (-2 pts): Keep initial HTML under 150 KB by deferring large inline payloads. (observed: HTML size: 235.9 KB)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://shipped.club/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "SaaSykit",
    "url": "https://saasykit.com",
    "final_url": "https://saasykit.com/",
    "category": "boilerplates",
    "handle": "@saasykit",
    "checked_at": "2026-12-25T08:18:27.996Z",
    "score": 65,
    "grade": "C",
    "category_scores": {
      "security": {
        "earned": 12,
        "possible": 20
      },
      "seo": {
        "earned": 20,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 12,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 4,
        "possible": 15
      },
      "performance": {
        "earned": 7,
        "possible": 10
      }
    },
    "passed_count": 15,
    "total_checks": 23,
    "has_llms_txt": false,
    "has_markdown": false,
    "has_jsonld": true,
    "allows_ai_bots": true,
    "has_refund": false,
    "has_sec_headers": false,
    "failing_checks": [
      {
        "id": "sec.hsts",
        "title": "HSTS header present",
        "category": "security",
        "weight": 4,
        "evidence": "Missing strict-transport-security header",
        "fix": "Add Strict-Transport-Security: max-age=31536000; includeSubDomains."
      },
      {
        "id": "sec.headers",
        "title": "Security headers configured",
        "category": "security",
        "weight": 4,
        "evidence": "Found 0/3 (x-content-type-options, content-security-policy, x-frame-options)",
        "fix": "Configure X-Content-Type-Options: nosniff, X-Frame-Options: DENY, and a Content-Security-Policy header."
      },
      {
        "id": "ai.llms_txt",
        "title": "llms.txt published",
        "category": "ai_discovery",
        "weight": 8,
        "evidence": "Missing or malformed /llms.txt",
        "fix": "Publish /llms.txt starting with \"# Brand\" followed by a blockquote summary and H2 link sections."
      },
      {
        "id": "ai.markdown_negotiation",
        "title": "Markdown content negotiation",
        "category": "ai_discovery",
        "weight": 5,
        "evidence": "Accept: text/markdown returned text/html; charset=utf-8",
        "fix": "Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs."
      },
      {
        "id": "comp.terms",
        "title": "Terms of service accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Link found but terms page returned non-200",
        "fix": "Publish an accessible /terms (or /tos) page covering acceptable use and liability."
      },
      {
        "id": "comp.refund",
        "title": "Refund policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /refund or /refund-policy page",
        "fix": "Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers)."
      },
      {
        "id": "comp.contact",
        "title": "Contact email or page visible",
        "category": "compliance",
        "weight": 3,
        "evidence": "No mailto:, contact link, or support email detected",
        "fix": "Add a visible support email or /contact link in your footer."
      },
      {
        "id": "perf.html_size",
        "title": "Lean HTML payload",
        "category": "performance",
        "weight": 3,
        "evidence": "HTML size: 349.5 KB",
        "fix": "Keep initial HTML under 150 KB by deferring large inline payloads."
      }
    ],
    "fix_prompt": "Fix the following 8 failing launch & AI-readiness checks on https://saasykit.com/ (current score: 65/100, Grade C):\n\n- [security] HSTS header present (-4 pts): Add Strict-Transport-Security: max-age=31536000; includeSubDomains. (observed: Missing strict-transport-security header)\n- [security] Security headers configured (-4 pts): Configure X-Content-Type-Options: nosniff, X-Frame-Options: DENY, and a Content-Security-Policy header. (observed: Found 0/3 (x-content-type-options, content-security-policy, x-frame-options))\n- [ai_discovery] llms.txt published (-8 pts): Publish /llms.txt starting with \"# Brand\" followed by a blockquote summary and H2 link sections. (observed: Missing or malformed /llms.txt)\n- [ai_discovery] Markdown content negotiation (-5 pts): Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs. (observed: Accept: text/markdown returned text/html; charset=utf-8)\n- [compliance] Terms of service accessible (-4 pts): Publish an accessible /terms (or /tos) page covering acceptable use and liability. (observed: Link found but terms page returned non-200)\n- [compliance] Refund policy accessible (-4 pts): Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers). (observed: Missing /refund or /refund-policy page)\n- [compliance] Contact email or page visible (-3 pts): Add a visible support email or /contact link in your footer. (observed: No mailto:, contact link, or support email detected)\n- [performance] Lean HTML payload (-3 pts): Keep initial HTML under 150 KB by deferring large inline payloads. (observed: HTML size: 349.5 KB)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://saasykit.com/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "Gravity",
    "url": "https://usegravity.app",
    "final_url": "https://usegravity.app/",
    "category": "boilerplates",
    "handle": "@usegravityapp",
    "checked_at": "2026-12-25T08:18:26.485Z",
    "score": 65,
    "grade": "C",
    "category_scores": {
      "security": {
        "earned": 14,
        "possible": 20
      },
      "seo": {
        "earned": 17,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 7,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 7,
        "possible": 15
      },
      "performance": {
        "earned": 10,
        "possible": 10
      }
    },
    "passed_count": 15,
    "total_checks": 23,
    "has_llms_txt": false,
    "has_markdown": false,
    "has_jsonld": false,
    "allows_ai_bots": true,
    "has_refund": false,
    "has_sec_headers": false,
    "failing_checks": [
      {
        "id": "sec.hsts",
        "title": "HSTS header present",
        "category": "security",
        "weight": 4,
        "evidence": "Missing strict-transport-security header",
        "fix": "Add Strict-Transport-Security: max-age=31536000; includeSubDomains."
      },
      {
        "id": "sec.headers",
        "title": "Security headers configured",
        "category": "security",
        "weight": 4,
        "evidence": "Found 1/3 (x-content-type-options, content-security-policy, x-frame-options)",
        "fix": "Configure X-Content-Type-Options: nosniff, X-Frame-Options: DENY, and a Content-Security-Policy header."
      },
      {
        "id": "seo.sitemap",
        "title": "sitemap.xml reachable",
        "category": "seo",
        "weight": 3,
        "evidence": "sitemap.xml missing or invalid XML",
        "fix": "Serve a valid /sitemap.xml listing all public routes."
      },
      {
        "id": "ai.llms_txt",
        "title": "llms.txt published",
        "category": "ai_discovery",
        "weight": 8,
        "evidence": "Missing or malformed /llms.txt",
        "fix": "Publish /llms.txt starting with \"# Brand\" followed by a blockquote summary and H2 link sections."
      },
      {
        "id": "ai.json_ld",
        "title": "Structured JSON-LD present",
        "category": "ai_discovery",
        "weight": 5,
        "evidence": "No JSON-LD structured data found",
        "fix": "Embed Organization / SoftwareApplication JSON-LD in the homepage <head>."
      },
      {
        "id": "ai.markdown_negotiation",
        "title": "Markdown content negotiation",
        "category": "ai_discovery",
        "weight": 5,
        "evidence": "Accept: text/markdown returned text/html; charset=utf-8",
        "fix": "Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs."
      },
      {
        "id": "comp.terms",
        "title": "Terms of service accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /terms or /tos page",
        "fix": "Publish an accessible /terms (or /tos) page covering acceptable use and liability."
      },
      {
        "id": "comp.refund",
        "title": "Refund policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /refund or /refund-policy page",
        "fix": "Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers)."
      }
    ],
    "fix_prompt": "Fix the following 8 failing launch & AI-readiness checks on https://usegravity.app/ (current score: 65/100, Grade C):\n\n- [security] HSTS header present (-4 pts): Add Strict-Transport-Security: max-age=31536000; includeSubDomains. (observed: Missing strict-transport-security header)\n- [security] Security headers configured (-2 pts): Configure X-Content-Type-Options: nosniff, X-Frame-Options: DENY, and a Content-Security-Policy header. (observed: Found 1/3 (x-content-type-options, content-security-policy, x-frame-options))\n- [seo] sitemap.xml reachable (-3 pts): Serve a valid /sitemap.xml listing all public routes. (observed: sitemap.xml missing or invalid XML)\n- [ai_discovery] llms.txt published (-8 pts): Publish /llms.txt starting with \"# Brand\" followed by a blockquote summary and H2 link sections. (observed: Missing or malformed /llms.txt)\n- [ai_discovery] Structured JSON-LD present (-5 pts): Embed Organization / SoftwareApplication JSON-LD in the homepage <head>. (observed: No JSON-LD structured data found)\n- [ai_discovery] Markdown content negotiation (-5 pts): Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs. (observed: Accept: text/markdown returned text/html; charset=utf-8)\n- [compliance] Terms of service accessible (-4 pts): Publish an accessible /terms (or /tos) page covering acceptable use and liability. (observed: Missing /terms or /tos page)\n- [compliance] Refund policy accessible (-4 pts): Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers). (observed: Missing /refund or /refund-policy page)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://usegravity.app/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "Saas UI",
    "url": "https://saas-ui.dev",
    "final_url": "https://saas-ui.dev/",
    "category": "boilerplates",
    "handle": "@saas_js",
    "checked_at": "2026-12-25T06:00:41.787Z",
    "score": 64,
    "grade": "D",
    "category_scores": {
      "security": {
        "earned": 12,
        "possible": 20
      },
      "seo": {
        "earned": 20,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 12,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 8,
        "possible": 15
      },
      "performance": {
        "earned": 2,
        "possible": 10
      }
    },
    "passed_count": 15,
    "total_checks": 23,
    "has_llms_txt": false,
    "has_markdown": true,
    "has_jsonld": false,
    "allows_ai_bots": true,
    "has_refund": false,
    "has_sec_headers": false,
    "failing_checks": [
      {
        "id": "sec.hsts",
        "title": "HSTS header present",
        "category": "security",
        "weight": 4,
        "evidence": "Missing strict-transport-security header",
        "fix": "Add Strict-Transport-Security: max-age=31536000; includeSubDomains."
      },
      {
        "id": "sec.headers",
        "title": "Security headers configured",
        "category": "security",
        "weight": 4,
        "evidence": "Found 0/3 (x-content-type-options, content-security-policy, x-frame-options)",
        "fix": "Configure X-Content-Type-Options: nosniff, X-Frame-Options: DENY, and a Content-Security-Policy header."
      },
      {
        "id": "ai.llms_txt",
        "title": "llms.txt published",
        "category": "ai_discovery",
        "weight": 8,
        "evidence": "Missing or malformed /llms.txt",
        "fix": "Publish /llms.txt starting with \"# Brand\" followed by a blockquote summary and H2 link sections."
      },
      {
        "id": "ai.json_ld",
        "title": "Structured JSON-LD present",
        "category": "ai_discovery",
        "weight": 5,
        "evidence": "No JSON-LD structured data found",
        "fix": "Embed Organization / SoftwareApplication JSON-LD in the homepage <head>."
      },
      {
        "id": "comp.refund",
        "title": "Refund policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /refund or /refund-policy page",
        "fix": "Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers)."
      },
      {
        "id": "comp.contact",
        "title": "Contact email or page visible",
        "category": "compliance",
        "weight": 3,
        "evidence": "No mailto:, contact link, or support email detected",
        "fix": "Add a visible support email or /contact link in your footer."
      },
      {
        "id": "perf.ttfb",
        "title": "Fast initial TTFB",
        "category": "performance",
        "weight": 5,
        "evidence": "TTFB: 2619 ms",
        "fix": "Cache static pages at the CDN edge to keep TTFB under 800ms."
      },
      {
        "id": "perf.html_size",
        "title": "Lean HTML payload",
        "category": "performance",
        "weight": 3,
        "evidence": "HTML size: 378.2 KB",
        "fix": "Keep initial HTML under 150 KB by deferring large inline payloads."
      }
    ],
    "fix_prompt": "Fix the following 8 failing launch & AI-readiness checks on https://saas-ui.dev/ (current score: 64/100, Grade D):\n\n- [security] HSTS header present (-4 pts): Add Strict-Transport-Security: max-age=31536000; includeSubDomains. (observed: Missing strict-transport-security header)\n- [security] Security headers configured (-4 pts): Configure X-Content-Type-Options: nosniff, X-Frame-Options: DENY, and a Content-Security-Policy header. (observed: Found 0/3 (x-content-type-options, content-security-policy, x-frame-options))\n- [ai_discovery] llms.txt published (-8 pts): Publish /llms.txt starting with \"# Brand\" followed by a blockquote summary and H2 link sections. (observed: Missing or malformed /llms.txt)\n- [ai_discovery] Structured JSON-LD present (-5 pts): Embed Organization / SoftwareApplication JSON-LD in the homepage <head>. (observed: No JSON-LD structured data found)\n- [compliance] Refund policy accessible (-4 pts): Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers). (observed: Missing /refund or /refund-policy page)\n- [compliance] Contact email or page visible (-3 pts): Add a visible support email or /contact link in your footer. (observed: No mailto:, contact link, or support email detected)\n- [performance] Fast initial TTFB (-5 pts): Cache static pages at the CDN edge to keep TTFB under 800ms. (observed: TTFB: 2619 ms)\n- [performance] Lean HTML payload (-3 pts): Keep initial HTML under 150 KB by deferring large inline payloads. (observed: HTML size: 378.2 KB)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://saas-ui.dev/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "Create T3 App",
    "url": "https://create.t3.gg",
    "final_url": "https://create.t3.gg/",
    "category": "boilerplates",
    "handle": "@t3dotgg",
    "checked_at": "2026-12-25T05:59:16.161Z",
    "score": 60,
    "grade": "D",
    "category_scores": {
      "security": {
        "earned": 16,
        "possible": 20
      },
      "seo": {
        "earned": 17,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 7,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 0,
        "possible": 15
      },
      "performance": {
        "earned": 10,
        "possible": 10
      }
    },
    "passed_count": 14,
    "total_checks": 23,
    "has_llms_txt": false,
    "has_markdown": false,
    "has_jsonld": false,
    "allows_ai_bots": true,
    "has_refund": false,
    "has_sec_headers": false,
    "failing_checks": [
      {
        "id": "sec.headers",
        "title": "Security headers configured",
        "category": "security",
        "weight": 4,
        "evidence": "Found 0/3 (x-content-type-options, content-security-policy, x-frame-options)",
        "fix": "Configure X-Content-Type-Options: nosniff, X-Frame-Options: DENY, and a Content-Security-Policy header."
      },
      {
        "id": "seo.sitemap",
        "title": "sitemap.xml reachable",
        "category": "seo",
        "weight": 3,
        "evidence": "sitemap.xml missing or invalid XML",
        "fix": "Serve a valid /sitemap.xml listing all public routes."
      },
      {
        "id": "ai.llms_txt",
        "title": "llms.txt published",
        "category": "ai_discovery",
        "weight": 8,
        "evidence": "Missing or malformed /llms.txt",
        "fix": "Publish /llms.txt starting with \"# Brand\" followed by a blockquote summary and H2 link sections."
      },
      {
        "id": "ai.json_ld",
        "title": "Structured JSON-LD present",
        "category": "ai_discovery",
        "weight": 5,
        "evidence": "No JSON-LD structured data found",
        "fix": "Embed Organization / SoftwareApplication JSON-LD in the homepage <head>."
      },
      {
        "id": "ai.markdown_negotiation",
        "title": "Markdown content negotiation",
        "category": "ai_discovery",
        "weight": 5,
        "evidence": "Accept: text/markdown returned text/html",
        "fix": "Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs."
      },
      {
        "id": "comp.privacy",
        "title": "Privacy policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /privacy or /privacy-policy page",
        "fix": "Publish an accessible /privacy (or /privacy-policy) page before applying for Paddle/Stripe approval."
      },
      {
        "id": "comp.terms",
        "title": "Terms of service accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /terms or /tos page",
        "fix": "Publish an accessible /terms (or /tos) page covering acceptable use and liability."
      },
      {
        "id": "comp.refund",
        "title": "Refund policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /refund or /refund-policy page",
        "fix": "Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers)."
      },
      {
        "id": "comp.contact",
        "title": "Contact email or page visible",
        "category": "compliance",
        "weight": 3,
        "evidence": "No mailto:, contact link, or support email detected",
        "fix": "Add a visible support email or /contact link in your footer."
      }
    ],
    "fix_prompt": "Fix the following 9 failing launch & AI-readiness checks on https://create.t3.gg/ (current score: 60/100, Grade D):\n\n- [security] Security headers configured (-4 pts): Configure X-Content-Type-Options: nosniff, X-Frame-Options: DENY, and a Content-Security-Policy header. (observed: Found 0/3 (x-content-type-options, content-security-policy, x-frame-options))\n- [seo] sitemap.xml reachable (-3 pts): Serve a valid /sitemap.xml listing all public routes. (observed: sitemap.xml missing or invalid XML)\n- [ai_discovery] llms.txt published (-8 pts): Publish /llms.txt starting with \"# Brand\" followed by a blockquote summary and H2 link sections. (observed: Missing or malformed /llms.txt)\n- [ai_discovery] Structured JSON-LD present (-5 pts): Embed Organization / SoftwareApplication JSON-LD in the homepage <head>. (observed: No JSON-LD structured data found)\n- [ai_discovery] Markdown content negotiation (-5 pts): Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs. (observed: Accept: text/markdown returned text/html)\n- [compliance] Privacy policy accessible (-4 pts): Publish an accessible /privacy (or /privacy-policy) page before applying for Paddle/Stripe approval. (observed: Missing /privacy or /privacy-policy page)\n- [compliance] Terms of service accessible (-4 pts): Publish an accessible /terms (or /tos) page covering acceptable use and liability. (observed: Missing /terms or /tos page)\n- [compliance] Refund policy accessible (-4 pts): Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers). (observed: Missing /refund or /refund-policy page)\n- [compliance] Contact email or page visible (-3 pts): Add a visible support email or /contact link in your footer. (observed: No mailto:, contact link, or support email detected)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://create.t3.gg/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "Drizzle ORM",
    "url": "https://orm.drizzle.team",
    "final_url": "https://orm.drizzle.team/",
    "category": "dev-infra",
    "handle": "@DrizzleORM",
    "checked_at": "2026-12-25T08:18:31.783Z",
    "score": 57,
    "grade": "D",
    "category_scores": {
      "security": {
        "earned": 14,
        "possible": 20
      },
      "seo": {
        "earned": 11,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 15,
        "possible": 25
      },
      "social": {
        "earned": 7,
        "possible": 10
      },
      "compliance": {
        "earned": 3,
        "possible": 15
      },
      "performance": {
        "earned": 7,
        "possible": 10
      }
    },
    "passed_count": 11,
    "total_checks": 23,
    "has_llms_txt": true,
    "has_markdown": false,
    "has_jsonld": false,
    "allows_ai_bots": true,
    "has_refund": false,
    "has_sec_headers": false,
    "failing_checks": [
      {
        "id": "sec.hsts",
        "title": "HSTS header present",
        "category": "security",
        "weight": 4,
        "evidence": "Missing strict-transport-security header",
        "fix": "Add Strict-Transport-Security: max-age=31536000; includeSubDomains."
      },
      {
        "id": "sec.headers",
        "title": "Security headers configured",
        "category": "security",
        "weight": 4,
        "evidence": "Found 1/3 (x-content-type-options, content-security-policy, x-frame-options)",
        "fix": "Configure X-Content-Type-Options: nosniff, X-Frame-Options: DENY, and a Content-Security-Policy header."
      },
      {
        "id": "seo.canonical",
        "title": "Canonical URL set",
        "category": "seo",
        "weight": 3,
        "evidence": "Missing canonical link tag",
        "fix": "Add <link rel=\"canonical\" href=\"https://yourdomain.com/\"> in <head>."
      },
      {
        "id": "seo.h1",
        "title": "Primary H1 heading present",
        "category": "seo",
        "weight": 3,
        "evidence": "Missing <h1>",
        "fix": "Include one clear <h1> describing the product on the homepage."
      },
      {
        "id": "seo.sitemap",
        "title": "sitemap.xml reachable",
        "category": "seo",
        "weight": 3,
        "evidence": "sitemap.xml missing or invalid XML",
        "fix": "Serve a valid /sitemap.xml listing all public routes."
      },
      {
        "id": "ai.json_ld",
        "title": "Structured JSON-LD present",
        "category": "ai_discovery",
        "weight": 5,
        "evidence": "No JSON-LD structured data found",
        "fix": "Embed Organization / SoftwareApplication JSON-LD in the homepage <head>."
      },
      {
        "id": "ai.markdown_negotiation",
        "title": "Markdown content negotiation",
        "category": "ai_discovery",
        "weight": 5,
        "evidence": "Accept: text/markdown returned text/html",
        "fix": "Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs."
      },
      {
        "id": "social.og_tags",
        "title": "Open Graph meta tags complete",
        "category": "social",
        "weight": 5,
        "evidence": "og:title=true, og:description=true, og:image=false",
        "fix": "Add og:title, og:description, and og:image (1200x630) meta tags."
      },
      {
        "id": "comp.privacy",
        "title": "Privacy policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /privacy or /privacy-policy page",
        "fix": "Publish an accessible /privacy (or /privacy-policy) page before applying for Paddle/Stripe approval."
      },
      {
        "id": "comp.terms",
        "title": "Terms of service accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /terms or /tos page",
        "fix": "Publish an accessible /terms (or /tos) page covering acceptable use and liability."
      },
      {
        "id": "comp.refund",
        "title": "Refund policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /refund or /refund-policy page",
        "fix": "Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers)."
      },
      {
        "id": "perf.html_size",
        "title": "Lean HTML payload",
        "category": "performance",
        "weight": 3,
        "evidence": "HTML size: 429.0 KB",
        "fix": "Keep initial HTML under 150 KB by deferring large inline payloads."
      }
    ],
    "fix_prompt": "Fix the following 12 failing launch & AI-readiness checks on https://orm.drizzle.team/ (current score: 57/100, Grade D):\n\n- [security] HSTS header present (-4 pts): Add Strict-Transport-Security: max-age=31536000; includeSubDomains. (observed: Missing strict-transport-security header)\n- [security] Security headers configured (-2 pts): Configure X-Content-Type-Options: nosniff, X-Frame-Options: DENY, and a Content-Security-Policy header. (observed: Found 1/3 (x-content-type-options, content-security-policy, x-frame-options))\n- [seo] Canonical URL set (-3 pts): Add <link rel=\"canonical\" href=\"https://yourdomain.com/\"> in <head>. (observed: Missing canonical link tag)\n- [seo] Primary H1 heading present (-3 pts): Include one clear <h1> describing the product on the homepage. (observed: Missing <h1>)\n- [seo] sitemap.xml reachable (-3 pts): Serve a valid /sitemap.xml listing all public routes. (observed: sitemap.xml missing or invalid XML)\n- [ai_discovery] Structured JSON-LD present (-5 pts): Embed Organization / SoftwareApplication JSON-LD in the homepage <head>. (observed: No JSON-LD structured data found)\n- [ai_discovery] Markdown content negotiation (-5 pts): Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs. (observed: Accept: text/markdown returned text/html)\n- [social] Open Graph meta tags complete (-3 pts): Add og:title, og:description, and og:image (1200x630) meta tags. (observed: og:title=true, og:description=true, og:image=false)\n- [compliance] Privacy policy accessible (-4 pts): Publish an accessible /privacy (or /privacy-policy) page before applying for Paddle/Stripe approval. (observed: Missing /privacy or /privacy-policy page)\n- [compliance] Terms of service accessible (-4 pts): Publish an accessible /terms (or /tos) page covering acceptable use and liability. (observed: Missing /terms or /tos page)\n- [compliance] Refund policy accessible (-4 pts): Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers). (observed: Missing /refund or /refund-policy page)\n- [performance] Lean HTML payload (-3 pts): Keep initial HTML under 150 KB by deferring large inline payloads. (observed: HTML size: 429.0 KB)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://orm.drizzle.team/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "Astro",
    "url": "https://astro.build",
    "final_url": "https://astro.build/",
    "category": "dev-infra",
    "handle": "@astrodotbuild",
    "checked_at": "2026-12-25T08:18:30.039Z",
    "score": 57,
    "grade": "D",
    "category_scores": {
      "security": {
        "earned": 12,
        "possible": 20
      },
      "seo": {
        "earned": 13,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 7,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 8,
        "possible": 15
      },
      "performance": {
        "earned": 7,
        "possible": 10
      }
    },
    "passed_count": 13,
    "total_checks": 23,
    "has_llms_txt": false,
    "has_markdown": false,
    "has_jsonld": false,
    "allows_ai_bots": true,
    "has_refund": false,
    "has_sec_headers": false,
    "failing_checks": [
      {
        "id": "sec.hsts",
        "title": "HSTS header present",
        "category": "security",
        "weight": 4,
        "evidence": "Missing strict-transport-security header",
        "fix": "Add Strict-Transport-Security: max-age=31536000; includeSubDomains."
      },
      {
        "id": "sec.headers",
        "title": "Security headers configured",
        "category": "security",
        "weight": 4,
        "evidence": "Found 0/3 (x-content-type-options, content-security-policy, x-frame-options)",
        "fix": "Configure X-Content-Type-Options: nosniff, X-Frame-Options: DENY, and a Content-Security-Policy header."
      },
      {
        "id": "seo.title",
        "title": "Title tag present",
        "category": "seo",
        "weight": 4,
        "evidence": "Title (5 chars): Astro",
        "fix": "Add a descriptive <title> between 10 and 65 characters."
      },
      {
        "id": "seo.sitemap",
        "title": "sitemap.xml reachable",
        "category": "seo",
        "weight": 3,
        "evidence": "sitemap.xml missing or invalid XML",
        "fix": "Serve a valid /sitemap.xml listing all public routes."
      },
      {
        "id": "ai.llms_txt",
        "title": "llms.txt published",
        "category": "ai_discovery",
        "weight": 8,
        "evidence": "Missing or malformed /llms.txt",
        "fix": "Publish /llms.txt starting with \"# Brand\" followed by a blockquote summary and H2 link sections."
      },
      {
        "id": "ai.json_ld",
        "title": "Structured JSON-LD present",
        "category": "ai_discovery",
        "weight": 5,
        "evidence": "No JSON-LD structured data found",
        "fix": "Embed Organization / SoftwareApplication JSON-LD in the homepage <head>."
      },
      {
        "id": "ai.markdown_negotiation",
        "title": "Markdown content negotiation",
        "category": "ai_discovery",
        "weight": 5,
        "evidence": "Accept: text/markdown returned text/html",
        "fix": "Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs."
      },
      {
        "id": "comp.refund",
        "title": "Refund policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /refund or /refund-policy page",
        "fix": "Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers)."
      },
      {
        "id": "comp.contact",
        "title": "Contact email or page visible",
        "category": "compliance",
        "weight": 3,
        "evidence": "No mailto:, contact link, or support email detected",
        "fix": "Add a visible support email or /contact link in your footer."
      },
      {
        "id": "perf.html_size",
        "title": "Lean HTML payload",
        "category": "performance",
        "weight": 3,
        "evidence": "HTML size: 311.5 KB",
        "fix": "Keep initial HTML under 150 KB by deferring large inline payloads."
      }
    ],
    "fix_prompt": "Fix the following 10 failing launch & AI-readiness checks on https://astro.build/ (current score: 57/100, Grade D):\n\n- [security] HSTS header present (-4 pts): Add Strict-Transport-Security: max-age=31536000; includeSubDomains. (observed: Missing strict-transport-security header)\n- [security] Security headers configured (-4 pts): Configure X-Content-Type-Options: nosniff, X-Frame-Options: DENY, and a Content-Security-Policy header. (observed: Found 0/3 (x-content-type-options, content-security-policy, x-frame-options))\n- [seo] Title tag present (-4 pts): Add a descriptive <title> between 10 and 65 characters. (observed: Title (5 chars): Astro)\n- [seo] sitemap.xml reachable (-3 pts): Serve a valid /sitemap.xml listing all public routes. (observed: sitemap.xml missing or invalid XML)\n- [ai_discovery] llms.txt published (-8 pts): Publish /llms.txt starting with \"# Brand\" followed by a blockquote summary and H2 link sections. (observed: Missing or malformed /llms.txt)\n- [ai_discovery] Structured JSON-LD present (-5 pts): Embed Organization / SoftwareApplication JSON-LD in the homepage <head>. (observed: No JSON-LD structured data found)\n- [ai_discovery] Markdown content negotiation (-5 pts): Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs. (observed: Accept: text/markdown returned text/html)\n- [compliance] Refund policy accessible (-4 pts): Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers). (observed: Missing /refund or /refund-policy page)\n- [compliance] Contact email or page visible (-3 pts): Add a visible support email or /contact link in your footer. (observed: No mailto:, contact link, or support email detected)\n- [performance] Lean HTML payload (-3 pts): Keep initial HTML under 150 KB by deferring large inline payloads. (observed: HTML size: 311.5 KB)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://astro.build/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  },
  {
    "name": "Tailwind CSS",
    "url": "https://tailwindcss.com",
    "final_url": "https://tailwindcss.com/",
    "category": "dev-infra",
    "handle": "@tailwindcss",
    "checked_at": "2026-12-25T08:18:31.641Z",
    "score": 44,
    "grade": "F",
    "category_scores": {
      "security": {
        "earned": 16,
        "possible": 20
      },
      "seo": {
        "earned": 11,
        "possible": 20
      },
      "ai_discovery": {
        "earned": 0,
        "possible": 25
      },
      "social": {
        "earned": 10,
        "possible": 10
      },
      "compliance": {
        "earned": 0,
        "possible": 15
      },
      "performance": {
        "earned": 7,
        "possible": 10
      }
    },
    "passed_count": 10,
    "total_checks": 23,
    "has_llms_txt": false,
    "has_markdown": false,
    "has_jsonld": false,
    "allows_ai_bots": false,
    "has_refund": false,
    "has_sec_headers": false,
    "failing_checks": [
      {
        "id": "sec.headers",
        "title": "Security headers configured",
        "category": "security",
        "weight": 4,
        "evidence": "Found 0/3 (x-content-type-options, content-security-policy, x-frame-options)",
        "fix": "Configure X-Content-Type-Options: nosniff, X-Frame-Options: DENY, and a Content-Security-Policy header."
      },
      {
        "id": "seo.canonical",
        "title": "Canonical URL set",
        "category": "seo",
        "weight": 3,
        "evidence": "Missing canonical link tag",
        "fix": "Add <link rel=\"canonical\" href=\"https://yourdomain.com/\"> in <head>."
      },
      {
        "id": "seo.robots",
        "title": "robots.txt reachable",
        "category": "seo",
        "weight": 3,
        "evidence": "robots.txt missing or unreachable",
        "fix": "Serve /robots.txt allowing crawlers and referencing your sitemap."
      },
      {
        "id": "seo.sitemap",
        "title": "sitemap.xml reachable",
        "category": "seo",
        "weight": 3,
        "evidence": "sitemap.xml missing or invalid XML",
        "fix": "Serve a valid /sitemap.xml listing all public routes."
      },
      {
        "id": "ai.llms_txt",
        "title": "llms.txt published",
        "category": "ai_discovery",
        "weight": 8,
        "evidence": "Missing or malformed /llms.txt",
        "fix": "Publish /llms.txt starting with \"# Brand\" followed by a blockquote summary and H2 link sections."
      },
      {
        "id": "ai.crawlers",
        "title": "AI search crawlers allowed",
        "category": "ai_discovery",
        "weight": 7,
        "evidence": "robots.txt unavailable",
        "fix": "Allow GPTBot, ClaudeBot, PerplexityBot, Google-Extended, and OAI-SearchBot in /robots.txt."
      },
      {
        "id": "ai.json_ld",
        "title": "Structured JSON-LD present",
        "category": "ai_discovery",
        "weight": 5,
        "evidence": "No JSON-LD structured data found",
        "fix": "Embed Organization / SoftwareApplication JSON-LD in the homepage <head>."
      },
      {
        "id": "ai.markdown_negotiation",
        "title": "Markdown content negotiation",
        "category": "ai_discovery",
        "weight": 5,
        "evidence": "Accept: text/markdown returned text/html; charset=utf-8",
        "fix": "Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs."
      },
      {
        "id": "comp.privacy",
        "title": "Privacy policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /privacy or /privacy-policy page",
        "fix": "Publish an accessible /privacy (or /privacy-policy) page before applying for Paddle/Stripe approval."
      },
      {
        "id": "comp.terms",
        "title": "Terms of service accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /terms or /tos page",
        "fix": "Publish an accessible /terms (or /tos) page covering acceptable use and liability."
      },
      {
        "id": "comp.refund",
        "title": "Refund policy accessible",
        "category": "compliance",
        "weight": 4,
        "evidence": "Missing /refund or /refund-policy page",
        "fix": "Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers)."
      },
      {
        "id": "comp.contact",
        "title": "Contact email or page visible",
        "category": "compliance",
        "weight": 3,
        "evidence": "No mailto:, contact link, or support email detected",
        "fix": "Add a visible support email or /contact link in your footer."
      },
      {
        "id": "perf.html_size",
        "title": "Lean HTML payload",
        "category": "performance",
        "weight": 3,
        "evidence": "HTML size: 857.4 KB",
        "fix": "Keep initial HTML under 150 KB by deferring large inline payloads."
      }
    ],
    "fix_prompt": "Fix the following 13 failing launch & AI-readiness checks on https://tailwindcss.com/ (current score: 44/100, Grade F):\n\n- [security] Security headers configured (-4 pts): Configure X-Content-Type-Options: nosniff, X-Frame-Options: DENY, and a Content-Security-Policy header. (observed: Found 0/3 (x-content-type-options, content-security-policy, x-frame-options))\n- [seo] Canonical URL set (-3 pts): Add <link rel=\"canonical\" href=\"https://yourdomain.com/\"> in <head>. (observed: Missing canonical link tag)\n- [seo] robots.txt reachable (-3 pts): Serve /robots.txt allowing crawlers and referencing your sitemap. (observed: robots.txt missing or unreachable)\n- [seo] sitemap.xml reachable (-3 pts): Serve a valid /sitemap.xml listing all public routes. (observed: sitemap.xml missing or invalid XML)\n- [ai_discovery] llms.txt published (-8 pts): Publish /llms.txt starting with \"# Brand\" followed by a blockquote summary and H2 link sections. (observed: Missing or malformed /llms.txt)\n- [ai_discovery] AI search crawlers allowed (-7 pts): Allow GPTBot, ClaudeBot, PerplexityBot, Google-Extended, and OAI-SearchBot in /robots.txt. (observed: robots.txt unavailable)\n- [ai_discovery] Structured JSON-LD present (-5 pts): Embed Organization / SoftwareApplication JSON-LD in the homepage <head>. (observed: No JSON-LD structured data found)\n- [ai_discovery] Markdown content negotiation (-5 pts): Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs. (observed: Accept: text/markdown returned text/html; charset=utf-8)\n- [compliance] Privacy policy accessible (-4 pts): Publish an accessible /privacy (or /privacy-policy) page before applying for Paddle/Stripe approval. (observed: Missing /privacy or /privacy-policy page)\n- [compliance] Terms of service accessible (-4 pts): Publish an accessible /terms (or /tos) page covering acceptable use and liability. (observed: Missing /terms or /tos page)\n- [compliance] Refund policy accessible (-4 pts): Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers). (observed: Missing /refund or /refund-policy page)\n- [compliance] Contact email or page visible (-3 pts): Add a visible support email or /contact link in your footer. (observed: No mailto:, contact link, or support email detected)\n- [performance] Lean HTML payload (-3 pts): Keep initial HTML under 150 KB by deferring large inline payloads. (observed: HTML size: 857.4 KB)\n\nAfter making the edits, verify locally or in production with:\nokship audit --url https://tailwindcss.com/ --min-score 95 --json\n(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp \u2014 no install required.)"
  }
];

export function getLeaderboardDomain(entryOrUrl: Pick<LeaderboardEntry, 'url'> | string): string {
  const raw = typeof entryOrUrl === 'string' ? entryOrUrl : entryOrUrl.url;
  try {
    return new URL(raw).hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    return raw.toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0] ?? '';
  }
}

export function findLeaderboardEntryByDomain(domainOrUrl: string): LeaderboardEntry | null {
  const target = getLeaderboardDomain(domainOrUrl);
  if (!target) return null;
  return (
    LEADERBOARD_ENTRIES.find(
      (e) => getLeaderboardDomain(e.url) === target || getLeaderboardDomain(e.final_url) === target
    ) ?? null
  );
}
