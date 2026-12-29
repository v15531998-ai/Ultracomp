// Плавное появление блоков при прокрутке.
// Если в системе включено «уменьшить движение», ничего не анимируем.
const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (!calm && 'IntersectionObserver' in window) {
  const items = document.querySelectorAll(
    '.band h2, .service, .tariff, .matrix-wrap, .tools li, .steps li, .faq details, .panel'
  );
  const observer = new IntersectionObserver((entries) => {
    let order = 0;
    entries.filter((entry) => entry.isIntersecting).forEach((entry) => {
      const element = entry.target;
      element.style.transitionDelay = `${order++ * 90}ms`;
      element.classList.add('is-visible');
      observer.unobserve(element);
      // после появления убираем служебные классы, чтобы не мешать кликам и hover
      setTimeout(() => {
        element.classList.remove('reveal', 'is-visible');
        element.style.transitionDelay = '';
      }, 1400);
    });
  }, { rootMargin: '0px 0px -40px' });

  items.forEach((element) => {
    // то, что уже видно при загрузке, не прячем
    if (element.getBoundingClientRect().top < window.innerHeight) return;
    element.classList.add('reveal');
    observer.observe(element);
  });
}
