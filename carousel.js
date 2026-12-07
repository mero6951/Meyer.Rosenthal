/* ---------- Elements ---------- */
const page = document.getElementById('projectsPage');
const list = document.getElementById('projectList');
const preview = document.getElementById('listPreview');
const previewImg = preview.querySelector('img');
const detail = document.getElementById('projectDetail');
const detailTitle = detail.querySelector('.detailTitle');
const detailText = detail.querySelector('.detailText');
const detailImages = detail.querySelector('.detailImages');
const detailCarousel = detail.querySelector('.detailCarousel');
const prevBtn = detailCarousel.querySelector('.prev');
const nextBtn = detailCarousel.querySelector('.next');
const backLink = document.getElementById('backLink');
const isPhone = () => window.matchMedia('(max-width: 768px)').matches;

const DURATION = 600;
const AUTO_MS = 3000;

let state = { imgs: [], current: 0, timer: null, link: null, open: false, busy: false };

/* ---------- Build list from data blocks ---------- */
const projects = [...document.querySelectorAll('#projectData .projectData')];

projects.forEach((p, i) => {
    const title = p.querySelector('h2').textContent;
    const firstImg = p.querySelector('.projectImages img');

    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = '#';
    a.textContent = title;
    li.appendChild(a);
    list.appendChild(li);

    a.addEventListener('mouseenter', () => {
        if (isPhone() || state.open || !firstImg) return;
        previewImg.src = firstImg.src;
        previewImg.alt = firstImg.alt;
        preview.classList.add('show');
    });

    a.addEventListener('mouseleave', () => preview.classList.remove('show'));

    a.addEventListener('click', (e) => {
        e.preventDefault();
        openProject(p, a);
    });
});

/* ---------- Carousel ---------- */
function showImg(i) {
    if (!state.imgs.length) return;
    state.imgs[state.current].classList.remove('active');
    state.current = (i + state.imgs.length) % state.imgs.length;
    state.imgs[state.current].classList.add('active');
    if (overlay.classList.contains('active')) {
        overlayImg.src = state.imgs[state.current].src;
    }
}

function startAuto() {
    stopAuto();
    if (state.imgs.length > 1) {
        state.timer = setInterval(() => showImg(state.current + 1), AUTO_MS);
    }
}

function stopAuto() {
    clearInterval(state.timer);
    state.timer = null;
}

prevBtn.addEventListener('click', () => { showImg(state.current - 1); startAuto(); });
nextBtn.addEventListener('click', () => { showImg(state.current + 1); startAuto(); });

/* ---------- Title FLIP helper ---------- */
function titleOffset(fromRect) {
    const to = detailTitle.getBoundingClientRect();
    const fromSize = parseFloat(getComputedStyle(state.link).fontSize);
    const toSize = parseFloat(getComputedStyle(detailTitle).fontSize);
    const dx = fromRect.left - to.left;
    const dy = fromRect.top - to.top;
    return `translate(${dx}px, ${dy}px) scale(${fromSize / toSize})`;
}

/* ---------- Open ---------- */
function openProject(p, link) {
    if (state.busy || state.open) return;
    state.busy = true;
    window.scrollTo(0, 0);

    state.link = link;
    const linkRect = link.getBoundingClientRect();

    // Fill detail
    detailTitle.textContent = p.querySelector('h2').textContent;
    detailText.innerHTML = p.querySelector('.projectDesc').innerHTML;
    detailImages.innerHTML = '';
    p.querySelectorAll('.projectImages img').forEach((img, i) => {
        const c = img.cloneNode(true);
        if (i === 0) c.classList.add('active');
        detailImages.appendChild(c);
    });
    state.imgs = [...detailImages.querySelectorAll('img')];
    state.current = 0;

    const multi = state.imgs.length > 1;
    prevBtn.style.display = nextBtn.style.display = multi ? '' : 'none';

    state.imgs.forEach((img, i) => {
        img.addEventListener('click', () => openOverlay(i));
    });

    preview.classList.remove('show');
    page.classList.add('isOpen');
    backLink.classList.add('show');

    // Make room for long descriptions
    page.style.minHeight = '';
    requestAnimationFrame(() => {
        const pageTop = page.getBoundingClientRect().top;
        const bottom = Math.max(
            detailText.getBoundingClientRect().bottom,
            detailCarousel.getBoundingClientRect().bottom
        );
        page.style.minHeight = Math.max(bottom - pageTop + 100, 0) + 'px';
    });

    // FLIP: start the title at the link's spot and size
    detailTitle.style.transformOrigin = 'top left';
    detailTitle.style.transition = 'none';
    detailTitle.style.color = 'orange';
    detailTitle.style.transform = titleOffset(linkRect);
    detailTitle.offsetHeight; // force reflow

    detailTitle.style.transition = `transform ${DURATION}ms ease, color ${DURATION}ms ease`;
    detailTitle.style.transform = '';
    detailTitle.style.color = 'black';

    setTimeout(() => {
        state.open = true;
        state.busy = false;
        startAuto();
    }, DURATION);
}

/* ---------- Close ---------- */
function closeProject() {
    if (state.busy || !state.open) return;
    stopAuto();

    backLink.classList.remove('show');
    page.classList.remove('isOpen');

    detailTitle.style.transition = 'none';
    detailTitle.style.transform = '';
    detailTitle.style.color = '';
    page.style.minHeight = '';

    state.open = false;
}

backLink.addEventListener('click', (e) => {
    e.preventDefault();
    closeProject();
});

/* ---------- Lightbox (open view only) ---------- */
const overlay = document.createElement('div');
overlay.classList.add('overlay');
const overlayImg = document.createElement('img');
const overlayPrev = document.createElement('button');
overlayPrev.classList.add('prev', 'overlayNav');
overlayPrev.innerHTML = '&#8592;';
const overlayNext = document.createElement('button');
overlayNext.classList.add('next', 'overlayNav');
overlayNext.innerHTML = '&#8594;';
overlay.append(overlayPrev, overlayImg, overlayNext);
document.body.appendChild(overlay);

function openOverlay(i) {
    stopAuto();
    showImg(i);
    overlayImg.src = state.imgs[state.current].src;
    overlay.classList.add('active');
}

function closeOverlay() {
    overlay.classList.remove('active');
    startAuto();
}

overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeOverlay();
});

overlayPrev.addEventListener('click', (e) => {
    e.stopPropagation();
    showImg(state.current - 1);
});

overlayNext.addEventListener('click', (e) => {
    e.stopPropagation();
    showImg(state.current + 1);
});

document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (overlay.classList.contains('active')) closeOverlay();
    else closeProject();
});