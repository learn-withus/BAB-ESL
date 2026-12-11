const API_URL = "https://script.google.com/macros/s/AKfycbwhI1B0aGzDzwthu23R-F_c_Zqb1GEFSUHRMXrP1JFX03D7fxIntTB5-g5cpf__pHtW/exec";

window.addEventListener('DOMContentLoaded', () => {
    const activeUser = localStorage.getItem('teacherName') || localStorage.getItem('username') || localStorage.getItem('name') || localStorage.getItem('currentUser');
    if (activeUser) {
        localStorage.setItem('isLoggedIn', 'true');
    }

    const menuBtn = document.getElementById('menu-btn');
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('overlay');

    if (menuBtn && sidebar && overlay) {
        menuBtn.onclick = () => {
            sidebar.classList.toggle('-translate-x-full');
            sidebar.classList.toggle('active');
            overlay.classList.toggle('hidden');
            overlay.classList.toggle('active');
        };
        overlay.onclick = () => {
            sidebar.classList.add('-translate-x-full');
            sidebar.classList.remove('active');
            overlay.classList.add('hidden');
            overlay.classList.remove('active');
        };
    }

    const nameSpan = document.querySelector('.user-profile span span') || document.querySelector('.user-profile span');
    let storedName = localStorage.getItem('teacherName') || localStorage.getItem('username') || '';

    if (storedName.toLowerCase().startsWith('teacher ')) {
        storedName = storedName.substring(8).trim();
    }

    if (nameSpan && storedName) {
        nameSpan.textContent = "Teacher " + storedName;
    }

    if (storedName) {
        initDashboardData(storedName);
        fetchScheduledSessions();
    } else {
        const tbody = document.getElementById('sessions-table-body');
        if (tbody) {
            tbody.innerHTML = '<tr><td colspan="6" class="text-center py-6 text-base-content/50">Please log in as a teacher to view your schedules.</td></tr>';
        }
    }

    updateClock();
    setInterval(updateClock, 1000);

    const sessionForm = document.getElementById('schedule-session-form');
    if (sessionForm) {
        sessionForm.addEventListener('submit', (e) => {
            e.preventDefault();
            scheduleNewSession(storedName);
        });
    }

    const copyBtn = document.getElementById('copy-link-btn');
    const linkInput = document.getElementById('modal-link-input');
    if (copyBtn && linkInput) {
        copyBtn.addEventListener('click', () => {
            linkInput.select();
            navigator.clipboard.writeText(linkInput.value)
                .then(() => {
                    copyBtn.innerHTML = '<i class="fa-solid fa-check"></i> Copied!';
                    setTimeout(() => { copyBtn.innerHTML = '<i class="fa-solid fa-copy"></i> Copy'; }, 2000);
                })
                .catch(() => showToast("Failed to copy link", "error"));
        });
    }

    const linkModal = document.getElementById('link-modal');
    if (linkModal) {
        linkModal.addEventListener('click', (e) => {
            if (e.target === linkModal) closeLinkModal();
        });
    }

    initBookSearch();
    initThemeToggle();
});

function updateBookingToggleUI(isOpen) {
    const toggle = document.getElementById('topnav-booking-toggle');
    const label = document.getElementById('topnav-booking-label');

    if (!toggle || !label) return;
    toggle.checked = isOpen;

    if (isOpen) {
        label.textContent = "Open";
        label.className = "text-xs font-bold text-success";
    } else {
        label.textContent = "Closed";
        label.className = "text-xs font-bold text-error";
    }
}

function toggleTeacherBookingStatus() {
    const toggle = document.getElementById('topnav-booking-toggle');
    if (!toggle) return;

    const isOpen = toggle.checked;
    updateBookingToggleUI(isOpen);

    const statusString = isOpen ? "open" : "closed";

    if (isOpen) {
        showToast("Student booking is now ACCEPTED.", "success");
    } else {
        showToast("Student booking is now CLOSED.", "error");
    }

    let teacherName = localStorage.getItem('teacherName') || localStorage.getItem('username') || '';
    if (teacherName.toLowerCase().startsWith('teacher ')) {
        teacherName = teacherName.substring(8).trim();
    }

    const cbName = 'toggle_booking_cb_' + Math.round(Math.random() * 1000000);
    window[cbName] = function(res) {
        if (script.parentNode) document.body.removeChild(script);
        delete window[cbName];
    };

    const script = document.createElement('script');
    script.src = `${API_URL}?action=setBookingStatus&teacher=${encodeURIComponent(teacherName)}&status=${encodeURIComponent(statusString)}&callback=${cbName}`;
    document.body.appendChild(script);
}

function initDashboardData(username) {
    loadDynamicLessonSuggestions();
    const cbName = 'init_cb_' + Math.round(Math.random() * 1000000);
    window[cbName] = function(res) {
        if (res && res.status === "success") {
            if (Array.isArray(res.accounts)) {
                const currentUser = res.accounts.find(acc => acc.username.toLowerCase() === username.toLowerCase());
                if (currentUser) {
                    const lessonsContainer = document.getElementById('completed-lessons-text');
                    if (lessonsContainer && currentUser.completedLessons !== undefined) {
                        lessonsContainer.textContent = currentUser.completedLessons + " Lessons";
                    }

                    const statusVal = String(currentUser.bookingStatus || currentUser.booking_status || "open").toLowerCase();
                    const isOpen = statusVal === "open" || statusVal === "accepted" || (!statusVal.includes("closed") && !statusVal.includes("disable"));
                    updateBookingToggleUI(isOpen);
                }

                const studentSelect = document.getElementById('session-student-select');
                if (studentSelect) {
                    studentSelect.innerHTML = '<option value="">Select Student...</option>';
                    res.accounts.forEach(acc => {
                        if (String(acc.role) === "1" || String(acc.role).toLowerCase() === "student") {
                            const opt = document.createElement('option');
                            opt.value = acc.username;
                            opt.textContent = acc.username;
                            studentSelect.appendChild(opt);
                        }
                    });
                }
            }
        }
        if (script.parentNode) document.body.removeChild(script);
        delete window[cbName];
    };

    const script = document.createElement('script');
    script.src = `${API_URL}?action=initDashboard&callback=${cbName}`;
    document.body.appendChild(script);
}

function initBookSearch() {
    const searchInput = document.getElementById('book-search-input') || document.getElementById('lesson-search');
    const suggestionsBox = document.getElementById('search-suggestions') || document.getElementById('search-results');
    const noResultsMsg = document.getElementById('no-results-msg');

    const currentFile = window.location.pathname.split("/").pop();
    if (currentFile === "index.html" || currentFile === "") {
        if (searchInput) {
            const searchContainer = searchInput.closest('.flex') || searchInput.parentElement;
            if (searchContainer) searchContainer.style.display = 'none';
        }
        return;
    }

    if (!searchInput) return;

    if (suggestionsBox) {
        suggestionsBox.style.transition = 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)';
        suggestionsBox.style.transformOrigin = 'top center';
        suggestionsBox.style.opacity = '0';
        suggestionsBox.style.transform = 'translateY(-8px) scale(0.98)';
        suggestionsBox.style.pointerEvents = 'none';
    }

    const cardElements = document.querySelectorAll('.book-card, .menu-tooltip, article, .grid > div, .lesson-card');
    const cards = [];

    cardElements.forEach(card => {
        const titleEl = card.querySelector('h1, h2, h3, h4, .book-title, .btn-title, span.font-bold, strong');
        const descEl = card.querySelector('p, .book-desc, .btn-target, span:not(.font-bold)');
        const linkEl = card.querySelector('a');
        const imgEl = card.querySelector('img');
        const badgeEl = card.querySelector('.badge, span[class*="badge"]');

        const title = titleEl ? titleEl.textContent.trim() : '';
        if (!title || title.toLowerCase() === "lesson library" || title.toLowerCase() === "search lessons") return;

        if (cards.some(c => c.title.toLowerCase() === title.toLowerCase())) return;

        card.style.transition = 'all 0.35s cubic-bezier(0.16, 1, 0.3, 1)';
        card.style.willChange = 'opacity, transform';

        cards.push({
            title: title,
            badge: badgeEl ? badgeEl.textContent.trim() : '',
            description: descEl ? descEl.textContent.trim() : '',
            element: card,
            imgSrc: imgEl ? imgEl.getAttribute('src') : '',
            url: linkEl ? linkEl.getAttribute('href') : ''
        });
    });

    searchInput.addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase().trim();
        let matchCount = 0;

        if (!suggestionsBox) return;
        suggestionsBox.innerHTML = '';

        if (!query) {
            suggestionsBox.style.opacity = '0';
            suggestionsBox.style.transform = 'translateY(-8px) scale(0.98)';
            suggestionsBox.style.pointerEvents = 'none';
            setTimeout(() => {
                if (searchInput.value.trim() === '') suggestionsBox.style.display = 'none';
            }, 300);

            cards.forEach((cardObj, idx) => {
                if (cardObj.element) {
                    cardObj.element.style.display = '';
                    setTimeout(() => {
                        cardObj.element.style.opacity = '1';
                        cardObj.element.style.transform = 'translateY(0) scale(1)';
                    }, idx * 25);
                }
            });
            if (noResultsMsg) noResultsMsg.style.display = 'none';
            return;
        }

        const seenTitles = new Set();
        let visibleIndex = 0;

        cards.forEach(cardObj => {
            const isMatch = cardObj.title.toLowerCase().includes(query) ||
                            cardObj.badge.toLowerCase().includes(query) ||
                            cardObj.description.toLowerCase().includes(query);

            if (cardObj.element) {
                if (isMatch) {
                    cardObj.element.style.display = '';
                    const delay = visibleIndex * 40;
                    visibleIndex++;
                    setTimeout(() => {
                        if (searchInput.value.trim() !== '') {
                            cardObj.element.style.opacity = '1';
                            cardObj.element.style.transform = 'translateY(0) scale(1)';
                        }
                    }, delay);
                } else {
                    cardObj.element.style.opacity = '0';
                    cardObj.element.style.transform = 'translateY(10px) scale(0.96)';
                    setTimeout(() => {
                        if (searchInput.value.trim() !== '') {
                            cardObj.element.style.display = 'none';
                        }
                    }, 300);
                }
            }

            if (isMatch) {
                matchCount++;
                if (!seenTitles.has(cardObj.title)) {
                    seenTitles.add(cardObj.title);
                    const item = document.createElement('div');
                    item.className = 'suggestion-item flex items-center gap-3 px-4 py-3 hover:bg-primary/10 cursor-pointer text-sm border-b border-base-300 last:border-none transition-all duration-200';

                    const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                    const regex = new RegExp(`(${escapedQuery})`, 'gi');
                    const highlightedTitle = cardObj.title.replace(regex, `<span class="text-primary font-bold bg-primary/15 px-1 rounded">$1</span>`);

                    item.innerHTML = `
                        ${cardObj.imgSrc ? `<img src="${cardObj.imgSrc}" class="w-8 h-8 object-cover rounded shrink-0 shadow-sm">` : '<i class="fa-solid fa-book-open text-primary text-base"></i>'}
                        <div class="flex flex-col min-w-0 flex-1">
                            <span class="font-semibold text-xs text-base-content">${highlightedTitle}</span>
                            ${cardObj.description ? `<span class="text-[11px] text-base-content/70 truncate">${cardObj.description}</span>` : ''}
                        </div>
                    `;

                    item.addEventListener('click', () => {
                        searchInput.value = cardObj.title;
                        suggestionsBox.style.opacity = '0';
                        suggestionsBox.style.transform = 'translateY(-8px) scale(0.98)';
                        suggestionsBox.style.pointerEvents = 'none';
                        setTimeout(() => { suggestionsBox.style.display = 'none'; }, 300);

                        if (cardObj.url && cardObj.url !== '#') {
                            window.location.href = cardObj.url;
                        } else {
                            cards.forEach(c => {
                                if (c.element) {
                                    const match = c.title.toLowerCase() === cardObj.title.toLowerCase();
                                    c.element.style.display = match ? '' : 'none';
                                    if (match) {
                                        c.element.style.opacity = '1';
                                        c.element.style.transform = 'translateY(0) scale(1)';
                                    }
                                }
                            });
                        }
                    });
                    suggestionsBox.appendChild(item);
                }
            }
        });

        suggestionsBox.style.display = 'block';
        suggestionsBox.style.pointerEvents = 'auto';
        setTimeout(() => {
            suggestionsBox.style.opacity = '1';
            suggestionsBox.style.transform = 'translateY(0) scale(1)';
        }, 10);

        if (matchCount === 0) {
            if (noResultsMsg) noResultsMsg.style.display = 'block';
            suggestionsBox.innerHTML = `<div class="px-4 py-4 text-xs text-base-content/60 text-center italic">No matching books found</div>`;
        } else {
            if (noResultsMsg) noResultsMsg.style.display = 'none';
        }
    });

    document.addEventListener('click', (e) => {
        if (suggestionsBox && !searchInput.contains(e.target) && !suggestionsBox.contains(e.target)) {
            suggestionsBox.style.opacity = '0';
            suggestionsBox.style.transform = 'translateY(-8px) scale(0.98)';
            suggestionsBox.style.pointerEvents = 'none';
            setTimeout(() => { suggestionsBox.style.display = 'none'; }, 300);
        }
    });
}

function initThemeToggle() {
    const themeCheckbox = document.getElementById('theme-checkbox');
    if (!themeCheckbox) return;

    function updateThemeUI(isDark) {
        const themeName = isDark ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', themeName);
        themeCheckbox.checked = isDark;
    }

    const savedTheme = localStorage.getItem('dashboard-theme') || 'light';
    updateThemeUI(savedTheme === 'dark');

    themeCheckbox.onchange = (e) => {
        const isDark = e.target.checked;
        const newTheme = isDark ? 'dark' : 'light';
        localStorage.setItem('dashboard-theme', newTheme);
        document.documentElement.setAttribute('data-theme', newTheme);
    };
}

async function loadDynamicLessonSuggestions() {
    const datalist = document.getElementById('lesson-suggestions');
    if (!datalist || !window.LessonAPI) return;
    try {
        const result = await LessonAPI.listLessonTopics();
        if (!result || result.status !== 'success') throw new Error(result?.message || 'Could not load lesson topics.');
        const seen = new Set();
        datalist.innerHTML = '';
        (result.topics || []).forEach(topic => {
            const title = topic.bookTitle
                ? `${topic.bookTitle} — ${topic.lessonTitle}`
                : topic.lessonTitle;
            if (!title || seen.has(title)) return;
            seen.add(title);
            const option = document.createElement('option');
            option.value = title;
            datalist.appendChild(option);
        });
    } catch (error) {
        console.warn('Dynamic lesson topic suggestions could not be loaded:', error);
    }
}

function formatLessonTitle(lessonStr) {
    if (!lessonStr) return '';
    return String(lessonStr)
        .replace(/\.[^/.]+$/, '')
        .replace(/[-_]/g, ' ')
        .toLowerCase()
        .replace(/ \w/g, char => char.toUpperCase());
}

function formatFriendlyDate(dateStr) {
    if (!dateStr) return '';
    const parsedDate = new Date(dateStr);
    return isNaN(parsedDate) ? dateStr : parsedDate.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
}

function formatFriendlyTime(timeStr) {
    if (!timeStr) return '';
    const trimmed = timeStr.trim();
    if (/(AM|PM)/i.test(trimmed)) {
        return trimmed;
    }
    const parts = trimmed.split(':');
    if (parts.length < 2) return timeStr;
    let hours = parseInt(parts[0], 10);
    const minutes = parts[1];
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12 || 12;
    return `${hours}:${minutes} ${ampm}`;
}

function convertTo24Hour(timeStr) {
    if (!timeStr) return '';
    let trimmed = String(timeStr).replace(/^['"]/, '').trim();
    if (/^\d{2}:\d{2}$/.test(trimmed)) return trimmed;

    const match = trimmed.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
    if (!match) return '';

    let hours = parseInt(match[1], 10);
    const minutes = match[2];
    const ampm = (match[3] || '').toUpperCase();

    if (ampm === 'PM' && hours < 12) hours += 12;
    if (ampm === 'AM' && hours === 12) hours = 0;

    return `${String(hours).padStart(2, '0')}:${minutes}`;
}

function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container') || document.getElementById('toast-area');
    if (!container) return;
    const toast = document.createElement('div');
    const alertClass = type === 'success' ? 'alert-success' : 'alert-error';
    const iconClass = type === 'success' ? 'fa-circle-check' : 'fa-circle-exclamation';

    toast.className = `alert ${alertClass} text-white shadow-lg text-xs py-3`;
    toast.innerHTML = `<span><i class="fa-solid ${iconClass} mr-2"></i>${message}</span>`;
    container.appendChild(toast);

    setTimeout(() => toast.remove(), 3500);
}

function openLinkModal(url, student = 'N/A', title = 'N/A', date = 'N/A', time = 'N/A') {
    const modal = document.getElementById('link-modal');
    const input = document.getElementById('modal-link-input');
    const joinBtn = document.getElementById('modal-join-btn') || document.getElementById('modal-open-link-btn');

    const studentEl = document.getElementById('modal-detail-student');
    const titleEl = document.getElementById('modal-detail-title');
    const dateEl = document.getElementById('modal-detail-date');
    const timeEl = document.getElementById('modal-detail-time');

    if (studentEl) studentEl.textContent = student;
    if (titleEl) titleEl.textContent = title;
    if (dateEl) dateEl.textContent = date;
    if (timeEl) timeEl.textContent = time;

    if (input) input.value = url;
    if (joinBtn) joinBtn.href = url;
    if (modal) modal.classList.add('modal-open');
}

function closeLinkModal() {
    const modal = document.getElementById('link-modal');
    if (modal) modal.classList.remove('modal-open');
}

function openConfirmModal(onConfirm) {
    const modal = document.getElementById('confirm-modal');
    const confirmBtn = document.getElementById('modal-confirm-btn');
    const cancelBtn = document.getElementById('modal-cancel-btn');
    if (!modal) return;

    modal.classList.add('modal-open');

    const newConfirmBtn = confirmBtn.cloneNode(true);
    const newCancelBtn = cancelBtn.cloneNode(true);
    confirmBtn.parentNode.replaceChild(newConfirmBtn, confirmBtn);
    cancelBtn.parentNode.replaceChild(newCancelBtn, cancelBtn);

    newConfirmBtn.addEventListener('click', () => {
        modal.classList.remove('modal-open');
        if (typeof onConfirm === 'function') onConfirm();
    });

    newCancelBtn.addEventListener('click', () => modal.classList.remove('modal-open'));
    modal.onclick = (e) => { if (e.target === modal) modal.classList.remove('modal-open'); };
}

function updateClock() {
    const now = new Date();
    const timeString = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Manila', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true }).format(now);
    const dateString = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Manila', weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).format(now);

    const timeEl = document.getElementById('ph-time');
    const dateEl = document.getElementById('ph-date');

    if (timeEl && timeEl.textContent !== timeString) timeEl.textContent = timeString;
    if (dateEl && dateEl.textContent !== dateString) dateEl.textContent = dateString;

    const manilaTimeStr = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Manila', hour: 'numeric', minute: 'numeric', second: 'numeric', hour12: false }).format(now);
    const [h, m, s] = manilaTimeStr.split(':').map(Number);

    const minuteDeg = (m * 6) + (s * 0.1);
    const hourDeg = ((h % 12) * 30) + (m * 0.5);

    let clockStyleTag = document.getElementById('live-clock-style');
    if (!clockStyleTag) {
        clockStyleTag = document.createElement('style');
        clockStyleTag.id = 'live-clock-style';
        document.head.appendChild(clockStyleTag);
    }

    clockStyleTag.innerHTML = `
        .analog-clock-mini::before { content:''; position:absolute; width:2px; height:10px; background:var(--fallback-pc,oklch(var(--pc))); top:5px; left:18px; transform-origin:bottom; transform: rotate(${hourDeg}deg); }
        .analog-clock-mini::after { content:''; position:absolute; width:1.5px; height:14px; background:var(--fallback-p,oklch(var(--p))); top:3px; left:18px; transform-origin:bottom; transform: rotate(${minuteDeg}deg); }
    `;
}

function completeClass(username, sessionId, studentName = '', lessonTitle = '', sessionDate = '', sessionTime = '', meetLink = '') {
    const cleanTeacher = String(username || '').replace(/^teacher\s+/i, '').trim();
    const cleanStudent = String(studentName || '').trim();
    const safeStudentParam = cleanStudent && cleanStudent.toLowerCase() !== cleanTeacher.toLowerCase()
        ? cleanStudent
        : '';

    openConfirmModal(() => {
        const callbackName = 'complete_cb_' + Math.round(Math.random() * 1000000);
        window[callbackName] = function(response) {
            if (response && response.status === "success") {
                deleteSession(sessionId, cleanTeacher);
            } else {
                showToast("Failed to update: " + (response ? response.message : "Unknown error"), "error");
            }
            if (script.parentNode) document.body.removeChild(script);
            delete window[callbackName];
        };
        const script = document.createElement('script');
        const query = `action=completeClass&username=${encodeURIComponent(cleanTeacher)}&teacher=${encodeURIComponent(cleanTeacher)}&sessionId=${encodeURIComponent(sessionId || '')}&student=${encodeURIComponent(safeStudentParam)}&lesson=${encodeURIComponent(lessonTitle)}&sessionDate=${encodeURIComponent(sessionDate)}&sessionTime=${encodeURIComponent(sessionTime)}&link=${encodeURIComponent(meetLink)}&callback=${callbackName}`;
        script.src = `${API_URL}?${query}`;
        document.body.appendChild(script);
    });
}

function deleteSession(sessionId, username) {
    const delCallback = 'del_session_cb_' + Math.round(Math.random() * 1000000);
    window[delCallback] = function(res) {
        if (res && res.status === "success") {
            showToast("Class completed!", "success");
            initDashboardData(username);
            fetchScheduledSessions();
        } else {
            showToast("Class completed, but failed to clear session row.", "error");
            fetchScheduledSessions();
        }
        if (script.parentNode) document.body.removeChild(script);
        delete window[delCallback];
    };
    const script = document.createElement('script');
    script.src = `${API_URL}?action=deleteSession&id=${encodeURIComponent(sessionId)}&callback=${delCallback}`;
    document.body.appendChild(script);
}

function autoGenerateMeetUrl() {
    const linkInput = document.getElementById('edit-session-link');
    const sessionId = document.getElementById('edit-session-id').value;
    const newLesson = document.getElementById('edit-session-lesson').value.trim();
    const newDate = document.getElementById('edit-session-date').value;
    const rawTime = document.getElementById('edit-session-time').value;
    const newTime = formatFriendlyTime(rawTime);

    if (linkInput) {
        linkInput.value = "Generating official Google Meet link...";
    }

    showToast("Requesting Google Calendar API...", "success");

    const callbackName = 'autogen_meet_cb_' + Math.round(Math.random() * 1000000);
    window[callbackName] = function(res) {
        if (res && res.status === "success" && res.updatedLink) {
            if (linkInput) {
                linkInput.value = res.updatedLink;
            }
            showToast("Official Google Meet link generated successfully!", "success");
            fetchScheduledSessions();
        } else {
            if (linkInput) linkInput.value = "";
            showToast("Failed to generate link via Calendar API.", "error");
        }
        if (script.parentNode) document.body.removeChild(script);
        delete window[callbackName];
    };

    const script = document.createElement('script');
    script.src = `${API_URL}?action=updateSessionLink&id=${encodeURIComponent(sessionId)}&link=&lesson=${encodeURIComponent(newLesson)}&sessionDate=${encodeURIComponent(newDate)}&sessionTime=${encodeURIComponent(newTime)}&callback=${callbackName}`;
    document.body.appendChild(script);
}

function scheduleNewSession(teacherName) {
    const student = document.getElementById('session-student-select').value;
    const lesson = document.getElementById('session-lesson-input').value.trim();
    const sessionDate = document.getElementById('session-date').value;
    const rawTime = document.getElementById('session-time').value;
    const sessionTime = formatFriendlyTime(rawTime);

    if (!student || !lesson || !sessionDate || !sessionTime) {
        showToast("Please fill out all session details.", "error");
        return;
    }

    const submitBtn = document.getElementById('btn-create-session');
    const btnIcon = document.getElementById('btn-icon');
    const btnText = document.getElementById('btn-text');

    submitBtn.disabled = true;
    if (btnIcon) btnIcon.className = 'fa-solid fa-spinner fa-spin';
    if (btnText) btnText.textContent = 'Generating...';

    const callbackName = 'create_session_cb_' + Math.round(Math.random() * 1000000);
    window[callbackName] = function(resp) {
        submitBtn.disabled = false;
        if (btnIcon) btnIcon.className = 'fa-solid fa-paper-plane';
        if (btnText) btnText.textContent = 'Generate Link';

        if (resp && resp.status === "success") {
            showToast("Google Calendar event & Meet link generated successfully!", "success");
            document.getElementById('schedule-session-form').reset();
            fetchScheduledSessions();
        } else {
            showToast("Failed to schedule session.", "error");
        }
        if (script.parentNode) document.body.removeChild(script);
        delete window[callbackName];
    };

    const script = document.createElement('script');
    script.src = `${API_URL}?action=createSession&teacher=${encodeURIComponent(teacherName)}&student=${encodeURIComponent(student)}&lesson=${encodeURIComponent(lesson)}&sessionDate=${encodeURIComponent(sessionDate)}&sessionTime=${encodeURIComponent(sessionTime)}&callback=${callbackName}`;
    document.body.appendChild(script);
}

function openEditSessionModal(sessionId, currentLesson, currentLink, currentDate, currentTime) {
    document.getElementById('edit-session-id').value = sessionId;
    document.getElementById('edit-session-lesson').value = currentLesson || '';
    document.getElementById('edit-session-link').value = currentLink || '';

    if (currentDate) {
        const d = new Date(currentDate);
        if (!isNaN(d)) {
            document.getElementById('edit-session-date').value = d.toISOString().split('T')[0];
        }
    }

    if (currentTime) {
        document.getElementById('edit-session-time').value = convertTo24Hour(currentTime);
    }

    const modal = document.getElementById('edit-session-modal');
    if (modal) modal.classList.add('modal-open');
}

function closeEditSessionModal() {
    const modal = document.getElementById('edit-session-modal');
    if (modal) modal.classList.remove('modal-open');
}

function saveSessionLink(e) {
    if (e) e.preventDefault();
    const sessionId = document.getElementById('edit-session-id').value;
    const newLesson = document.getElementById('edit-session-lesson').value.trim();
    const newLink = document.getElementById('edit-session-link').value.trim();
    const newDate = document.getElementById('edit-session-date').value;
    const rawTime = document.getElementById('edit-session-time').value;
    const newTime = formatFriendlyTime(rawTime);

    const saveBtn = document.getElementById('save-link-btn');
    if (saveBtn) {
        saveBtn.disabled = true;
        saveBtn.textContent = "Saving...";
    }

    const callbackName = 'update_link_cb_' + Math.round(Math.random() * 1000000);
    window[callbackName] = function(res) {
        if (saveBtn) {
            saveBtn.disabled = false;
            saveBtn.textContent = "Save & Generate Link";
        }

        if (res && res.status === "success") {
            showToast("Session updated successfully!", "success");
            closeEditSessionModal();
            fetchScheduledSessions();
        } else {
            showToast("Failed to save session updates.", "error");
        }
        if (script.parentNode) document.body.removeChild(script);
        delete window[callbackName];
    };

    const script = document.createElement('script');
    script.src = `${API_URL}?action=updateSessionLink&id=${encodeURIComponent(sessionId)}&link=${encodeURIComponent(newLink)}&lesson=${encodeURIComponent(newLesson)}&sessionDate=${encodeURIComponent(newDate)}&sessionTime=${encodeURIComponent(newTime)}&callback=${callbackName}`;
    document.body.appendChild(script);
}

function togglePasswordVisibility() {
    const passwordInput = document.getElementById('password');
    const eyeIcon = document.getElementById('eye-icon');
    const eyeOffIcon = document.getElementById('eye-off-icon');

    if (passwordInput && eyeIcon && eyeOffIcon) {
        const isPassword = passwordInput.type === 'password';
        passwordInput.type = isPassword ? 'text' : 'password';
        eyeIcon.classList.toggle('hidden', isPassword);
        eyeOffIcon.classList.toggle('hidden', !isPassword);
    }
}

if (window.location.pathname.includes('login.html') && localStorage.getItem('isLoggedIn') === 'true') {
    redirectBasedOnRole(String(localStorage.getItem('userRole')));
}

function redirectBasedOnRole(role) {
    const cleanRole = String(role).trim();
    if (cleanRole === "3") {
        window.location.replace("admin-dashboard.html");
    } else if (cleanRole === "2") {
        window.location.replace("index.html");
    } else {
        window.location.replace("user-dashboard.html");
    }
}

function handleLogin(event) {
    if (event) event.preventDefault();

    const user = document.getElementById('username')?.value.trim();
    const pass = document.getElementById('password')?.value.trim();
    const error = document.getElementById('error-msg');
    const btn = document.querySelector('button[type="submit"]');

    if (!user || !pass) {
        if (error) {
            error.innerText = "Please enter both fields";
            error.classList.remove('hidden');
        }
        return;
    }

    if (error) error.classList.add('hidden');
    if (btn) {
        btn.innerText = "Signing in...";
        btn.disabled = true;
    }

    const callbackName = 'google_callback_' + Math.round(Math.random() * 1000000);

    window[callbackName] = function(result) {
        if (result.status === "success") {
            const assignedRole = String(result.role || "1").trim();
            localStorage.setItem('isLoggedIn', 'true');
            localStorage.setItem('teacherName', result.name);
            localStorage.setItem('userRole', assignedRole);
            localStorage.setItem('books', result.books || "");
            redirectBasedOnRole(assignedRole);
        } else {
            if (error) {
                error.innerText = "Invalid username or password";
                error.classList.remove('hidden');
            }
            if (btn) {
                btn.innerText = "Sign In";
                btn.disabled = false;
            }
        }
        if (script.parentNode) document.body.removeChild(script);
        delete window[callbackName];
    };

    const script = document.createElement('script');
    script.src = `${API_URL}?action=login&username=${encodeURIComponent(user)}&password=${encodeURIComponent(pass)}&callback=${callbackName}`;
    document.body.appendChild(script);

    script.onerror = () => {
        if (error) {
            error.innerText = "Connection failed. Check Deployment URL.";
            error.classList.remove('hidden');
        }
        if (btn) {
            btn.innerText = "Sign In";
            btn.disabled = false;
        }
    };
}

function fetchScheduledSessions() {
    let storedName = localStorage.getItem('teacherName') || localStorage.getItem('username') || '';
    if (storedName.toLowerCase().startsWith('teacher ')) {
        storedName = storedName.substring(8).trim();
    }
    const cleanStored = storedName.toLowerCase();

    const callbackName = 'get_sessions_cb_' + Math.round(Math.random() * 1000000);

    window[callbackName] = function(sessions) {
        const tbody = document.getElementById('sessions-table-body');
        const countBadge = document.getElementById('active-class-count-badge');
        if (!tbody) return;
        tbody.innerHTML = '';

        const teacherSessions = Array.isArray(sessions) ? sessions.filter(s => {
            if (!s.teacher) return false;
            let sheetTeacher = String(s.teacher).trim().toLowerCase();
            if (sheetTeacher.startsWith('teacher ')) sheetTeacher = sheetTeacher.substring(8).trim();
            return sheetTeacher === cleanStored || sheetTeacher.includes(cleanStored) || cleanStored.includes(sheetTeacher);
        }) : [];

        const upcomingCountEl = document.getElementById('upcoming-sessions-count');
        const upcomingSubtextEl = document.getElementById('upcoming-sessions-subtext');
        if (countBadge) {
            const count = teacherSessions.length;
            countBadge.textContent = `${count} Active Class${count === 1 ? '' : 'es'}`;
        }
        if (upcomingCountEl) {
            const count = teacherSessions.length;
            upcomingCountEl.textContent = `${count} Session${count === 1 ? '' : 's'}`;
        }
        if (upcomingSubtextEl) {
            const count = teacherSessions.length;
            upcomingSubtextEl.textContent = count === 0 ? 'No upcoming bookings' : `${count} booked class${count === 1 ? '' : 'es'}`;
        }

        teacherSessions.sort((a, b) => {
            const dateA = a.sessionDate ? new Date(a.sessionDate) : new Date(0);
            const dateB = b.sessionDate ? new Date(b.sessionDate) : new Date(0);
            if (!isNaN(dateA) && !isNaN(dateB)) {
                const diff = dateA - dateB;
                if (diff !== 0) return diff;
            }
            const tA = convertTo24Hour(a.sessionTime || '');
            const tB = convertTo24Hour(b.sessionTime || '');
            return tA.localeCompare(tB);
        });

        if (teacherSessions.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" class="text-center py-8 text-base-content/50 text-xs">No scheduled classes found for ' + (storedName || 'your account') + '.</td></tr>';
        } else {
            teacherSessions.forEach(s => {
                const tr = document.createElement('tr');
                tr.className = "hover:bg-base-200/40 transition-colors border-b border-base-200";

                const displayDate = formatFriendlyDate(s.sessionDate);
                const displayTime = formatFriendlyTime(s.sessionTime);
                const displayLesson = formatLessonTitle(s.lesson);

                const escAttr = (v) => String(v || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r?\n/g, '');
                const safeStudent = escAttr(s.student || 'Student');
                const safeLesson = escAttr(s.lesson || '');
                const safeLink = escAttr((s.link || '').trim());
                const safeDate = escAttr(s.sessionDate || '');
                const safeTime = escAttr(s.sessionTime || '');

                const linkBtnHtml = s.link
                    ? `<button type="button" onclick="openLinkModal('${safeLink}', '${safeStudent}', '${safeLesson}', '${displayDate}', '${displayTime}')" class="btn btn-xs btn-primary text-white font-semibold gap-1 whitespace-nowrap"><i class="fa-solid fa-video"></i> Join</button>`
                    : `<span class="text-[10px] text-base-content/40 italic">No Link</span>`;

                const editBtnHtml = `
                    <button type="button" onclick="openEditSessionModal('${s.id}', '${safeLesson}', '${safeLink}', '${safeDate}', '${safeTime}')" class="btn btn-xs btn-outline border-base-300 text-base-content font-semibold gap-1 whitespace-nowrap" title="Edit Lesson or Link">
                        <i class="fa-solid fa-pen-to-square"></i> Edit Link
                    </button>
                `;

                const completeBtnHtml = `
                    <button type="button" onclick="completeClass('${storedName}', '${s.id}', '${safeStudent}', '${safeLesson}', '${safeDate}', '${safeTime}', '${safeLink}')" class="btn btn-xs btn-success text-white font-semibold gap-1 whitespace-nowrap">
                        <i class="fa-solid fa-check"></i> Done
                    </button>
                `;

                tr.innerHTML = `
                    <td class="font-semibold text-xs py-3 whitespace-nowrap">${s.student || 'Student'}</td>
                    <td class="text-xs py-3 max-w-[180px] truncate" title="${displayLesson}">${displayLesson || '-'}</td>
                    <td class="text-xs py-3 text-base-content/70 whitespace-nowrap">${displayDate || '-'}</td>
                    <td class="text-xs py-3 font-medium text-primary whitespace-nowrap">${displayTime || '-'}</td>
                    <td class="text-xs py-3 whitespace-nowrap">
                        <div class="flex items-center justify-center gap-1.5">
                            ${linkBtnHtml}
                            ${editBtnHtml}
                        </div>
                    </td>
                    <td class="text-xs py-3 text-center whitespace-nowrap">
                        ${completeBtnHtml}
                    </td>
                `;
                tbody.appendChild(tr);
            });
        }
        if (script.parentNode) document.body.removeChild(script);
        delete window[callbackName];
    };

    const script = document.createElement('script');
    script.src = `${API_URL}?action=getSessions&callback=${callbackName}`;
    document.body.appendChild(script);
}
