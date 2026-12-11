(function () {
  "use strict";

  const DEFAULT_SEQUENCE = [
    "WARM_UP", "VOCABULARY", "READING_ACTIVITY", "LISTENING_ACTIVITY",
    "SPEAKING_PRACTICE", "QUIZ_PRACTICE", "RESOURCES"
  ];
  const SECTION_LABELS = {
    WARM_UP: "Warm-up",
    VOCABULARY: "Vocabulary",
    READING_ACTIVITY: "Reading activity",
    LISTENING_ACTIVITY: "Listening activity",
    RESOURCES: "Resources",
    SPEAKING_PRACTICE: "Speaking practice",
    QUIZ_PRACTICE: "Quiz practice"
  };

  function apiUrl() {
    const value = window.APP_CONFIG && window.APP_CONFIG.LESSON_MASTER_API_URL;
    if (!value || value.indexOf("PASTE_YOUR_") === 0) {
      throw new Error("Lesson Master API URL is not configured. Open scripts/config.js and paste the deployed Apps Script /exec URL.");
    }
    return value;
  }

  function jsonpOnce(action, params, timeoutMs) {
    return new Promise(function (resolve, reject) {
      let url;
      try { url = apiUrl(); } catch (error) { reject(error); return; }
      const callbackName = "lesson_jsonp_" + Date.now() + "_" + Math.floor(Math.random() * 1000000);
      const script = document.createElement("script");
      const query = new URLSearchParams(Object.assign({}, params || {}, {
        action: action, callback: callbackName, _cb: Date.now() + "_" + Math.random().toString(36).slice(2)
      }));
      let timeoutId;
      window[callbackName] = function (result) {
        clearTimeout(timeoutId);
        delete window[callbackName];
        script.remove();
        if (result && (result.ok === false || result.success === false) && !result.status) {
          reject(new Error(result.message || result.error || ("Backend error on " + action)));
          return;
        }
        resolve(result);
      };
      script.onerror = function () {
        clearTimeout(timeoutId);
        delete window[callbackName];
        script.remove();
        reject(new Error("Could not reach the Lesson Master API. Check its deployment URL and access settings."));
      };
      timeoutId = setTimeout(function () {
        delete window[callbackName];
        script.remove();
        reject(new Error("Lesson Master API timed out. Check the Apps Script deployment and authorization."));
      }, timeoutMs || 45000);
      script.src = url + (url.indexOf("?") >= 0 ? "&" : "?") + query.toString();
      document.head.appendChild(script);
    });
  }

  async function jsonp(action, params) {
    try {
      return await jsonpOnce(action, params, 45000);
    } catch (firstErr) {
      await new Promise(function (r) { setTimeout(r, 900); });
      return await jsonpOnce(action, params, 45000);
    }
  }

  function postViaIframe(url, fields) {
    return new Promise(function (resolve, reject) {
      const frameName = "lesson_post_frame_" + Date.now() + "_" + Math.floor(Math.random() * 1000000);
      const frame = document.createElement("iframe");
      frame.name = frameName;
      frame.style.display = "none";
      const form = document.createElement("form");
      form.method = "POST";
      form.action = url;
      form.target = frameName;
      form.style.display = "none";

      Object.keys(fields).forEach(function (key) {
        const input = document.createElement("input");
        input.type = "hidden";
        input.name = key;
        input.value = typeof fields[key] === "string" ? fields[key] : JSON.stringify(fields[key]);
        form.appendChild(input);
      });

      let submitted = false;
      let settled = false;
      const cleanup = function () {
        setTimeout(function () {
          if (form.parentNode) form.remove();
          if (frame.parentNode) frame.remove();
        }, 400);
      };
      const timeoutId = setTimeout(function () {
        if (settled) return;
        settled = true;
        cleanup();
        reject(new Error("Save request timed out. Please check the Apps Script deployment."));
      }, 30000);

      frame.onload = function () {
        if (!submitted || settled) return;
        settled = true;
        clearTimeout(timeoutId);
        cleanup();
        resolve({ status: "submitted" });
      };
      frame.onerror = function () {
        if (!submitted || settled) return;
        settled = true;
        clearTimeout(timeoutId);
        cleanup();
        reject(new Error("Save request failed in iframe POST."));
      };

      document.body.appendChild(frame);
      document.body.appendChild(form);
      setTimeout(function () {
        submitted = true;
        try {
          form.submit();
        } catch (error) {
          if (!settled) { settled = true; clearTimeout(timeoutId); cleanup(); reject(error); }
        }
      }, 80);
    });
  }

  // Prefer fetch POST so server errors or HTML auth walls are caught immediately,
  // falling back to hidden iframe POST only when CORS blocks reading the response.
  async function post(body) {
    const url = apiUrl();
    const fields = Object.assign({}, body);
    if (fields.payload && typeof fields.payload !== "string") {
      fields.payload = JSON.stringify(fields.payload);
    }

    const encoded = new URLSearchParams();
    Object.keys(fields).forEach(function (key) {
      if (fields[key] !== undefined && fields[key] !== null) {
        encoded.set(key, typeof fields[key] === "string" ? fields[key] : JSON.stringify(fields[key]));
      }
    });

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
        body: encoded.toString()
      });
      const text = await response.text();
      if (!response.ok) {
        throw new Error("Save failed (HTTP " + response.status + "): " + text.slice(0, 180));
      }
      if (/<!doctype html>|<html/i.test(text) && /accounts\.google\.com|ServiceLogin/i.test(text)) {
        throw new Error("Apps Script requires sign-in. Set Web App 'Who has access' to 'Anyone'.");
      }
      try {
        const parsed = JSON.parse(text);
        if (parsed && (parsed.status === "error" || parsed.ok === false || parsed.success === false)) {
          throw new Error(parsed.message || parsed.error || "Apps Script returned an error on save.");
        }
        return parsed;
      } catch (parseErr) {
        if (parseErr && /Apps Script|Save failed/i.test(parseErr.message)) throw parseErr;
        return { status: "ok", raw: text };
      }
    } catch (fetchErr) {
      if (fetchErr && /Apps Script requires sign-in|Save failed \(HTTP|Apps Script returned an error/i.test(fetchErr.message)) {
        throw fetchErr;
      }
      return postViaIframe(url, fields);
    }
  }

  function slugify(value) {
    return String(value || "").toLowerCase().trim()
      .replace(/\.html?$/i, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (char) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char];
    });
  }

  function sanitizeHtml(html) {
    const parser = new DOMParser();
    const doc = parser.parseFromString("<div>" + String(html || "") + "</div>", "text/html");
    const root = doc.body.firstElementChild;
    const allowed = new Set(["P", "DIV", "BR", "STRONG", "B", "EM", "I", "U", "S", "UL", "OL", "LI", "H1", "H2", "H3", "H4", "BLOCKQUOTE", "PRE", "CODE", "A", "IMG", "TABLE", "THEAD", "TBODY", "TR", "TH", "TD", "HR", "SPAN", "IFRAME"]);
    function clean(node) {
      Array.from(node.childNodes).forEach(function (child) {
        if (child.nodeType === Node.ELEMENT_NODE) {
          if (!allowed.has(child.tagName)) {
            const textNode = doc.createTextNode(child.textContent || "");
            child.replaceWith(textNode);
            return;
          }
          Array.from(child.attributes).forEach(function (attr) {
            const name = attr.name.toLowerCase();
            if (child.tagName === "A" && name === "href") {
              const href = String(attr.value || "").trim();
              if (/^(https?:|mailto:)/i.test(href)) child.setAttribute("href", href);
              else child.removeAttribute("href");
            } else if (child.tagName === "IMG" && name === "src") {
              const src = String(attr.value || "").trim();
              if (/^(https?:|data:image\/(png|jpeg|jpg|webp|gif);base64,)/i.test(src)) child.setAttribute("src", src);
              else child.removeAttribute("src");
            } else if (child.tagName === "IFRAME" && name === "src") {
              const src = String(attr.value || "").trim();
              if (/^https:\/\/(www\.)?(youtube-nocookie\.com|youtube\.com)\/embed\/[A-Za-z0-9_-]{11}/i.test(src)) {
                child.setAttribute("src", src);
              } else {
                child.removeAttribute("src");
              }
            } else if (child.tagName === "IFRAME" && ["title", "allow", "referrerpolicy", "allowfullscreen", "loading"].includes(name)) {
              // Keep safe iframe attributes
            } else if (child.tagName === "DIV" && ["class", "data-youtube-id", "data-url"].includes(name)) {
              // Keep embed wrapper metadata
            } else if (child.tagName === "IMG" && ["alt", "width", "height"].includes(name)) {
              // Keep harmless image display metadata.
            } else if (child.tagName === "SPAN" && name === "style") {
              const safeRules = [];
              const allowedStyles = {
                color: /^(#[0-9a-f]{3,8}|rgba?\([0-9\s.,%]+\)|[a-z]{1,24})$/i,
                "background-color": /^(#[0-9a-f]{3,8}|rgba?\([0-9\s.,%]+\)|[a-z]{1,24})$/i,
                "font-size": /^(\d+(\.\d+)?(px|pt|em|rem|%)|small|medium|large|x-small|x-large)$/i,
                "font-weight": /^(normal|bold|[1-9]00)$/i,
                "font-style": /^(normal|italic|oblique)$/i,
                "text-decoration": /^(none|underline|line-through|overline)$/i,
                "text-align": /^(left|right|center|justify)$/i
              };
              String(attr.value || "").split(";").forEach(function(rule) {
                const separator = rule.indexOf(":");
                if (separator < 1) return;
                const property = rule.slice(0, separator).trim().toLowerCase();
                const value = rule.slice(separator + 1).trim();
                if (allowedStyles[property] && allowedStyles[property].test(value)) {
                  safeRules.push(property + ": " + value);
                }
              });
              if (safeRules.length) child.setAttribute("style", safeRules.join("; "));
              else child.removeAttribute("style");
            } else {
              child.removeAttribute(attr.name);
            }
          });
          if (child.tagName === "A") child.setAttribute("rel", "noopener noreferrer");
          clean(child);
        } else if (child.nodeType !== Node.TEXT_NODE) {
          child.remove();
        }
      });
    }
    clean(root);
    return root.innerHTML;
  }

  function listBooks() { return jsonp("listBooks", {}); }
  function listLessonTopics() { return jsonp("listLessonTopics", {}); }
  function getBookData(bookKey) { return jsonp("getBookData", { bookKey: bookKey }); }
  function getBookCover(bookKey) { return jsonp("getBookCover", { bookKey: bookKey }); }
  async function createBook(payload) { return post({ action: "createBook", payload: payload }); }
  async function saveBook(payload) { return post({ action: "saveBook", payload: payload }); }
  async function deleteBook(bookKey) { return post({ action: "deleteBook", bookKey: bookKey }); }
  async function saveLesson(bookKey, lesson) { return post({ action: "saveLesson", bookKey: bookKey, payload: lesson }); }
  async function deleteLesson(bookKey, lessonId) { return post({ action: "deleteLesson", bookKey: bookKey, lessonId: lessonId }); }
  async function reorderLessons(bookKey, lessonIds) {
    try {
      const res = await jsonp("reorderLessons", { bookKey: bookKey, lessonIds: JSON.stringify(lessonIds) });
      if (res && res.status === "success") return res;
      if (res && res.status === "error" && !/Unknown action/i.test(res.message || "")) {
        throw new Error(res.message || "Could not reorder lessons.");
      }
    } catch (err) {
      if (err && !/Unknown action/i.test(err.message || "")) throw err;
    }
    return post({ action: "reorderLessons", bookKey: bookKey, lessonIds: JSON.stringify(lessonIds) });
  }

  window.DEFAULT_SEQUENCE = DEFAULT_SEQUENCE;
  window.LESSON_SECTION_LABELS = SECTION_LABELS;
  window.LessonAPI = {
    apiUrl: apiUrl, jsonp: jsonp, post: post, slugify: slugify,
    escapeHtml: escapeHtml, sanitizeHtml: sanitizeHtml,
    listBooks: listBooks, listLessonTopics: listLessonTopics,
    getBookData: getBookData, getBookCover: getBookCover,
    createBook: createBook, saveBook: saveBook, deleteBook: deleteBook,
    saveLesson: saveLesson, deleteLesson: deleteLesson, reorderLessons: reorderLessons
  };
})();