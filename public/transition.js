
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
})();
