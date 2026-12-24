/* 宣传图放大查看：点击 .shots 里的图片后全屏显示，可左右滑动。首页和每款软件的独立页面共用。 */
(() => {
"use strict";
const box = document.createElement("dialog");
box.className = "lightbox";
box.innerHTML = `<button type="button" class="lb-btn lb-close" aria-label="Close">✕</button>
  <button type="button" class="lb-btn lb-prev" aria-label="Previous">‹</button>
  <div class="lb-track" tabindex="0"></div>
  <button type="button" class="lb-btn lb-next" aria-label="Next">›</button>`;
document.body.appendChild(box);
const track = box.querySelector(".lb-track");
const index = () => Math.round(track.scrollLeft / track.clientWidth);
const go = (i, behavior = "smooth") => track.scrollTo({ left: i * track.clientWidth, behavior });
const update = () => {
  const i = index();
  box.querySelector(".lb-prev").disabled = i <= 0;
  box.querySelector(".lb-next").disabled = i >= track.children.length - 1;
};

function open(links, start) {
  track.replaceChildren(...links.map((a, i) => {
    const fig = document.createElement("figure"), thumb = a.querySelector("img"), img = document.createElement("img"), cap = document.createElement("figcaption");
    img.loading = i === start ? "eager" : "lazy"; img.src = a.href; img.alt = ""; img.width = thumb.getAttribute("width"); img.height = thumb.getAttribute("height");
    cap.textContent = `${i + 1}/${links.length} · ${thumb.alt}`;
    fig.append(img, cap);
    return fig;
  }));
  box.showModal(); track.focus(); go(start, "instant"); update();
}

document.addEventListener("click", e => {
  const a = e.target.closest(".shots a");
  if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  const links = [...a.closest(".shots").querySelectorAll("a")];
  open(links, links.indexOf(a));
});
box.addEventListener("click", e => {
  if (e.target.closest(".lb-prev")) go(index() - 1);
  else if (e.target.closest(".lb-next")) go(index() + 1);
  else if (!e.target.closest("img,figcaption")) box.close();
});
box.addEventListener("keydown", e => {
  // Escape closes only the picture, not the product details underneath.
  if (e.key === "Escape") e.stopPropagation();
  if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); go(index() + (e.key === "ArrowLeft" ? -1 : 1)); }
});
track.addEventListener("scroll", update, { passive: true });
})();
