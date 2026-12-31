const BASE_ORIGIN = 'https://www.mychalsmp.net';

const ROUTE_DEFS = [
  {
    aliases: ['/howto', '/join', '/jakhrat', '/help'],
    tab: 'join',
    path: '/howto',
    title: 'Jak se připojit na MYCHAL SMP | mychalsmp.net',
    description: 'Návod k připojení na český a slovenský Minecraft Java SMP server mychalsmp.net (verze 26.3, podpora 26.1–26.4.1) bez whitelistu a bez módů.'
  },
  {
    aliases: ['/launcher', '/download', '/klient', '/client', '/smpclient'],
    tab: 'launcher',
    path: '/launcher',
    title: 'SMPClient Launcher — Stažení pro Windows & Linux | MYCHAL SMP',
    description: 'Oficiální multiplatformní launcher SMPClient pro Windows a Linux s automatickou správou Javy, optimalizačních modů a voice chatu.'
  },
  {
    aliases: ['/rules', '/pravidla', '/banned', '/bany', '/zabanovani'],
    tab: 'rules',
    path: '/rules',
    title: 'Pravidla serveru | MYCHAL SMP',
    description: 'Pravidla Minecraft serveru MYCHAL SMP: fair-play bez cheatů a minimap, zákaz obcházení banů a VPN, volný SMP svět bez claimů a slušné chování.'
  },
  {
    aliases: ['/statistiky', '/stats', '/stat'],
    tab: 'stats',
    path: '/statistiky',
    title: 'Živé statistiky serveru | MYCHAL SMP',
    description: 'Aktuální statistiky hráčů, odehraného času, ekonomiky a měsíčního hlasování na československém serveru MYCHAL SMP.'
  },
  {
    aliases: ['/smpplus', '/smp-plus', '/smp_plus', '/vip', '/smp+', '/smp_pp', '/smppp', '/smp++', '/smp_ppp', '/smpppp', '/smp+++'],
    tab: 'smp-plus',
    path: '/smpplus',
    title: 'Výhody SMP+ | MYCHAL SMP',
    description: 'Dobrovolné balíčky podpory SMP+ pro server MYCHAL SMP s kosmetickými a komfortními doplňky bez pay-to-win výhod.'
  },
  {
    aliases: ['/media', '/creator', '/yt'],
    tab: 'media',
    path: '/media',
    title: 'Media & Tvůrci | MYCHAL SMP',
    description: 'Program Media ranku pro YouTubery a streamery tvořící obsah z československého serveru MYCHAL SMP.'
  },
  {
    aliases: ['/napady', '/napad', '/ideas'],
    tab: 'napady',
    path: '/napady',
    title: 'Nápady komunity | MYCHAL SMP',
    description: 'Návrhy a nápady hráčů na vylepšení Minecraft Java SMP serveru MYCHAL SMP.'
  },
  {
    aliases: ['/bug', '/bugs', '/report'],
    tab: 'bugs',
    path: '/bug',
    title: 'Nahlášení chyby | MYCHAL SMP',
    description: 'Formulář pro nahlášení herních chyb s odměnou v diamantových a Netherite blocích i pro podání žádosti o unban.'
  },
  {
    aliases: ['/privacy', '/gdpr', '/soukromi', '/data'],
    tab: 'privacy',
    path: '/privacy',
    title: 'Ochrana soukromí a osobních údajů | MYCHAL SMP',
    description: 'Zásady zpracování osobních údajů, zabezpečení účtů a ochrany dat v síti MYCHAL SMP.'
  },
  {
    aliases: ['/terms', '/tos', '/podminky'],
    tab: 'terms',
    path: '/terms',
    title: 'Podmínky služby a herní řád | MYCHAL SMP',
    description: 'Podmínky užívání herní sítě MYCHAL SMP, pravidla moderace a reklamační řád.'
  },
  {
    aliases: ['/modtest', '/moderator', '/mod', '/zkouska'],
    tab: 'modtest',
    path: '/modtest',
    title: 'Nábor moderátorů | MYCHAL SMP',
    description: 'Zkouška a přihláška do moderátorského týmu serveru MYCHAL SMP.'
  },
  {
    aliases: ['/enchanty', '/enchants', '/custom-enchants'],
    tab: 'home',
    path: '/enchanty',
    title: 'Vlastní enchanty | MYCHAL SMP',
    description: 'Přehled všech 6 vlastních enchantů na serveru MYCHAL SMP (Harvester, Delving, Cleaving, Dampening, Resurgence, Second Wind) včetně animací a kde je získat.'
  }
];

const ROUTE_BY_PATH = new Map();
for (const def of ROUTE_DEFS) {
  for (const alias of def.aliases) {
    ROUTE_BY_PATH.set(alias, def);
  }
}

function applyEdgeSeoRewrite(response, seo) {
  if (!seo || typeof HTMLRewriter !== 'function') return response;
  const contentType = response.headers.get('content-type') || '';
  if (response.status !== 200 || !contentType.includes('text/html')) {
    return response;
  }

  const canonicalUrl = `${BASE_ORIGIN}${seo.path}`;

  return new HTMLRewriter()
    .on('title', {
      element(el) {
        el.setInnerContent(seo.title);
      }
    })
    .on('meta[name="description"]', {
      element(el) {
        el.setAttribute('content', seo.description);
      }
    })
    .on('link#canonical-link', {
      element(el) {
        el.setAttribute('href', canonicalUrl);
      }
    })
    .on('link[rel="alternate"][hreflang]', {
      element(el) {
        el.setAttribute('href', canonicalUrl);
      }
    })
    .on('meta[property="og:title"]', {
      element(el) {
        el.setAttribute('content', seo.title);
      }
    })
    .on('meta[property="og:description"]', {
      element(el) {
        el.setAttribute('content', seo.description);
      }
    })
    .on('meta[property="og:url"]', {
      element(el) {
        el.setAttribute('content', canonicalUrl);
      }
    })
    .on('meta[name="twitter:title"]', {
      element(el) {
        el.setAttribute('content', seo.title);
      }
    })
    .on('meta[name="twitter:description"]', {
      element(el) {
        el.setAttribute('content', seo.description);
      }
    })
    .on('section.tab-section', {
      element(el) {
        const id = el.getAttribute('id');
        const classes = (el.getAttribute('class') || '')
          .split(/\s+/)
          .filter(c => c && c !== 'active' && c !== 'animate-in');
        if (id === `tab-${seo.tab}`) {
          classes.push('active');
        }
        el.setAttribute('class', classes.join(' '));
      }
    })
    .transform(response);
}

export async function onRequest(context) {
  const url = new URL(context.request.url);
  const host = url.hostname.toLowerCase();

  // 0. 301 přesměrování ze staré domény na kanonickou https://www.mychalsmp.net
  if (host === 'join.mychalsmp.xyz' || host === 'mychalsmp.xyz' || host === 'www.mychalsmp.xyz') {
    const targetUrl = new URL(`https://www.mychalsmp.net${url.pathname}${url.search}`);
    const ua = context.request.headers.get('user-agent') || '';
    const isSearchBot = /Googlebot|Bingbot|SeznamBot|OAI-SearchBot|GPTBot|ClaudeBot|PerplexityBot|DuckDuckBot|YandexBot|Slurp|Applebot|Baiduspider|facebookexternalhit|Twitterbot|Discordbot/i.test(ua);
    // Vyhledávače a link-preview boti dostanou čisté 301 bez query parametru (kvůli SEO).
    // Běžným prohlížečům předáme příznak pro zobrazení upozornění o konci .xyz domény (script.js jej ihned skryje z URL).
    if (!isSearchBot && !targetUrl.searchParams.has('from_old_domain')) {
      targetUrl.searchParams.set('from_old_domain', '1');
    }
    return Response.redirect(targetUrl.toString(), 301);
  }

  const pathname = url.pathname.toLowerCase();
  const normalizedPath = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;

  // 1. Výjimka pro oficiální instalátory launcheru (Linux bash & Windows PowerShell)
  if (pathname === '/install.sh' || pathname === '/install.ps1') {
    const assetRes = await context.env.ASSETS.fetch(context.request);
    if (assetRes.status === 200) {
      return new Response(assetRes.body, {
        status: 200,
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          'Cache-Control': 'public, max-age=300'
        }
      });
    }
  }

  // 2. Ochrana citlivých cest a sondování - pro neexistující/systémové soubory vracíme vždy 404 (místo SPA 200 fallbacku)
  if (
    pathname.startsWith('/.') ||
    pathname.includes('/.') ||
    pathname.endsWith('.env') ||
    pathname.endsWith('.sql') ||
    pathname.endsWith('.bak') ||
    pathname.endsWith('.conf') ||
    pathname.endsWith('.config') ||
    pathname.endsWith('.ini') ||
    pathname.endsWith('.log') ||
    pathname.endsWith('.sh') ||
    pathname.endsWith('.ps1') ||
    pathname.endsWith('.yml') ||
    pathname.endsWith('.yaml') ||
    pathname === '/config.js'
  ) {
    return new Response('Not Found', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }

  // 2. Požadavky na statické assety s příponou (mimo .html)
  // Pokud soubor v balíčku neexistuje, vrátit skutečnou 404 místo index.html s kódem 200
  const fileExtMatch = pathname.match(/\.([a-z0-9]+)$/i);
  if (fileExtMatch) {
    const ext = fileExtMatch[1].toLowerCase();
    if (ext !== 'html') {
      const assetRes = await context.env.ASSETS.fetch(context.request);
      if (assetRes.status === 404) {
        return new Response('File Not Found', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
      }
      return assetRes;
    }
  }

  // 3. Transparentní reverzní proxy pro /api cesty přímo na backend bot serveru
  if (pathname.startsWith('/api/')) {
    const backendUrl = new URL(url.pathname + url.search, 'https://api.6767111.xyz');
    try {
      return await fetch(new Request(backendUrl, context.request));
    } catch (e) {
      return new Response(JSON.stringify({ error: 'Backend unreachable' }), {
        status: 502,
        headers: { 'Content-Type': 'application/json; charset=utf-8' }
      });
    }
  }

  // 4. Pro aplikační SPA cesty obsloužit index.html s per-route Edge SEO hlavičkami a aktivní sekcí
  const res = await context.next();
  let matchedSeo = ROUTE_BY_PATH.get(normalizedPath);
  if (!matchedSeo && /^\/(?:enchanty|enchants|custom-enchants)\/[a-z0-9_-]+$/.test(normalizedPath)) {
    matchedSeo = ROUTE_BY_PATH.get('/enchanty');
  }
  return applyEdgeSeoRewrite(res, matchedSeo);
}
