import { MangaCollection } from './MangaCollection.js';

const collection = new MangaCollection('http://192.168.0.69');

// ─── TOAST ────────────────────────────────────────────────────────────────────
function toast(msg, type = '') {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = 'show ' + type;
  clearTimeout(t._timer);
  t._timer = setTimeout(() => (t.className = ''), 3000);
}

// ─── HEALTH ───────────────────────────────────────────────────────────────────
async function loadHealth() {
  const status = await collection.fetchHealth();
  document.getElementById('health-dot').className = `health-dot ${status}`;
  document.getElementById('health-text').textContent =
    status === 'up' ? 'API en ligne' : 'Hors ligne';
}

// ─── STATS ────────────────────────────────────────────────────────────────────
function updateStats() {
  const { total, totalVal, avg } = collection.getStats();
  document.getElementById('stat-total').textContent = total;
  document.getElementById('stat-value').textContent = totalVal.toFixed(2) + ' €';
  document.getElementById('stat-avg').textContent = avg.toFixed(2) + ' €';
}

// ─── GRID ─────────────────────────────────────────────────────────────────────
function renderGrid() {
  const grid = document.getElementById('manga-grid');
  const list = collection.getFiltered();

  if (!list.length) {
    const msg = collection.searchQuery
      ? `Aucun résultat pour "${collection.searchQuery}"`
      : 'Aucun manga. Ajoutez-en un !';
    grid.innerHTML = `<div class="empty-state"><div class="empty-icon">📚</div><p>${msg}</p></div>`;
    return;
  }

  grid.innerHTML = list.map((m) => collection.cardHTML(m)).join('');

  grid.querySelectorAll('.btn-edit').forEach((b) =>
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      openEdit(b.dataset.id);
    })
  );
  grid.querySelectorAll('.btn-delete').forEach((b) =>
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      openConfirmDelete(b.dataset.id, b.dataset.title);
    })
  );
}

async function loadMangas() {
  try {
    await collection.fetchMangas();
    renderGrid();
    updateStats();
  } catch {
    document.getElementById('manga-grid').innerHTML =
      '<div class="empty-state"><div class="empty-icon">⚠</div><p>Impossible de charger les mangas.</p></div>';
  }
}

// ─── SEARCH & SORT ────────────────────────────────────────────────────────────
document.getElementById('header-search').addEventListener('input', (e) => {
  collection.searchQuery = e.target.value;
  renderGrid();
});

document.getElementById('sort-select').addEventListener('change', (e) => {
  collection.sortMode = e.target.value;
  renderGrid();
});

// ─── VIEW TOGGLE ──────────────────────────────────────────────────────────────
document.getElementById('btn-grid-view').addEventListener('click', () => {
  document.getElementById('manga-grid').classList.remove('list-view');
  document.getElementById('btn-grid-view').classList.add('active');
  document.getElementById('btn-list-view').classList.remove('active');
});

document.getElementById('btn-list-view').addEventListener('click', () => {
  document.getElementById('manga-grid').classList.add('list-view');
  document.getElementById('btn-list-view').classList.add('active');
  document.getElementById('btn-grid-view').classList.remove('active');
});

// ─── MODAL AJOUT/EDIT ─────────────────────────────────────────────────────────
function openAdd() {
  collection.editingId = null;
  document.getElementById('modal-title').textContent = 'Ajouter un manga';
  document.getElementById('f-title').value = '';
  document.getElementById('f-price').value = '';
  document.getElementById('f-desc').value = '';
  document.getElementById('f-image').value = '';
  document.getElementById('file-preview').style.display = 'none';
  document.getElementById('btn-modal-submit').textContent = 'Ajouter';
  document.getElementById('manga-modal').classList.add('open');
}

function openEdit(id) {
  const m = collection.findById(id);
  if (!m) return;
  collection.editingId = id;
  document.getElementById('modal-title').textContent = 'Modifier le manga';
  document.getElementById('f-title').value = m.title || '';
  document.getElementById('f-price').value = m.price || '';
  document.getElementById('f-desc').value = m.description || '';
  document.getElementById('f-image').value = '';
  const prev = document.getElementById('file-preview');
  if (m.image_url) {
    prev.innerHTML = `<img src="${m.image_url}" />`;
    prev.style.display = 'block';
  } else {
    prev.style.display = 'none';
  }
  document.getElementById('btn-modal-submit').textContent = 'Enregistrer';
  document.getElementById('manga-modal').classList.add('open');
}

function closeModal() {
  document.getElementById('manga-modal').classList.remove('open');
}

document.getElementById('btn-open-add').addEventListener('click', openAdd);
document.getElementById('btn-modal-cancel').addEventListener('click', closeModal);
document.getElementById('manga-modal').addEventListener('click', (e) => {
  if (e.target === e.currentTarget) closeModal();
});

document.getElementById('f-image').addEventListener('change', function () {
  const file = this.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    const prev = document.getElementById('file-preview');
    prev.innerHTML = `<img src="${e.target.result}" />`;
    prev.style.display = 'block';
  };
  reader.readAsDataURL(file);
});

document.getElementById('btn-modal-submit').addEventListener('click', async () => {
  const title = document.getElementById('f-title').value.trim();
  const price = document.getElementById('f-price').value.trim();
  const description = document.getElementById('f-desc').value.trim();
  const imageFile = document.getElementById('f-image').files[0];

  if (!title || !price) {
    toast('Titre et prix requis', 'error');
    return;
  }

  const btn = document.getElementById('btn-modal-submit');
  btn.disabled = true;
  btn.textContent = '…';

  try {
    const fd = collection.buildFormData({ title, price, description, imageFile });
    if (collection.editingId) {
      await collection.updateManga(collection.editingId, fd);
      toast('Manga modifié !', 'success');
    } else {
      await collection.createManga(fd);
      toast('Manga ajouté !', 'success');
    }
    closeModal();
    await loadMangas();
  } catch (e) {
    toast('Erreur : ' + (e.message || 'inconnue'), 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = collection.editingId ? 'Enregistrer' : 'Ajouter';
  }
});

// ─── SUPPRESSION ──────────────────────────────────────────────────────────────
function openConfirmDelete(id, title) {
  collection.deletingId = id;
  document.getElementById('confirm-msg').textContent = `Supprimer « ${title} » ? Cette action est irréversible.`;
  document.getElementById('confirm-modal').classList.add('open');
}

document.getElementById('btn-confirm-cancel').addEventListener('click', () =>
  document.getElementById('confirm-modal').classList.remove('open')
);
document.getElementById('confirm-modal').addEventListener('click', (e) => {
  if (e.target === e.currentTarget) e.currentTarget.classList.remove('open');
});

document.getElementById('btn-confirm-delete').addEventListener('click', async () => {
  const btn = document.getElementById('btn-confirm-delete');
  btn.disabled = true;
  btn.textContent = '…';
  try {
    await collection.deleteManga(collection.deletingId);
    toast('Manga supprimé', 'success');
    document.getElementById('confirm-modal').classList.remove('open');
    await loadMangas();
  } catch {
    toast('Erreur lors de la suppression', 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Supprimer';
  }
});

// ─── INIT ─────────────────────────────────────────────────────────────────────
loadHealth();
loadMangas();
