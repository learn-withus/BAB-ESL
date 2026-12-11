function redirectToLogin() {
    const pagesIndex = window.location.pathname.split('/').filter(Boolean).indexOf('pages');
    const pathDepth = pagesIndex >= 0 ? window.location.pathname.split('/').filter(Boolean).length - pagesIndex - 1 : 0;
    const pathToRoot = pathDepth > 0 ? '../'.repeat(pathDepth) : './';
    window.location.replace(pathToRoot + "login.html");
}

if (localStorage.getItem('isLoggedIn') !== 'true') {
    redirectToLogin();
}

window.addEventListener('pageshow', function(event) {
    if (localStorage.getItem('isLoggedIn') !== 'true') {
        redirectToLogin();
    }
});

function loadNavbar() {
    const pagesIndex = window.location.pathname.split('/').filter(Boolean).indexOf('pages');
    const pathDepth = pagesIndex >= 0 ? window.location.pathname.split('/').filter(Boolean).length - pagesIndex - 1 : 0;
    const pathToRoot = pathDepth > 0 ? '../'.repeat(pathDepth) : './';
    const appRootUrl = new URL(pathToRoot, window.location.href);
    const logoSrc = new URL('images/bab.png', appRootUrl).href;
    const logoFallbackSrc = new URL('images/favicon.png', appRootUrl).href;
    const userRole = String(localStorage.getItem('userRole') || localStorage.getItem('role') || "1").trim();

    let dashboardUrl = pathToRoot + "user-dashboard.html";
    let dashboardPageName = "user-dashboard.html";
    if (userRole === "2") {
        dashboardUrl = pathToRoot + "index.html";
        dashboardPageName = "index.html";
    } else if (userRole === "3") {
        dashboardUrl = pathToRoot + "admin-dashboard.html";
        dashboardPageName = "admin-dashboard.html";
    }

    const currentPath = window.location.pathname;
    const currentFileName = currentPath.split("/").pop() || "index.html";

    if (!currentPath.includes('/pages/')) {
        if (userRole === "1") {
            if (currentFileName === "index.html" || currentFileName === "admin-dashboard.html" || currentPath.endsWith('/')) {
                window.location.replace(pathToRoot + "user-dashboard.html");
                return;
            }
        } else if (userRole === "2") {
            if (currentFileName === "user-dashboard.html" || currentFileName === "admin-dashboard.html") {
                window.location.replace(pathToRoot + "index.html");
                return;
            }
        } else if (userRole === "3") {
            if (currentFileName === "user-dashboard.html" || currentFileName === "index.html") {
                window.location.replace(pathToRoot + "admin-dashboard.html");
                return;
            }
        }
    }

    const isMobile = window.innerWidth < 1024;
    const sidebarState = localStorage.getItem('sidebarState') || 'compact';
    const isExpanded = isMobile ? true : (sidebarState === 'expanded');

    if (!document.getElementById('custom-sidebar-tooltip-style')) {
        const customStyle = document.createElement('style');
        customStyle.id = 'custom-sidebar-tooltip-style';
        customStyle.innerHTML = `
            #navbar-placeholder {
                padding: 1rem 0.75rem !important;
                display: flex !important;
                flex-direction: column !important;
                gap: 0.5rem !important;
            }
            #navbar-placeholder .side-nav-item {
                position: relative;
                display: flex;
                align-items: center;
                width: 100%;
                height: 3rem;
                min-height: 3rem;
                padding: 0 0.875rem;
                border-radius: 0.875rem;
                font-size: 0.875rem;
                font-weight: 500;
                transition: background-color 0.18s ease, color 0.18s ease, box-shadow 0.18s ease, transform 0.12s ease;
            }
            #navbar-placeholder.is-compact .side-nav-item {
                justify-content: center;
                padding: 0;
            }
            #navbar-placeholder.is-expanded .side-nav-item {
                justify-content: flex-start;
                gap: 0.75rem;
                padding: 0 1rem;
            }
            #navbar-placeholder .side-link {
                color: var(--fallback-bc, oklch(var(--bc) / 0.78));
            }
            #navbar-placeholder .side-link:hover:not(.is-active) {
                background-color: var(--fallback-b2, oklch(var(--b2)));
                color: var(--fallback-bc, oklch(var(--bc)));
            }
            #navbar-placeholder .side-link.is-active {
                background-color: var(--fallback-p, oklch(var(--p))) !important;
                color: var(--fallback-pc, oklch(var(--pc))) !important;
                font-weight: 600;
                box-shadow: 0 6px 16px -4px color-mix(in oklch, var(--fallback-p, oklch(var(--p))) 48%, transparent);
            }
            #navbar-placeholder .side-link .active-indicator {
                position: absolute;
                left: -0.75rem;
                top: 50%;
                transform: translateY(-50%) scaleY(0.4);
                width: 4px;
                height: 1.5rem;
                border-radius: 0 9999px 9999px 0;
                background-color: var(--fallback-p, oklch(var(--p)));
                opacity: 0;
                transition: opacity 0.18s ease, transform 0.18s ease;
                pointer-events: none;
            }
            #navbar-placeholder .side-link.is-active .active-indicator {
                opacity: 1;
                transform: translateY(-50%) scaleY(1);
            }
            @media (min-width: 1024px) {
                .pro-tip {
                    position: relative;
                }
                .pro-tip:hover::after {
                    content: attr(data-title);
                    position: absolute;
                    left: calc(100% + 14px);
                    top: 50%;
                    transform: translateY(-50%);
                    background-color: #1e293b;
                    color: #f8fafc;
                    padding: 7px 12px;
                    font-size: 12px;
                    font-weight: 500;
                    letter-spacing: 0.01em;
                    line-height: 1.25;
                    border-radius: 6px;
                    white-space: nowrap;
                    z-index: 100001;
                    box-shadow: 0 4px 20px -2px rgba(15, 23, 42, 0.25);
                    pointer-events: none;
                    animation: fadeInTip 0.12s cubic-bezier(0.16, 1, 0.3, 1);
                }
                .pro-tip:hover::before {
                    content: "";
                    position: absolute;
                    left: calc(100% + 6px);
                    top: 50%;
                    transform: translateY(-50%);
                    border-width: 5px;
                    border-style: solid;
                    border-color: transparent #1e293b transparent transparent;
                    z-index: 100001;
                    pointer-events: none;
                }
            }
            @keyframes fadeInTip {
                from { opacity: 0; transform: translateY(-50%) scale(0.96); }
                to { opacity: 1; transform: translateY(-50%) scale(1); }
            }
        `;
        document.head.appendChild(customStyle);
    }

    const logoTipAttr = isExpanded ? '' : `data-title="BAB ESL Dashboard" class="pro-tip w-full block"`;

    let navHTML = `
        <div class="w-full mb-1">
            <div ${logoTipAttr}>
                <a href="${dashboardUrl}" class="flex items-center ${isExpanded ? 'justify-start px-3 gap-3' : 'justify-center px-0'} h-12 rounded-xl overflow-hidden w-full transition-all">
                    <img src="${logoSrc}" alt="BAB ESL" class="w-8 h-8 object-contain shrink-0" onerror="this.onerror=null;this.src='${logoFallbackSrc}';">
                    <span class="font-bold text-base tracking-wide whitespace-nowrap sidebar-text ${isExpanded ? 'inline' : 'hidden'}">BAB ESL</span>
                </a>
            </div>
        </div>
        <div class="divider my-0"></div>
        <div class="flex flex-col gap-2 w-full">
    `;

    const buildLink = (href, pageName, iconClass, label, tooltipText, aliases = []) => {
        const tipAttr = isExpanded ? '' : `data-title="${tooltipText}" class="pro-tip w-full block"`;
        const aliasAttr = aliases.length ? ` data-aliases="${aliases.join(',')}"` : '';

        return `
            <div class="w-full">
                <div ${tipAttr}>
                    <a href="${href}" class="side-nav-item side-link" data-page="${pageName}"${aliasAttr}>
                        <span class="active-indicator" aria-hidden="true"></span>
                        <i class="${iconClass} w-5 text-center text-base shrink-0"></i>
                        <span class="sidebar-text ${isExpanded ? 'inline' : 'hidden'} whitespace-nowrap truncate">${label}</span>
                    </a>
                </div>
            </div>
        `;
    };

    if (userRole === "1") {
        navHTML += buildLink(pathToRoot + "user-dashboard.html", "user-dashboard.html", "fa-solid fa-house", "Dashboard", "Dashboard", ["book-view.html"]);
        navHTML += buildLink(pathToRoot + "pages/teachers.html", "teachers.html", "fa-solid fa-chalkboard-user", "Teachers", "Teachers");
    } else if (userRole === "2") {
        navHTML += buildLink(pathToRoot + "index.html", "index.html", "fa-solid fa-house", "Dashboard", "Dashboard");
        navHTML += buildLink(pathToRoot + "pages/my-schedule.html", "my-schedule.html", "fa-solid fa-calendar-days", "My Schedule", "My Schedule", ["teacher-schedule.html"]);
        navHTML += buildLink(pathToRoot + "pages/book-menu.html", "book-menu.html", "fa-solid fa-book", "Books", "Books", ["book-view.html"]);
        navHTML += buildLink(pathToRoot + "pages/lesson-history.html", "lesson-history.html", "fa-solid fa-history", "Lesson history", "Lesson history");
    } else if (userRole === "3") {
        navHTML += buildLink(pathToRoot + "admin-dashboard.html", "admin-dashboard.html", "fa-solid fa-house", "Dashboard", "Dashboard");
        navHTML += buildLink(pathToRoot + "book-manager.html", "book-manager.html", "fa-solid fa-book-open", "Books & Lessons", "Books & Lessons", ["book-view.html", "book-menu.html"]);
        navHTML += buildLink(pathToRoot + "pages/teachers-schedules.html", "teachers-schedules.html", "fa-solid fa-calendar-check", "Teachers", "Teachers", ["admin-schedules.html"]);
    }

    navHTML += `</div>`;

    if (!isMobile) {
        const toggleTipAttr = isExpanded ? '' : `data-title="Expand" class="pro-tip w-full block"`;

        navHTML += `
            <div class="mt-auto pt-3 w-full">
                <div ${toggleTipAttr}>
                    <button type="button" onclick="toggleSidebar()" class="side-nav-item hover:bg-base-200 text-base-content/70 hover:text-base-content">
                        <i class="fa-solid ${isExpanded ? 'fa-angles-left' : 'fa-angles-right'} w-5 text-center text-base shrink-0"></i>
                        <span class="sidebar-text ${isExpanded ? 'inline' : 'hidden'} whitespace-nowrap truncate">${isExpanded ? 'Close' : 'Expand View'}</span>
                    </button>
                </div>
            </div>
        `;
    }

    const placeholder = document.getElementById('navbar-placeholder');
    if (placeholder) {
        placeholder.classList.remove('is-compact', 'is-expanded');
        placeholder.classList.add(isExpanded ? 'is-expanded' : 'is-compact');

        const drawerSide = placeholder.closest('.drawer-side');
        const drawerContainer = placeholder.closest('.drawer');

        const targetWidth = isMobile ? '16rem' : (isExpanded ? '16rem' : '5rem');
        
        if (drawerSide) {
            if (!isMobile) {
                drawerSide.style.width = targetWidth;
                drawerSide.style.transition = 'width 0.3s ease';
                drawerSide.style.setProperty('z-index', '100000', 'important');
                drawerSide.style.setProperty('overflow', 'visible', 'important');
            } else {
                drawerSide.style.width = '';
                drawerSide.style.transition = '';
                drawerSide.style.removeProperty('z-index');
                drawerSide.style.removeProperty('overflow');
            }
        }

        if (!isMobile) {
            placeholder.style.width = targetWidth;
            placeholder.style.transition = 'width 0.3s ease';
            placeholder.style.overflow = 'visible';
        } else {
            placeholder.style.width = '16rem';
            placeholder.style.transition = '';
            placeholder.style.overflow = '';
        }

        if (drawerContainer && !isMobile) {
            const content = drawerContainer.querySelector('.drawer-content');
            if (content) {
                content.style.marginLeft = targetWidth;
                content.style.width = isExpanded ? 'calc(100% - 16rem)' : 'calc(100% - 5rem)';
                content.style.transition = 'margin-left 0.3s ease, width 0.3s ease';
            }
        } else if (drawerContainer && isMobile) {
            const content = drawerContainer.querySelector('.drawer-content');
            if (content) {
                content.style.marginLeft = '0';
                content.style.width = '100%';
            }
        }

        placeholder.innerHTML = navHTML;

        const links = placeholder.querySelectorAll('.side-link[data-page]');
        links.forEach(link => {
            link.classList.remove('bg-primary', 'text-primary-content', 'is-active');
            link.removeAttribute('aria-current');
            const targetPage = link.getAttribute('data-page');
            const aliases = (link.getAttribute('data-aliases') || '').split(',').map(s => s.trim()).filter(Boolean);
            const isDashboardDefault = targetPage === dashboardPageName && (currentPath.endsWith('/') || currentFileName === '');

            if (currentFileName === targetPage || aliases.includes(currentFileName) || isDashboardDefault) {
                link.classList.add('bg-primary', 'text-primary-content', 'is-active');
                link.setAttribute('aria-current', 'page');
            }
        });

        initThemeToggle();
    }
}

function toggleSidebar() {
    const currentState = localStorage.getItem('sidebarState') || 'compact';
    const newState = currentState === 'expanded' ? 'compact' : 'expanded';
    localStorage.setItem('sidebarState', newState);
    loadNavbar();
    window.dispatchEvent(new Event('resize'));
}

function setDashboardTheme(theme, persist = true) {
    const normalizedTheme = String(theme || '').toLowerCase() === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', normalizedTheme);
    document.documentElement.style.colorScheme = normalizedTheme;
    if (document.body) document.body.setAttribute('data-theme', normalizedTheme);
    if (persist) localStorage.setItem('dashboard-theme', normalizedTheme);

    document.querySelectorAll('#theme-checkbox, #global-theme-checkbox').forEach((checkbox) => {
        checkbox.checked = normalizedTheme === 'dark';
    });
    return normalizedTheme;
}
window.setDashboardTheme = setDashboardTheme;

function initThemeToggle() {
    const themeCheckbox = document.getElementById('theme-checkbox');
    const savedTheme = localStorage.getItem('dashboard-theme') || 'light';
    setDashboardTheme(savedTheme, false);
    if (!themeCheckbox || themeCheckbox.dataset.themeBound === 'true') return;

    themeCheckbox.dataset.themeBound = 'true';
    themeCheckbox.onchange = (e) => {
        setDashboardTheme(e.target.checked ? 'dark' : 'light');
    };
}

document.addEventListener('DOMContentLoaded', () => {
    loadNavbar();
    const savedName = localStorage.getItem('teacherName') || localStorage.getItem('username');
    const userDisplay = document.getElementById('username-display');
    if (userDisplay && savedName) {
        userDisplay.innerText = savedName;
    }
});

function logout() {
    localStorage.clear();
    redirectToLogin();
}
