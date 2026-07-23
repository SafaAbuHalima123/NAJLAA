/* =========================================================
   main.js — أُفُق للسياحة والسفر
   =========================================================
   المحتويات:
   1) إعدادات عامة وتخزين الحالة (Theme / Language / Session)
   2) نظام تبديل الألوان (Theme Switcher)
   3) نظام تبديل اللغة (Language Switcher) + RTL/LTR
   4) قائمة التنقل للجوال + تمييز الرابط النشط
   5) حركات الظهور عند التمرير (Scroll Reveal) + زر الرجوع للأعلى
   6) نظام Toast للتنبيهات
   7) محرك التحقق من صحة النماذج (Form Validation Engine)
   8) منطق صفحة تسجيل الدخول / إنشاء حساب
   9) منطق صفحة طلب الحجز
   10) منطق صفحة تواصل معنا
   11) تذييل الصفحة: سنة النشر التلقائية + حالة تسجيل الدخول في الناف بار
   ========================================================= */

(function () {
  "use strict";

  /* ---------------------------------------------------------
     1) إعدادات عامة
  --------------------------------------------------------- */
  const STORAGE_KEYS = {
    THEME: "ofoq_theme",
    LANG: "ofoq_lang",
    SESSION: "ofoq_session", // تخزين تجريبي لجلسة المستخدم في المتصفح (Front-end demo)
    USERS: "ofoq_users_demo" // قاعدة بيانات وهمية بالمتصفح تُستخدم فقط عند عدم توفر سيرفر PHP
  };

  const THEMES = ["horizon", "forest", "sunset", "night"];
  const DEFAULT_THEME = "horizon";
  const DEFAULT_LANG = "ar";

  /* ---------------------------------------------------------
     2) نظام تبديل الألوان (Theme Switcher)
     - يحفظ الاختيار في localStorage فيبقى نفس اللون بكل الصفحات
  --------------------------------------------------------- */
  function getSavedTheme() {
    return localStorage.getItem(STORAGE_KEYS.THEME) || DEFAULT_THEME;
  }

  function applyTheme(theme) {
    if (!THEMES.includes(theme)) theme = DEFAULT_THEME;
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem(STORAGE_KEYS.THEME, theme);

    // تحديث النقطة النشطة في شريط اختيار الألوان إن وُجد
    document.querySelectorAll(".theme-dot").forEach((dot) => {
      dot.classList.toggle("active", dot.dataset.t === theme);
    });
  }

  function initThemeSwitcher() {
    applyTheme(getSavedTheme());

    // زر دائري يبدّل بين الثيمات تباعاً بضغطة واحدة (اختصار سريع)
    const cycleBtn = document.getElementById("themeCycleBtn");
    if (cycleBtn) {
      cycleBtn.addEventListener("click", () => {
        const current = getSavedTheme();
        const nextIndex = (THEMES.indexOf(current) + 1) % THEMES.length;
        applyTheme(THEMES[nextIndex]);
        showToast(
          t("theme.changed") || (currentLang() === "ar" ? "تم تغيير لون الموقع" : "Theme updated")
        );
      });
    }

    // نقاط اختيار اللون المباشرة (إن وُجدت في أي صفحة)
    document.querySelectorAll(".theme-dot").forEach((dot) => {
      dot.addEventListener("click", () => applyTheme(dot.dataset.t));
    });
  }

  /* ---------------------------------------------------------
     3) نظام تبديل اللغة (Language Switcher)
     - يبدّل كل النصوص التي تحمل data-i18n
     - يبدّل اتجاه الصفحة (rtl/ltr) والخط المناسب
  --------------------------------------------------------- */
  function currentLang() {
    return localStorage.getItem(STORAGE_KEYS.LANG) || DEFAULT_LANG;
  }

  function t(key) {
    const lang = currentLang();
    return (translations[lang] && translations[lang][key]) || key;
  }

  function applyLanguage(lang) {
    if (!translations[lang]) lang = DEFAULT_LANG;
    localStorage.setItem(STORAGE_KEYS.LANG, lang);

    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";

    // كل نص عادي
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (translations[lang][key] !== undefined) {
        el.textContent = translations[lang][key];
      }
    });

    // نصوص placeholder داخل الحقول
    document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
      const key = el.getAttribute("data-i18n-placeholder");
      if (translations[lang][key] !== undefined) {
        el.setAttribute("placeholder", translations[lang][key]);
      }
    });

    // تحديث زر تبديل اللغة نفسه ليعرض اللغة البديلة
    document.querySelectorAll(".lang-btn").forEach((btn) => {
      btn.textContent = lang === "ar" ? "EN" : "AR";
    });
  }

  function initLanguageSwitcher() {
    applyLanguage(currentLang());

    document.querySelectorAll(".lang-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const next = currentLang() === "ar" ? "en" : "ar";
        applyLanguage(next);
      });
    });
  }

  /* ---------------------------------------------------------
     4) قائمة التنقل للجوال + تمييز الرابط النشط
  --------------------------------------------------------- */
  function initNavbar() {
    const burger = document.getElementById("burgerBtn");
    const links = document.getElementById("navLinks");
    if (burger && links) {
      burger.addEventListener("click", () => {
        links.classList.toggle("open");
        burger.setAttribute(
          "aria-expanded",
          links.classList.contains("open") ? "true" : "false"
        );
      });
      // إغلاق القائمة عند اختيار رابط (تجربة أفضل على الجوال)
      links.querySelectorAll("a").forEach((a) =>
        a.addEventListener("click", () => links.classList.remove("open"))
      );
    }

    // تمييز الصفحة الحالية في شريط التنقل
    const current = location.pathname.split("/").pop() || "index.html";
    document.querySelectorAll(".nav-links a[href]").forEach((a) => {
      if (a.getAttribute("href") === current) a.classList.add("active");
    });
  }

  /* ---------------------------------------------------------
     5) حركات الظهور عند التمرير + زر الرجوع للأعلى
  --------------------------------------------------------- */
  function initScrollReveal() {
    const items = document.querySelectorAll(".reveal");
    if (!items.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15 }
    );

    items.forEach((el) => observer.observe(el));
  }

  function initBackToTop() {
    const btn = document.getElementById("backTopBtn");
    if (!btn) return;
    window.addEventListener("scroll", () => {
      btn.classList.toggle("show", window.scrollY > 500);
    });
    btn.addEventListener("click", () =>
      window.scrollTo({ top: 0, behavior: "smooth" })
    );
  }

  /* ---------------------------------------------------------
     6) نظام Toast للتنبيهات السريعة
  --------------------------------------------------------- */
  let toastTimer = null;
  function showToast(message, type = "success") {
    let toast = document.getElementById("globalToast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "globalToast";
      toast.className = "toast";
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 3200);
  }

  /* ---------------------------------------------------------
     7) محرك التحقق من صحة النماذج (Form Validation Engine)
     - يعمل بشكل عام على أي حقل يحمل خاصية data-rule
     - القيم الممكنة لـ data-rule: required | email | phone | min:N | match:#id
     - يمكن دمج عدة قواعد مفصولة بـ "|" مثال: required|min:8
  --------------------------------------------------------- */
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const PHONE_RE = /^[\d+\-\s]{8,15}$/;

  function validateField(field) {
    const rules = (field.getAttribute("data-rule") || "").split("|").filter(Boolean);
    const wrapper = field.closest(".field");
    let message = "";
    let value = field.type === "checkbox" ? field.checked : field.value.trim();

    for (const rule of rules) {
      const [name, param] = rule.split(":");

      if (name === "required" && (value === "" || value === false)) {
        message = t("validate.required");
        break;
      }
      if (name === "email" && value && !EMAIL_RE.test(value)) {
        message = t("validate.email");
        break;
      }
      if (name === "phone" && value && !PHONE_RE.test(value)) {
        message = t("validate.phone");
        break;
      }
      if (name === "min" && value && value.length < Number(param)) {
        message = t("validate.min");
        break;
      }
      if (name === "select" && (value === "" || value === null)) {
        message = t("validate.select");
        break;
      }
      if (name === "match") {
        const target = document.querySelector(param);
        if (target && target.value !== value) {
          message = t("validate.match");
          break;
        }
      }
      if (name === "terms" && value === false) {
        message = t("validate.terms");
        break;
      }
    }

    if (wrapper) {
      wrapper.classList.toggle("invalid", !!message);
      wrapper.classList.toggle("valid", !message && rules.length > 0 && value !== "");
      const errorEl = wrapper.querySelector("small.error");
      if (errorEl) errorEl.textContent = message;
    }
    return message === "";
  }

  // يتحقق من كل الحقول داخل نموذج ويعيد true فقط إذا كانت كلها صحيحة
  function validateForm(form) {
    let valid = true;
    form.querySelectorAll("[data-rule]").forEach((field) => {
      if (!validateField(field)) valid = false;
    });
    return valid;
  }

  // ربط التحقق اللحظي (أثناء الكتابة/عند مغادرة الحقل) بكل نماذج الصفحة
  function bindLiveValidation(form) {
    form.querySelectorAll("[data-rule]").forEach((field) => {
      field.addEventListener("blur", () => validateField(field));
      field.addEventListener("input", () => {
        // إعادة التحقق فقط إذا كان الحقل قد أظهر خطأ من قبل (لتجربة أقل إزعاجاً)
        if (field.closest(".field")?.classList.contains("invalid")) {
          validateField(field);
        }
      });
    });
  }

  /* ---------------------------------------------------------
     مساعد عام: إرسال بيانات إلى ملف PHP عبر fetch
     - يُستخدم بعد رفع الموقع على استضافة تدعم PHP
     - إن فشل الاتصال (مثلاً أثناء التشغيل محلياً بدون سيرفر) نُرجع خطأ
       ليتم التعامل معه والتحويل تلقائياً لوضع العرض التجريبي (Demo Mode)
  --------------------------------------------------------- */
  async function sendToServer(endpoint, data) {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error("server_error");
    return res.json();
  }

  /* ---------------------------------------------------------
     8) منطق صفحة تسجيل الدخول / إنشاء حساب
  --------------------------------------------------------- */
  function initAuthPage() {
    const loginForm = document.getElementById("loginForm");
    const registerForm = document.getElementById("registerForm");
    if (!loginForm && !registerForm) return;

    // ----- التبديل بين تبويب الدخول وتبويب إنشاء الحساب -----
    const tabButtons = document.querySelectorAll(".tab-btn");
    tabButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        tabButtons.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        document.querySelectorAll(".form-panel").forEach((p) => p.classList.remove("active"));
        document.getElementById(btn.dataset.target).classList.add("active");
      });
    });
    document.querySelectorAll("[data-switch-tab]").forEach((link) => {
      link.addEventListener("click", (e) => {
        e.preventDefault();
        document.querySelector(`.tab-btn[data-target="${link.dataset.switchTab}"]`)?.click();
      });
    });

    // ----- مؤشر قوة كلمة المرور (لصفحة إنشاء الحساب) -----
    const pwField = document.getElementById("regPassword");
    const pwBar = document.getElementById("pwStrengthBar");
    const pwLabel = document.getElementById("pwStrengthLabel");
    if (pwField && pwBar) {
      pwField.addEventListener("input", () => {
        const val = pwField.value;
        let score = 0;
        if (val.length >= 8) score++;
        if (/[A-Z]/.test(val) && /[a-z]/.test(val)) score++;
        if (/\d/.test(val)) score++;
        if (/[^A-Za-z0-9]/.test(val)) score++;

        const levels = [
          { width: "0%", color: "transparent", label: "" },
          { width: "30%", color: "#E24C4C", label: t("register.pw_weak") },
          { width: "60%", color: "#E3B23C", label: t("register.pw_medium") },
          { width: "85%", color: "#3FAE6A", label: t("register.pw_medium") },
          { width: "100%", color: "#2B8A54", label: t("register.pw_strong") }
        ];
        const lvl = levels[score];
        pwBar.style.width = lvl.width;
        pwBar.style.background = lvl.color;
        if (pwLabel) pwLabel.textContent = lvl.label;
      });
    }

    // ----- إرسال نموذج تسجيل الدخول -----
    if (loginForm) {
      bindLiveValidation(loginForm);
      loginForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (!validateForm(loginForm)) return;

        const payload = {
          email: loginForm.email.value.trim(),
          password: loginForm.password.value
        };

        const submitBtn = loginForm.querySelector("button[type=submit]");
        setLoading(submitBtn, true);

        try {
          // المحاولة الأولى: الاتصال بملف PHP الحقيقي على السيرفر
          const result = await sendToServer("../php/login.php", payload);
          handleAuthSuccess(result.user || { name: payload.email.split("@")[0], email: payload.email });
        } catch (err) {
          // وضع العرض التجريبي: تحقق من "قاعدة بيانات" localStorage عند عدم وجود سيرفر PHP
          const users = JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS) || "[]");
          const found = users.find((u) => u.email === payload.email && u.password === payload.password);
          if (found) {
            handleAuthSuccess(found);
          } else {
            showFormAlert(loginForm, t("login.error"), "error");
          }
        } finally {
          setLoading(submitBtn, false);
        }
      });
    }

    // ----- إرسال نموذج إنشاء الحساب -----
    if (registerForm) {
      bindLiveValidation(registerForm);
      registerForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (!validateForm(registerForm)) return;

        const payload = {
          name: registerForm.fullName.value.trim(),
          email: registerForm.email.value.trim(),
          phone: registerForm.phone.value.trim(),
          password: registerForm.password.value
        };

        const submitBtn = registerForm.querySelector("button[type=submit]");
        setLoading(submitBtn, true);

        try {
          const result = await sendToServer("../php/register.php", payload);
          handleAuthSuccess(result.user || payload);
        } catch (err) {
          // وضع العرض التجريبي: نخزن المستخدم داخل localStorage (كلمة المرور هنا نصية
          // فقط لغرض العرض التجريبي في المتصفح — في السيرفر الحقيقي تُستخدم
          // password_hash()/password_verify() داخل php/register.php و php/login.php)
          const users = JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS) || "[]");
          if (users.some((u) => u.email === payload.email)) {
            showFormAlert(registerForm, currentLang() === "ar" ? "هذا البريد مسجل مسبقاً" : "This email is already registered", "error");
            return;
          }
          users.push(payload);
          localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
          showFormAlert(registerForm, t("register.success"), "success");
          setTimeout(() => handleAuthSuccess(payload), 900);
        } finally {
          setLoading(submitBtn, false);
        }
      });
    }
  }

  function handleAuthSuccess(user) {
    localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(user));
    showToast(t("login.success"));
    setTimeout(() => (window.location.href = "index.html"), 1000);
  }

  /* ---------------------------------------------------------
     9) منطق صفحة طلب الحجز
  --------------------------------------------------------- */
  function initBookingPage() {
    const form = document.getElementById("bookingForm");
    if (!form) return;

    bindLiveValidation(form);

    // مؤشر الخطوات: ينتقل تلقائياً حسب تقدم تعبئة النموذج (تجربة بصرية فقط)
    const steps = document.querySelectorAll(".step");
    form.addEventListener("input", () => {
      const filledCount = [...form.querySelectorAll("input,select,textarea")].filter(
        (f) => (f.type === "checkbox" ? f.checked : f.value.trim() !== "")
      ).length;
      const total = form.querySelectorAll("input,select,textarea").length;
      const ratio = filledCount / total;
      steps.forEach((s, i) => {
        s.classList.toggle("active", ratio > i / steps.length || (i === 0));
      });
    });

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!validateForm(form)) {
        showToast(currentLang() === "ar" ? "يرجى مراجعة الحقول المطلوبة" : "Please review the required fields", "error");
        return;
      }

      const payload = Object.fromEntries(new FormData(form).entries());
      const submitBtn = form.querySelector("button[type=submit]");
      setLoading(submitBtn, true);

      try {
        await sendToServer("../php/booking.php", payload);
      } catch (err) {
        // Demo mode: نحفظ الطلب محلياً فقط لإظهار آلية العمل بدون سيرفر
        const bookings = JSON.parse(localStorage.getItem("ofoq_bookings_demo") || "[]");
        bookings.push({ ...payload, date_submitted: new Date().toISOString() });
        localStorage.setItem("ofoq_bookings_demo", JSON.stringify(bookings));
      } finally {
        setLoading(submitBtn, false);
      }

      showFormAlert(form, t("booking.success"), "success");
      form.reset();
      steps.forEach((s, i) => s.classList.toggle("active", i === 0));
      form.querySelectorAll(".field").forEach((f) => f.classList.remove("valid", "invalid"));
    });
  }

  /* ---------------------------------------------------------
     10) منطق صفحة تواصل معنا
  --------------------------------------------------------- */
  function initContactPage() {
    const form = document.getElementById("contactForm");
    if (!form) return;

    bindLiveValidation(form);

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!validateForm(form)) return;

      const payload = Object.fromEntries(new FormData(form).entries());
      const submitBtn = form.querySelector("button[type=submit]");
      setLoading(submitBtn, true);

      try {
        await sendToServer("../php/contact.php", payload);
      } catch (err) {
        const messages = JSON.parse(localStorage.getItem("ofoq_messages_demo") || "[]");
        messages.push({ ...payload, date_submitted: new Date().toISOString() });
        localStorage.setItem("ofoq_messages_demo", JSON.stringify(messages));
      } finally {
        setLoading(submitBtn, false);
      }

      showFormAlert(form, t("contact.success"), "success");
      form.reset();
      form.querySelectorAll(".field").forEach((f) => f.classList.remove("valid", "invalid"));
    });
  }

  /* ---------------------------------------------------------
     مساعدات عامة للنماذج
  --------------------------------------------------------- */
  function setLoading(btn, isLoading) {
    if (!btn) return;
    btn.disabled = isLoading;
    btn.dataset.originalText = btn.dataset.originalText || btn.textContent;
    btn.textContent = isLoading
      ? currentLang() === "ar"
        ? "جاري الإرسال..."
        : "Sending..."
      : btn.dataset.originalText;
  }

  function showFormAlert(form, message, type) {
    let alertBox = form.querySelector(".alert");
    if (!alertBox) {
      alertBox = document.createElement("div");
      alertBox.className = "alert";
      form.prepend(alertBox);
    }
    alertBox.className = `alert show alert-${type}`;
    alertBox.textContent = message;
    alertBox.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  /* ---------------------------------------------------------
     11) تذييل الصفحة: سنة النشر التلقائية + حالة الجلسة في الناف بار
  --------------------------------------------------------- */
  function initFooterYear() {
    document.querySelectorAll("[data-year]").forEach((el) => {
      el.textContent = new Date().getFullYear();
    });
  }

  function initSessionUI() {
    const session = JSON.parse(localStorage.getItem(STORAGE_KEYS.SESSION) || "null");
    const loginLink = document.getElementById("navLoginLink");
    const userChip = document.getElementById("userChip");
    const userNameEl = document.getElementById("userChipName");
    const userAvatarEl = document.getElementById("userChipAvatar");
    const logoutBtn = document.getElementById("logoutBtn");

    if (session && userChip) {
      if (loginLink) loginLink.style.display = "none";
      userChip.classList.add("show");
      const name = session.name || session.email || "User";
      if (userNameEl) userNameEl.textContent = name.split(" ")[0];
      if (userAvatarEl) userAvatarEl.textContent = name.trim().charAt(0).toUpperCase();
    }

    if (logoutBtn) {
      logoutBtn.addEventListener("click", () => {
        localStorage.removeItem(STORAGE_KEYS.SESSION);
        showToast(currentLang() === "ar" ? "تم تسجيل الخروج" : "Logged out successfully");
        setTimeout(() => (window.location.href = "index.html"), 700);
      });
    }
  }

  /* ---------------------------------------------------------
     تشغيل كل الوظائف عند تحميل الصفحة
  --------------------------------------------------------- */
  document.addEventListener("DOMContentLoaded", () => {
    initThemeSwitcher();
    initLanguageSwitcher();
    initNavbar();
    initScrollReveal();
    initBackToTop();
    initFooterYear();
    initSessionUI();
    initAuthPage();
    initBookingPage();
    initContactPage();
  });
})();
