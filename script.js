const searchbox = document.querySelector('.searchbox');
const searchbtn = document.querySelector('.searchbtn');
const recipeContainer = document.querySelector('.recipe-container');
const recipeDetailsContent = document.querySelector('.recipe-details-content');
const recipeCloseBtn = document.querySelector('.recipe-close-btn');

const tryChips = document.getElementById('tryChips');
const recentChips = document.getElementById('recentChips');

const EXAMPLE_KEYWORDS = ["cake", "chicken", "pasta", "salad", "soup", "beef", "vegan", "rice"];

const modal = document.querySelector('.recipe-details');
const modalContent = document.querySelector('.recipe-details-content');
const closeBtn = document.querySelector('.recipe-close-btn');

let lastFocus;
const FOCUSABLE = 'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])';

function openModal(){
  if (!modal) return;
  lastFocus = document.activeElement;
  modal.style.display = 'grid';
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('role', 'dialog');
  closeBtn?.focus();
  document.addEventListener('keydown', onModalKeydown);
}

function closeModal(){
  if (!modal) return;
  modal.style.display = 'none';
  modal.removeAttribute('aria-modal');
  document.removeEventListener('keydown', onModalKeydown);
  if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
}

function onModalKeydown(e){
  if (e.key === 'Escape') return closeModal();
  if (e.key !== 'Tab') return;

  const items = modal.querySelectorAll(FOCUSABLE);
  if (!items.length) return;
  const first = items[0];
  const last  = items[items.length - 1];

  if (e.shiftKey && document.activeElement === first) {
    e.preventDefault(); last.focus();
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault(); first.focus();
  }
}

modal?.addEventListener('click', (e)=>{
  if (e.target === modal) closeModal();
});
closeBtn?.addEventListener('click', closeModal);


(function rotatePlaceholder(){
  let i = 0;
  setInterval(() => {
    searchbox.placeholder = `try “${EXAMPLE_KEYWORDS[i % EXAMPLE_KEYWORDS.length]}”`;
    i++;
  }, 2500);
})();

const homeLink = document.getElementById('homeLink');
if (homeLink) {
  homeLink.addEventListener('click', (e)=>{
    e.preventDefault();
    window.location.reload();
  });
}

const headerEl = document.querySelector('header');

function setHeaderOffset() {
  if (!headerEl) return;
  const h = headerEl.offsetHeight;
  document.documentElement.style.setProperty('--header-h', `${h}px`);
}

setHeaderOffset();
window.addEventListener('resize', setHeaderOffset);

const isMobile = () => window.innerWidth <= 900;
const clamp = (n, min, max) => Math.min(Math.max(n, min), max);

function positionDropdown(dd){
  const panel = dd.querySelector('.menu-panel');
  const btn = dd.querySelector('.menu-btn');
  if (!panel || !btn) return;

  if (!isMobile()) {
    panel.style.position = 'absolute';
    panel.style.right = '0';
    panel.style.left = '';
    panel.style.top = '';
    return;
  }

  panel.style.position = 'fixed';
  panel.style.right = 'auto';

  const btnRect = btn.getBoundingClientRect();
  const panelRect = panel.getBoundingClientRect();
  const panelWidth = panelRect.width || Math.min(window.innerWidth * 0.94, 420);

  const desiredLeft = btnRect.left + (btnRect.width / 2) - (panelWidth / 2);
  const left = clamp(desiredLeft, 8, window.innerWidth - panelWidth - 8);
  const top = Math.round(btnRect.bottom + 8);

  panel.style.left = `${left}px`;
  panel.style.top = `${top}px`;
}

document.querySelectorAll('.dropdown .menu-btn').forEach(btn=>{
  btn.addEventListener('click', (e)=>{
    const dd = e.currentTarget.closest('.dropdown');
    const wasOpen = dd.classList.contains('open');

    document.querySelectorAll('.dropdown').forEach(d=>{
      d.classList.remove('open');
      const p = d.querySelector('.menu-panel');
      if (p) { p.style.left=''; p.style.top=''; p.style.position=''; }
    });

    if (!wasOpen) {
      dd.classList.add('open');
      requestAnimationFrame(()=> positionDropdown(dd));
    }
  });
});

document.addEventListener('click', (e)=>{
  if(!e.target.closest('.dropdown')) {
    document.querySelectorAll('.dropdown').forEach(d=>d.classList.remove('open'));
  }
});
document.addEventListener('keydown', (e)=>{
  if(e.key === 'Escape') document.querySelectorAll('.dropdown').forEach(d=>d.classList.remove('open'));
});

window.addEventListener('resize', ()=>{
  document.querySelectorAll('.dropdown.open').forEach(positionDropdown);
});
window.addEventListener('scroll', ()=>{
  document.querySelectorAll('.dropdown.open').forEach(positionDropdown);
}, { passive: true });

function renderChips(container, items){
  container.innerHTML = "";
  items.forEach(text=>{
    const b = document.createElement('button');
    b.className = 'chip'; b.type='button'; b.textContent = text;
    b.addEventListener('click', ()=>{
      searchbox.value = text;
      fetchRecipes(text);
      saveRecent(text);
      document.querySelectorAll('.dropdown').forEach(d=>d.classList.remove('open'));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    container.appendChild(b);
  });
}

async function loadKeywordChips(){
  try{
    const r = await fetch('https://www.themealdb.com/api/json/v1/1/list.php?c=list');
    const j = await r.json();

    const BLOCKED = new Set(['miscellaneous', 'dessert', 'side', 'starter']);

    const categories = (j?.meals || [])
      .map(m => m.strCategory)
      .filter(Boolean)
      .filter(cat => !BLOCKED.has(cat.toLowerCase()));

    const pool = Array.from(new Set([...categories, ...EXAMPLE_KEYWORDS]))
      .filter(x => !BLOCKED.has(String(x).toLowerCase()));

    renderChips(tryChips, pool.slice(0, 10));
  } catch {
    renderChips(tryChips, EXAMPLE_KEYWORDS.slice(0,8));
  }
}



function getRecent(){
  try { return JSON.parse(localStorage.getItem('recentSearches') || '[]'); }
  catch { return []; }
}
function saveRecent(q){
  const list = getRecent().filter(x => x.toLowerCase() !== q.toLowerCase());
  list.unshift(q);
  localStorage.setItem('recentSearches', JSON.stringify(list.slice(0, 10)));
  showRecent();
}
function showRecent(){
  const list = getRecent();
  renderChips(recentChips, list.slice(0,10));
}

const fetchRecipes = async (query) => {
  recipeContainer.innerHTML = `
    <div class="state center" aria-live="polite">
      <span class="loader" aria-label="Loading"></span>
      <div style="margin-top:.8rem; color:#cbd5e1">Searching for recipes...</div>
    </div>`;
  try {
    const data = await fetch(`https://www.themealdb.com/api/json/v1/1/search.php?s=${query}`);
    const response = await data.json();

    recipeContainer.innerHTML = "";
    if (!response.meals) {
      recipeContainer.innerHTML = `<h2>No results found for "${query}"</h2>`;
      return;
    }
    response.meals.forEach(meal => {
      const recipeDiv = document.createElement('div');
      recipeDiv.classList.add('recipe');
      recipeDiv.innerHTML = `
        <img src="${meal.strMealThumb}">
        <h3>${meal.strMeal}</h3>
        <p><span>${meal.strArea}</span> Dish</p>
        <p>Belongs to <span>${meal.strCategory}</span> Category</p>
      `;
      const button = document.createElement('button');
      button.textContent = "View Recipe";
      recipeDiv.appendChild(button);

      button.addEventListener('click', () => openRecipePopup(meal));
      recipeContainer.appendChild(recipeDiv);
    });
  } catch {
    recipeContainer.innerHTML = `
      <div class="state" role="alert">
        An error occurred while fetching the recipes. Please try again.
      </div>`;
  }
};

const fetchIngredients = (meal) => {
  let ingredientsList = "";
  for (let i = 1; i <= 20; i++) {
    const ingredient = meal[`strIngredient${i}`];
    if (ingredient) {
      const measure = meal[`strMeasure${i}`];
      ingredientsList += `<li>${measure} ${ingredient}</li>`;
    } else {
      break;
    }
  }
  return ingredientsList;
};

const openRecipePopup = (meal) => {
  const normalizeInstruction = (s) => s
    .replace(/^\s*(?:\d+[\.\)]\s*)+/, '')
    .replace(/^\s*step\s*\d+[:.)-]?\s*/i, '')
    .replace(/^\s*\d+\s*[-–—]\s*/, '')
    .trim();

  const steps = meal.strInstructions
    .replace(/\r/g, '')
    .split(/\n+/)
    .map(s => normalizeInstruction(s))
    .filter(Boolean);

  const instructionsHTML = `
    <ol class="instructionList">
      ${steps.map(p => `<li>${p}</li>`).join('')}
    </ol>
  `;

  recipeDetailsContent.innerHTML = `
    <h2 class="recipeName">${meal.strMeal}</h2>
    <h3>Ingredients:</h3>
    <ul class="ingredientList">${fetchIngredients(meal)}</ul>
    <div>
      <h3>Instructions:</h3>
      <div class="recipeInstructions">${instructionsHTML}</div>
    </div>
  `;
  openModal();

};


recipeCloseBtn.addEventListener('click', () => {
  recipeDetailsContent.parentElement.style.display = "none";
});

searchbtn.addEventListener('click', (e) => {
  e.preventDefault();
  const searchInput = searchbox.value.trim();
  if (!searchInput) {
    recipeContainer.innerHTML = `<h2>Type the meal in the search box</h2>`;
    return;
  }
  document.querySelectorAll('.dropdown').forEach(d=>d.classList.remove('open'));
  saveRecent(searchInput);
  fetchRecipes(searchInput);
});

loadKeywordChips();
showRecent();

