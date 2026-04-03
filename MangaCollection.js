/**
 * MangaCollection — Classe principale
 * Gère les données, l'API et le rendu de la collection
 */
export class MangaCollection {
  constructor(apiBase = 'http://192.168.0.69') {
    this.API = apiBase;
    this.mangas = [];
    this.editingId = null;
    this.deletingId = null;
    this.searchQuery = '';
    this.sortMode = 'title';
  }

  // ─── API CALLS ────────────────────────────────────────────────────────────

  async fetchHealth() {
    try {
      const res = await fetch(`${this.API}/api/v1/health`);
      const data = await res.json();
      return data.status === 'ok' ? 'up' : 'down';
    } catch {
      return 'down';
    }
  }

  async fetchMangas() {
    const res = await fetch(`${this.API}/api/v1/mangas`);
    if (!res.ok) throw new Error('Erreur chargement');
    const data = await res.json();
    this.mangas = Array.isArray(data) ? data : (data.items || data.mangas || []);
    return this.mangas;
  }

  async createManga(formData) {
    const res = await fetch(`${this.API}/api/v1/mangas`, {
      method: 'POST',
      body: formData,
    });
    if (!res.ok) throw new Error(await res.text());
    return res.json();
  }

  // async updateManga(id, formData) {
    // const res = await fetch(`${this.API}/api/v1/mangas/${id}`, {
      // method: 'PATCH',
      // body: formData,
   // });
    // if (!res.ok) throw new Error(await res.text());
    // return res.json();
 // }

 // async deleteManga(id) {
   // const res = await fetch(`${this.API}/api/v1/mangas/${id}`, {
     // method: 'DELETE',
   // });
   // if (!res.ok) throw new Error('Erreur suppression');
    // return true;
 // }

  // ─── DATA HELPERS ─────────────────────────────────────────────────────────

  getFiltered() {
    let list = [...this.mangas];
    if (this.searchQuery) {
      const q = this.searchQuery.toLowerCase();
      list = list.filter(
        (m) =>
          m.title?.toLowerCase().includes(q) ||
          m.description?.toLowerCase().includes(q)
      );
    }
    list.sort((a, b) => {
      if (this.sortMode === 'title') return (a.title || '').localeCompare(b.title || '');
      if (this.sortMode === 'title-desc') return (b.title || '').localeCompare(a.title || '');
      if (this.sortMode === 'price-asc') return (parseFloat(a.price) || 0) - (parseFloat(b.price) || 0);
      if (this.sortMode === 'price-desc') return (parseFloat(b.price) || 0) - (parseFloat(a.price) || 0);
      return 0;
    });
    return list;
  }

  getStats() {
    const total = this.mangas.length;
    const prices = this.mangas.map((m) => parseFloat(m.price) || 0);
    const totalVal = prices.reduce((a, b) => a + b, 0);
    const avg = total ? totalVal / total : 0;
    return { total, totalVal, avg };
  }

  findById(id) {
    return this.mangas.find((m) => String(m.id) === String(id)) || null;
  }

  // ─── RENDER ───────────────────────────────────────────────────────────────

  cardHTML(m) {
    const imgHTML = m.image_url
      ? `<img src="${m.image_url}" alt="${m.title}" loading="lazy" />`
      : `<div class="placeholder-icon">📖</div>`;
    return `<div class="manga-card">
      <div class="manga-img">${imgHTML}</div>
      <div class="manga-body">
        <div class="manga-title">${this.escHtml(m.title || '—')}</div>
        <div class="manga-price">${m.price ? m.price + ' €' : '—'}</div>
        ${m.description ? `<div class="manga-desc">${this.escHtml(m.description)}</div>` : ''}
        <div class="manga-actions">
          <button class="btn-edit" data-id="${m.id}">Modifier</button>
          <button class="btn-delete" data-id="${m.id}" data-title="${this.escHtml(m.title || '')}">Supprimer</button>
        </div>
      </div>
    </div>`;
  }

  escHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  buildFormData({ title, price, description, imageFile }) {
    const fd = new FormData();
    fd.append('title', title);
    fd.append('price', price);
    if (description) fd.append('description', description);
    if (imageFile) fd.append('image', imageFile);
    return fd;
  }
}
