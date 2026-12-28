// 画面に入った要素に class="in" を付けるだけ。動きの内容は style.css の「動き」
{
  const root = document.documentElement;
  const hero = document.querySelector('.hero');
  const toTop = document.querySelector('.to-top');
  const menu = document.querySelector('.menu');
  const links = [...menu.querySelectorAll('a')];
  const chapter = a => document.querySelector(a.getAttribute('href'));
  const targets = document.querySelectorAll(
    '.text, .essence, .copy, .four, .two, .posters, .colors, .mark, main > img, main > video'
  );

  // 句点「。」：丸で現れ、コインのように縦軸で回りながらひし形になって止まる
  const SPIN = 1700, TURNS = 3;              // 回る長さ（ミリ秒）と回数
  function roll(box) {
    const path = box.querySelector('.maru path');
    if (!path || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const goal = path.dataset.d ??= path.getAttribute('d');     // 原本の形
    const run = path.run = (path.run || 0) + 1;
    const cx = 1193.3, cy = 397.6;
    // 円（半径 r）から、ひし形（横 w、縦 h）へ m の割合だけ近づけた輪郭
    const ring = (r, w, h, m, flat) => {
      const pts = [];
      for (let i = 0; i < 64; i++) {
        const t = i / 64 * Math.PI * 2, s = i % 16 / 16, k = Math.floor(i / 16);
        const [ax, ay] = [[w, 0], [0, h], [-w, 0], [0, -h]][k];
        const [bx, by] = [[0, h], [-w, 0], [0, -h], [w, 0]][k];
        const x = r * Math.cos(t) * (1 - m) + (ax + (bx - ax) * s) * m;
        const y = r * Math.sin(t) * (1 - m) + (ay + (by - ay) * s) * m;
        pts.push((cx + x * flat).toFixed(1) + ' ' + (cy + y).toFixed(1));
      }
      return 'M' + pts.join('L') + 'Z';
    };
    const draw = p => {
      // 回転：勢いよく回りはじめ、だんだんゆっくりになって正面で止まる
      const angle = (1 - (1 - p) ** 2.4) * TURNS * Math.PI * 2;
      const flat = Math.max(Math.abs(Math.cos(angle)), .07);   // 真横を向いたときの厚み
      // 変形：回っているあいだに丸からひし形へ
      const q = Math.min(Math.max((p - .1) / .45, 0), 1), m = q * q * (3 - 2 * q);
      path.setAttribute('fill-rule', 'evenodd');
      path.setAttribute('d', ring(68, 61.1, 86.5, m, flat) + ring(33, 21.3, 47, m, flat));
    };
    draw(0);
    const start = performance.now() + (box === hero ? 600 : 100) + 510 + 120;
    requestAnimationFrame(function step(now) {
      if (path.run !== run) return;
      const p = (now - start) / SPIN;
      if (p >= 1) return path.setAttribute('d', goal);
      if (p > 0) draw(p);
      requestAnimationFrame(step);
    });
  }

  const watcher = new IntersectionObserver(entries => {
    for (const e of entries) {
      // ロゴは半分ほど見えてから、それ以外は見えはじめたら
      const need = e.target.matches('.mark') ? 0.45 : 0;
      if (!e.isIntersecting || e.intersectionRatio < need) continue;
      e.target.classList.add('in');
      if (e.target.matches('.mark')) roll(e.target);
      watcher.unobserve(e.target);
    }
  }, { rootMargin: '0px 0px -18% 0px', threshold: [0, 0.45] });
  targets.forEach(t => watcher.observe(t));

  // 最初の画面：写真を読み込んでから始め、画面外に出たら元に戻す
  Promise.allSettled([...hero.querySelectorAll('img')].map(i => i.decode())).then(() => {
    new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) hero.classList.remove('in');
      else if (e.intersectionRatio >= 0.45 && !hero.classList.contains('in')) { hero.classList.add('in'); roll(hero); }
    }, { threshold: [0, 0.45] }).observe(hero);
  });

  // いちばん上まで戻ったら、すべての動きを最初の状態に戻す
  let left = false;
  function reset() {
    root.classList.add('resetting');
    targets.forEach(t => { watcher.unobserve(t); t.classList.remove('in'); });
    root.offsetHeight;                       // 途中の動きを見せずに戻す
    root.classList.remove('resetting');
    targets.forEach(t => watcher.observe(t));
  }
  // いま見ている章に色をつけ、メニューの中央に寄せる
  let current;
  function mark() {
    const atEnd = innerHeight + scrollY >= root.scrollHeight - 2;
    const now = atEnd ? links.at(-1) : links.filter(a => chapter(a).getBoundingClientRect().top <= innerHeight * .4).pop();
    if (now === current) return;
    current?.removeAttribute('aria-current');
    now?.setAttribute('aria-current', 'true');
    current = now;
    if (now) menu.scrollTo({ left: now.offsetLeft - (menu.clientWidth - now.offsetWidth) / 2, behavior: 'smooth' });
  }
  function onScroll() {
    // 最初の画面を過ぎたら、上部メニューとボタンを出す
    const past = scrollY >= hero.offsetHeight - menu.offsetHeight;
    toTop.classList.toggle('show', past);
    menu.classList.toggle('show', past);
    mark();
    if (past) left = true;
    else if (left && scrollY <= 2) { left = false; reset(); }
  }
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // トップへ戻るボタン
  toTop.addEventListener('click', () => {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
  });

  // 上部メニュー：なめらかに移動
  menu.addEventListener('click', e => {
    const a = e.target.closest('a');
    if (!a) return;
    e.preventDefault();
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    chapter(a).scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
  });

  // 文字を選択するたびに、文字色を四色からランダムに。四色が一巡するまで同じ色は出ない
  const colors = ['--yellow', '--magenta', '--green', '--cyan'];
  let bag = [], picked, selecting = false;
  document.addEventListener('selectionchange', () => {
    const on = !getSelection().isCollapsed;
    if (on && !selecting) {
      if (!bag.length) bag = [...colors];
      const rest = bag.filter(c => c !== picked);
      picked = rest[Math.floor(Math.random() * rest.length)];
      bag = bag.filter(c => c !== picked);
      root.style.setProperty('--pick', `var(${picked})`);
    }
    selecting = on;
  });
}

// 自動で切り替わる画像（13 ビルボード、15 バッグ）：画面に入っているあいだ、STAY ミリ秒ごとに次へ
// 間隔は HTML の data-stay で変更できます（指定がなければ 3000）
document.querySelectorAll('.slides').forEach(box => {
  const STAY = +box.dataset.stay || 3000;
  const ads = [...box.children];
  let now = -1, timer;
  const next = () => {
    const last = now;
    now = (now + 1) % ads.length;
    ads.forEach((ad, i) => {
      ad.classList.toggle('was', i === last);
      ad.classList.toggle('on', i === now);
    });
  };
  new IntersectionObserver(([entry]) => {
    clearInterval(timer);
    if (!entry.isIntersecting) return;
    if (now < 0) next();
    timer = setInterval(next, STAY);
  }, { threshold: .25 }).observe(box);
});

// サイネージの映像（13、14）：画面に入ったら最初から再生し、外れたら止める
document.querySelectorAll('main > video').forEach(film => {
  film.muted = true;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    film.autoplay = false;
    film.controls = true;
    film.pause();
  } else {
    new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) film.play().catch(() => { film.controls = true; });
      else { film.pause(); film.currentTime = 0; }
    }, { threshold: .2 }).observe(film);
  }
});
