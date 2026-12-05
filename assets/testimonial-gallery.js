let gallery;
let observer;

function connectGallery() {
  const section = document.querySelector(".testimonial-gallery");
  if (!section || section === gallery) return;
  observer?.disconnect();
  gallery = section;
  const track = section.querySelector(".testimonial-track");
  const controls = section.querySelector(".testimonial-controls");
  const [previous, next] = controls.querySelectorAll("button");

  function updateControls() {
    const max = track.scrollWidth - track.clientWidth;
    controls.hidden = track.children.length < 2 || max <= 2;
    previous.disabled = track.scrollLeft < 2;
    next.disabled = track.scrollLeft >= max - 2;
  }

  track.addEventListener("scroll", updateControls, { passive: true });
  controls.addEventListener("click", event => {
    const step = Number(event.target.closest("button")?.dataset.testimonialStep);
    if (!step || track.children.length < 2) return;
    const stride = track.children[1].offsetLeft - track.children[0].offsetLeft;
    const behavior = matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    track.scrollBy({ left: step * stride, behavior });
  });
  observer = new ResizeObserver(updateControls);
  observer.observe(track);
  updateControls();
}

connectGallery();
const root = document.querySelector("#root");
if (root) new MutationObserver(connectGallery).observe(root, { childList: true });
