import { $ } from '../core/canvas.js';

const pages = ['basics', 'moves', 'tips'];
let pageIndex = 0;
function selectPage(id) {
  pageIndex = pages.indexOf(id);
  for (let el of $('guideTabs').querySelectorAll('[data-page]'))
    el.setAttribute('aria-current', String(el.getAttribute('data-page') === id));
  for (let el of $('manual').querySelectorAll('.page')) el.toggleAttribute('hidden', el.id !== id);
  $('manual').firstElementChild.scrollTop = 0;
}

export { selectPage, pages, pageIndex };
