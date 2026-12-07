(() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const year = document.querySelector('#year');
  if (year) year.textContent = new Date().getFullYear();

  const menuButton = document.querySelector('.menu-button');
  const navLinks = document.querySelector('.nav-links');
  if (menuButton && navLinks) {
    menuButton.addEventListener('click', () => {
      const isOpen = navLinks.classList.toggle('open');
      menuButton.setAttribute('aria-expanded', String(isOpen));
      menuButton.setAttribute('aria-label', isOpen ? 'Close navigation' : 'Open navigation');
      menuButton.textContent = isOpen ? '×' : '☰';
    });
    navLinks.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
      navLinks.classList.remove('open');
      menuButton.setAttribute('aria-expanded', 'false');
      menuButton.setAttribute('aria-label', 'Open navigation');
      menuButton.textContent = '☰';
    }));
  }

  const revealItems = document.querySelectorAll('.reveal');
  if (reducedMotion || !('IntersectionObserver' in window)) {
    revealItems.forEach(item => item.classList.add('is-visible'));
  } else {
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    }), { threshold: .14 });
    revealItems.forEach(item => observer.observe(item));
  }

  const progress = document.querySelector('.progress');
  if (progress) {
    const updateProgress = () => {
      const range = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.width = `${range > 0 ? (window.scrollY / range) * 100 : 0}%`;
    };
    window.addEventListener('scroll', updateProgress, { passive: true });
    updateProgress();
  }

  const fitButtons = document.querySelectorAll('.fit-option');
  const fitResult = document.querySelector('.fit-result');
  fitButtons.forEach(button => button.addEventListener('click', () => {
    fitButtons.forEach(item => item.setAttribute('aria-pressed', 'false'));
    button.setAttribute('aria-pressed', 'true');
    if (fitResult) fitResult.textContent = button.dataset.result;
  }));

  let bagCount = 0;
  const countLabels = document.querySelectorAll('.cart-count');
  const toast = document.querySelector('.toast');
  let toastTimer;
  document.querySelectorAll('.add-to-bag').forEach(button => button.addEventListener('click', () => {
    const size = document.getElementById(button.dataset.size);
    if (!size || !size.value) {
      if (size) {
        size.focus();
        size.setCustomValidity('Choose a size to add this item to the demo bag.');
        size.reportValidity();
        size.addEventListener('change', () => size.setCustomValidity(''), { once: true });
      }
      return;
    }
    bagCount += 1;
    countLabels.forEach(label => { label.textContent = bagCount; });
    if (toast) {
      toast.textContent = `${button.dataset.name} · ${size.value} added to your demo bag.`;
      toast.classList.add('show');
      window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => toast.classList.remove('show'), 2800);
    }
  }));

  const questScene = document.querySelector('.quest-scene');
  const questButtons = [...document.querySelectorAll('.quest-step')];
  const sceneProduct = document.querySelector('.scene-product');
  const sceneTitle = document.querySelector('.scene-title');
  const sceneSubtitle = document.querySelector('.scene-subtitle');
  const sceneNumber = document.querySelector('.scene-number');
  function activateQuest(button) {
    if (!questScene || !button) return;
    questButtons.forEach(item => {
      const active = item === button;
      item.classList.toggle('is-active', active);
      item.setAttribute('aria-pressed', String(active));
    });
    const step = Number(button.dataset.step || 0);
    questScene.dataset.active = String(step);
    if (sceneProduct) {
      sceneProduct.style.opacity = '.35';
      window.setTimeout(() => {
        sceneProduct.src = button.dataset.image;
        sceneProduct.alt = `${button.dataset.title} — InsoleAce product concept render`;
        sceneProduct.style.opacity = '1';
      }, reducedMotion ? 0 : 180);
    }
    if (sceneTitle) sceneTitle.textContent = button.dataset.title;
    if (sceneSubtitle) sceneSubtitle.textContent = button.dataset.caption;
    if (sceneNumber) sceneNumber.textContent = `0${step + 1}`;
    const code = questScene.querySelector('.scene-code');
    if (code) code.textContent = `SEQUENCE 0${step + 1} — 03`;
  }
  questButtons.forEach(button => button.addEventListener('click', () => activateQuest(button)));
  if ('IntersectionObserver' in window && questButtons.length && window.matchMedia('(min-width: 851px)').matches) {
    const questObserver = new IntersectionObserver(entries => {
      const candidate = entries.filter(entry => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (candidate) activateQuest(candidate.target);
    }, { rootMargin: '-38% 0px -38% 0px', threshold: [0, .25, .5, .75] });
    questButtons.forEach(button => questObserver.observe(button));
  }
  const sceneWorld = document.querySelector('.scene-world');
  if (sceneWorld && !reducedMotion && window.matchMedia('(pointer:fine)').matches) {
    sceneWorld.addEventListener('pointermove', event => {
      const box = sceneWorld.getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width - .5;
      const y = (event.clientY - box.top) / box.height - .5;
      sceneWorld.style.setProperty('--pointer-x', `${x * 13}px`);
      sceneWorld.style.setProperty('--pointer-y', `${y * 10}px`);
    });
    sceneWorld.addEventListener('pointerleave', () => {
      sceneWorld.style.setProperty('--pointer-x', '0px');
      sceneWorld.style.setProperty('--pointer-y', '0px');
    });
  }

  const heroStage = document.querySelector('.hero-stage');
  const layerButtons = [...document.querySelectorAll('.layer-callout')];
  const stageStatus = document.querySelector('.stage-status');
  function replayLayerReveal() {
    if (!heroStage) return;
    heroStage.classList.remove('is-playing');
    heroStage.dataset.focus = 'all';
    layerButtons.forEach(button => button.setAttribute('aria-pressed', 'false'));
    void heroStage.offsetWidth;
    heroStage.classList.add('is-playing');
    if (stageStatus) stageStatus.innerHTML = '<i></i> LAYER REVEAL / PLAYING';
    window.setTimeout(() => {
      if (stageStatus) stageStatus.innerHTML = '<i></i> LAYER REVEAL / READY';
    }, reducedMotion ? 0 : 2300);
  }
  const replayButton = document.querySelector('.replay-layers');
  if (replayButton) replayButton.addEventListener('click', replayLayerReveal);
  layerButtons.forEach(button => button.addEventListener('click', () => {
    if (!heroStage) return;
    const layer = button.dataset.layer;
    const isSelected = heroStage.dataset.focus === layer;
    heroStage.dataset.focus = isSelected ? 'all' : layer;
    layerButtons.forEach(item => item.setAttribute('aria-pressed', String(!isSelected && item === button)));
    if (stageStatus) stageStatus.innerHTML = `<i></i> ${isSelected ? 'FULL INSOLE' : `${layer.toUpperCase()} LAYER`} / INSPECTING`;
  }));
})();


