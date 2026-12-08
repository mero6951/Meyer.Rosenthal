// ── OVERLAY ──────────────────────────────────────────────────────────
const overlay = document.createElement('div');
overlay.classList.add('overlay');
const overlayImg = document.createElement('img');
overlay.appendChild(overlayImg);
document.body.appendChild(overlay);

overlay.addEventListener('click', (e) => {
    if (e.target === overlay) overlay.classList.remove('active');
});

// ── MASONRY ──────────────────────────────────────────────────────────
// Spacing comes from --photoGap in the CSS (px, vw, or clamp all work)
function readGap() {
    const p = document.createElement('div');
    p.style.cssText = 'position:absolute;visibility:hidden;width:var(--photoGap)';
    document.body.appendChild(p);
    const w = p.getBoundingClientRect().width;
    p.remove();
    return w || 5;
}

let GAP = readGap();
const WIDE_RATIO = 2.2;
const LOAD_TIMEOUT = 4000;

function buildMasonry(grid) {
    const imgs = Array.from(grid.querySelectorAll('.img'));
    if (!imgs.length) return;

    grid._built = true;
    grid.style.columns = 'unset';
    grid.style.display = 'block';
    grid.style.position = 'relative';

    const COLS = parseInt(grid.dataset.cols) || 3;

    imgs.forEach(img => {
        img.style.position = 'absolute';
        img.style.width = '1px';
        img.style.height = '1px';
        img.style.opacity = '0';
        img.style.transition = 'opacity 0.3s ease, transform 0.75s ease';
    });

    function shortestCol(colHeights) {
        return colHeights.indexOf(Math.min(...colHeights));
    }

    function styleImg(img, width, height, left, top) {
        img.style.width = width + 'px';
        img.style.height = height + 'px';
        img.style.left = (GAP + left) + 'px';
        img.style.top = (GAP + top) + 'px';
        img.style.cursor = 'pointer';
        img.style.opacity = '1';
    }

    function placeWide(img, span, colWidth, colHeights) {
        const natural = (img.naturalWidth && img.naturalHeight) ? img.naturalWidth / img.naturalHeight : 1.5;
        const capped = Math.min(span, COLS);

        let bestLeft;
        if (capped >= COLS) {
            bestLeft = 0;
        } else {
            const leftScore = Math.max(colHeights[0], colHeights[1]);
            const rightScore = COLS === 3
                ? Math.max(colHeights[1], colHeights[2])
                : leftScore;
            bestLeft = (rightScore < leftScore - 50) ? (COLS === 3 ? 1 : 0) : 0;
        }

        const affectedCols = Array.from({ length: capped }, (_, i) => bestLeft + i);
        const top = Math.max(...affectedCols.map(c => colHeights[c]));
        const left = bestLeft * (colWidth + GAP);
        const width = colWidth * capped + GAP * (capped - 1);
        const height = width / natural;

        styleImg(img, width, height, left, top);
        affectedCols.forEach(c => { colHeights[c] = top + height + GAP; });
    }

    function placeImage(img, colWidth, colHeights) {
        const natural = (img.naturalWidth && img.naturalHeight) ? img.naturalWidth / img.naturalHeight : 1.5;

        const span = parseInt(img.dataset.span);
        if (span > 1) return placeWide(img, span, colWidth, colHeights);
        if (natural >= WIDE_RATIO && COLS > 1) return placeWide(img, 2, colWidth, colHeights);

        const col = shortestCol(colHeights);
        const top = colHeights[col];
        const left = col * (colWidth + GAP);
        const height = colWidth / natural;

        styleImg(img, colWidth, height, left, top);
        colHeights[col] = top + height + GAP;
    }

    function run() {
        // usable width = grid width minus the side padding
        const innerWidth = grid.clientWidth - GAP * 2;
        if (innerWidth <= 0) return;
        const colWidth = (innerWidth - GAP * (COLS - 1)) / COLS;
        const colHeights = Array(COLS).fill(0);

        imgs.forEach(img => placeImage(img, colWidth, colHeights));
        grid.style.height = (Math.max(...colHeights) + GAP) + 'px';
    }

    grid._masonryRun = run;

    let settled = 0;
    let ran = false;

    function onImgSettled() {
        settled++;
        if (settled === imgs.length && !ran) {
            ran = true;
            run();
        }
    }

    imgs.forEach(img => {
        if (img.complete && img.naturalWidth) {
            onImgSettled();
        } else {
            img.addEventListener('load', onImgSettled, { once: true });
            img.addEventListener('error', onImgSettled, { once: true });
        }
    });

    setTimeout(() => {
        if (!ran) {
            ran = true;
            run();
        }
    }, LOAD_TIMEOUT);

    imgs.forEach(img => {
        img.addEventListener('click', () => {
            overlayImg.src = img.src;
            overlay.classList.add('active');
        });
    });
}

window.addEventListener('resize', () => {
    GAP = readGap();
    document.querySelectorAll('.photos').forEach(grid => {
        if (grid._masonryRun) grid._masonryRun();
    });
});

// ── HUB + SECTIONS ───────────────────────────────────────────────────
const hub = document.getElementById('photoHub');
const backLink = document.getElementById('backLink');
let openGroup = null;

function openSection(id) {
    const group = document.getElementById(id);
    if (!group) return;

    openGroup = group;
    hub.style.display = 'none';
    group.style.display = 'block';
    backLink.classList.add('show');
    window.scrollTo(0, 0);

    // Images only start loading and laying out the first time a section opens
    const grid = group.querySelector('.photos');
    if (grid) {
        if (!grid._built) buildMasonry(grid);
        else if (grid._masonryRun) grid._masonryRun();
    }
}

function closeSection() {
    if (!openGroup) return;
    openGroup.style.display = 'none';
    openGroup = null;
    hub.style.display = '';
    backLink.classList.remove('show');
    window.scrollTo(0, 0);
}

document.querySelectorAll('.hubTile[data-target]').forEach(tile => {
    tile.addEventListener('click', (e) => {
        e.preventDefault();
        openSection(tile.dataset.target);
    });
});

backLink.addEventListener('click', (e) => {
    e.preventDefault();
    closeSection();
});

document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (overlay.classList.contains('active')) overlay.classList.remove('active');
    else closeSection();
});