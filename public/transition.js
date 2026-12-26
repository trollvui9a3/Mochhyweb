
(() => {
  // Page transition
  document.addEventListener("click", (e) => {
    const link = e.target.closest("a");

    if (
      !link ||
      link.target === "_blank" ||
      link.hasAttribute("download") ||
      link.origin !== location.origin ||
      link.pathname === location.pathname && link.search === location.search ||
      e.ctrlKey || e.metaKey || e.shiftKey || e.altKey
    ) return;

    e.preventDefault();

    document.body.classList.add("page-leaving");

    setTimeout(() => {
      location.href = link.href;
    }, 300);
  });

  // Scroll reveal
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.12
  });

  document.querySelectorAll(
    ".file-card, .section-heading, .category-row, .upload-card"
  ).forEach((el) => {
    el.classList.add("reveal");
    observer.observe(el);
  });
  // Direction-aware touch motion
let startX = 0;
let startY = 0;

document.addEventListener("touchstart", (e) => {
  startX = e.touches[0].clientX;
  startY = e.touches[0].clientY;
}, { passive: true });

document.addEventListener("touchend", (e) => {
  const dx = e.changedTouches[0].clientX - startX;
  const dy = e.changedTouches[0].clientY - startY;

  if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) {
    document.body.dataset.swipe = dx < 0 ? "left" : "right";
  }
}, { passive: true });
})();
