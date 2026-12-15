(() => {
  'use strict';

  const ROUTE_TO_TAB = new Map([
    ['#/buscar','search-view'],
    ['#/mapa', 'map-view'],
    ['#/metricas', 'dashboard-view'],
    ['#/informacion', 'info-view'],
    ['#perfil', 'credencial-view']
  ]);

  // Los enlaces antiguos y la credencial de Mi Movida abren el mismo perfil.
  const ROUTE_ALIASES = new Map([
    ['#/credencial', '#perfil'],
    ['#credencial', '#perfil'],
    ['#/perfil', '#perfil']
  ]);

  const TAB_TO_ROUTE = new Map(
    Array.from(ROUTE_TO_TAB.entries(), ([route, tab]) => [tab, route])
  );

  let originalSwitchTab = null;
  let applyingRoute = false;
  let lastAppliedRoute = null;

  function normalizeRoute(hash = window.location.hash) {
    const requested = String(hash || '').trim().toLowerCase();
    const route = ROUTE_ALIASES.get(requested) || requested;
    return ROUTE_TO_TAB.has(route) ? route : '#/buscar';
  }

  function routeUrl(route) {
    return `${window.location.pathname}${window.location.search}${route}`;
  }

  function applyRouteFromLocation({ replaceInvalid = false } = {}) {
    if (typeof originalSwitchTab !== 'function') return;

    const requested = String(window.location.hash || '').trim().toLowerCase();
    const route = normalizeRoute(requested);

    if (replaceInvalid && window.location.hash !== route) {
      window.history.replaceState({ movidaRoute: route }, '', routeUrl(route));
    }

    if (lastAppliedRoute === route) return;

    const tabId = ROUTE_TO_TAB.get(route);
    applyingRoute = true;
    try {
      originalSwitchTab(tabId);
      lastAppliedRoute = route;
    } finally {
      applyingRoute = false;
    }
  }

  function installRouter() {
    if (window.__movidaHashRouterInstalled) return;
    if (typeof window.switchTab !== 'function') {
      setTimeout(installRouter, 60);
      return;
    }

    window.__movidaHashRouterInstalled = true;
    originalSwitchTab = window.switchTab;

    window.switchTab = function routedSwitchTab(tabId, ...args) {
      const route = TAB_TO_ROUTE.get(tabId);

      if (!route || applyingRoute) {
        return originalSwitchTab.call(this, tabId, ...args);
      }

      if (window.location.hash !== route) {
        window.history.pushState({ movidaRoute: route }, '', routeUrl(route));
      }

      lastAppliedRoute = route;
      return originalSwitchTab.call(this, tabId, ...args);
    };

    window.addEventListener('popstate', () => {
      lastAppliedRoute = null;
      applyRouteFromLocation({ replaceInvalid: true });
    });

    window.addEventListener('hashchange', () => {
      const route = normalizeRoute();
      if (route === lastAppliedRoute && window.location.hash === route) return;
      lastAppliedRoute = null;
      applyRouteFromLocation({ replaceInvalid: true });
    });

    applyRouteFromLocation({ replaceInvalid: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', installRouter, { once: true });
  } else {
    setTimeout(installRouter, 0);
  }
})();

