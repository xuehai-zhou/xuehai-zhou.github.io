(() => {
  'use strict';
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];
  const menu = $('.menu');
  const nav = $('#nav');
  const tabs = $$('#nav a');
  function setMenu(open) {
    menu.setAttribute('aria-expanded', open);
    nav.classList.toggle('open', open);
  }
  menu.hidden = false;
  $('.header-row').classList.add('menu-enabled');
  menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  document.addEventListener('click', (e) => {
    if (!menu.contains(e.target)) setMenu(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('open')) {
      setMenu(false);
      menu.focus();
    }
  });
  document.addEventListener('focusin', (e) => {
    if (!e.target.closest('.header-row')) setMenu(false);
  });
  const sections = tabs.map((tab) => $(tab.hash));
  function locationInPage() {
    const edge = $('.topbar').offsetHeight + Math.min(innerHeight * 0.2, 170);
    let current = sections.findLastIndex((section) => section.getBoundingClientRect().top <= edge);
    if (window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2)
      current = sections.length - 1;
    tabs.forEach((tab, i) => {
      if (i === current) tab.setAttribute('aria-current', 'location');
      else tab.removeAttribute('aria-current');
    });
  }
  addEventListener('scroll', locationInPage, { passive: true });
  addEventListener('resize', locationInPage);
  const pubs = $$('.publications li');
  const filters = $$('[data-filter]');
  function filter(value) {
    let n = 0;
    for (const paper of pubs) {
      paper.hidden = !(
        value === 'all' ||
        paper.dataset.type === value ||
        (value === 'selected' && paper.hasAttribute('data-selected'))
      );
      if (!paper.hidden) n++;
    }
    filters.forEach((f) => f.setAttribute('aria-pressed', f.dataset.filter === value));
    $('#results').textContent = n + ' publications shown';
    locationInPage();
  }
  filters.forEach((f) => f.addEventListener('click', () => filter(f.dataset.filter)));
  $('.filters').hidden = false;
  const filterParam = new URLSearchParams(location.search).get('show');
  filter(filters.some((f) => f.dataset.filter === filterParam) ? filterParam : 'selected');

  const theater = $('#theater');
  const player = $('video');
  const description = $('.description');
  const clipButtons = $$('[data-clip]');
  const projects = $$('template[data-project]');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  function loadClip(clip, autoplay) {
    clipButtons.forEach((b) => b.setAttribute('aria-pressed', b.dataset.clip === clip));
    player.pause();
    player.poster = 'media/' + clip + '.jpg';
    player.src = 'media/' + clip + '.mp4';
    player.setAttribute(
      'aria-label',
      {
        'roots-in-ct': 'The growing medium fades away to reveal a soybean root system rotating through 360 degrees',
        scanner: 'A potted soybean passes through a CT scanner',
        slices: 'Successive CT slices of a pot showing root cross sections',
        tracing: 'RootWeave traces the taproot and lateral branches, then shows the 3D skeleton rotating through 360 degrees',
        multimap: 'Tracking and counting strawberries by ripeness in field video',
      }[clip],
    );
    player.load();
    if (autoplay)
      player.play().catch(() => {
        /* Native playback controls remain available. */
      });
  }
  function showProject(project, autoplay) {
    $('#project-title').textContent = project.dataset.name;
    $('#clips').hidden = project.dataset.project !== 'ct';
    description.replaceChildren(project.content.cloneNode(true));
    if (!theater.open) theater.showModal();
    theater.scrollTop = 0;
    loadClip(project.dataset.video, autoplay);
  }
  function projectFromHash() {
    return projects.find((p) => '#' + p.dataset.project === location.hash);
  }
  function followLink() {
    const project = projectFromHash();
    if (project) showProject(project, false);
    else if (theater.open) theater.close();
  }
  $$('.project-open').forEach((link) => {
    link.href = '#' + link.dataset.target;
  });
  $$('.project-open').forEach((link) =>
    link.addEventListener('click', (e) => {
      if (e.button || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
      e.preventDefault();
      history.pushState({ project: true }, '', link.hash);
      showProject(projectFromHash(), !reduce.matches);
    }),
  );
  clipButtons.forEach((b) => b.addEventListener('click', () => loadClip(b.dataset.clip, true)));
  theater.querySelector('.close').addEventListener('click', () => theater.close());
  theater.addEventListener('close', () => {
    player.pause();
    player.removeAttribute('src');
    player.load();
    if (!projectFromHash()) return;
    if (history.state?.project) history.back();
    else {
      history.replaceState(null, '', '#research');
      $('#research').scrollIntoView({ behavior: 'instant' });
    }
  });
  for (const modal of $$('dialog')) {
    modal.addEventListener('click', (e) => {
      if (e.target !== modal) return;
      const rect = modal.getBoundingClientRect();
      if (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      )
        modal.close();
    });
  }
  addEventListener('hashchange', followLink);
  followLink();
  const copy = $('.copy');
  if (navigator.clipboard?.writeText) {
    copy.hidden = false;
    copy.addEventListener('click', async () => {
      const address = $('.contact a').textContent.trim();
      try {
        await navigator.clipboard.writeText(address);
        copy.classList.add('done');
        $('#copied').textContent = 'Email copied';
        setTimeout(() => {
          copy.classList.remove('done');
          $('#copied').textContent = '';
        }, 1900);
      } catch {
        const range = document.createRange();
        range.selectNodeContents($('.contact a'));
        getSelection().removeAllRanges();
        getSelection().addRange(range);
        $('#copied').textContent = 'Address selected. Copy to clipboard manually.';
      }
    });
  }
})();
