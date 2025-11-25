// script.js
// Așteaptă elemente existente în HTML:
// - form cu id="searchForm"
// - input text cu id="searchInput"
// - container div cu id="results"
// - optional div/span cu id="message"
(() => {
    const form = document.getElementById('searchForm');
    const input = document.getElementById('searchInput');
    const resultsEl = document.getElementById('results');
    const messageEl = document.getElementById('message');

    if (!form || !input || !resultsEl) {
        console.warn('script.js: expected #searchForm, #searchInput and #results elements in the page.');
        return;
    }

    function setMessage(text, isError = false) {
        if (!messageEl) return;
        messageEl.textContent = text;
        messageEl.style.color = isError ? 'crimson' : '';
    }

    function clearResults() {
        resultsEl.innerHTML = '';
    }

    function createCoverUrl(cover_i) {
        if (cover_i) return `https://covers.openlibrary.org/b/id/${cover_i}-M.jpg`;
        return 'https://via.placeholder.com/128x192?text=No+Cover';
    }

    function renderBooks(docs) {
        clearResults();
        if (!docs || docs.length === 0) {
            setMessage('Niciun rezultat găsit.', false);
            return;
        }
        setMessage(`${docs.length} rezultate afișate.`, false);

        const fragment = document.createDocumentFragment();

        docs.forEach(doc => {
            const card = document.createElement('article');
            card.className = 'book-card';
            card.style.display = 'flex';
            card.style.gap = '12px';
            card.style.marginBottom = '12px';
            card.style.alignItems = 'flex-start';

            const img = document.createElement('img');
            img.src = createCoverUrl(doc.cover_i);
            img.alt = doc.title || 'Copertă';
            img.width = 96;
            img.height = 144;
            img.style.objectFit = 'cover';
            img.style.flex = '0 0 auto';

            const info = document.createElement('div');
            info.style.flex = '1 1 auto';

            const title = document.createElement('h3');
            title.textContent = doc.title || 'Titlu necunoscut';
            title.style.margin = '0 0 6px 0';
            title.style.fontSize = '1rem';

            const author = document.createElement('p');
            author.textContent = doc.author_name ? doc.author_name.join(', ') : 'Autor necunoscut';
            author.style.margin = '0 0 6px 0';
            author.style.color = '#555';

            const details = document.createElement('p');
            details.style.margin = '0';
            details.style.fontSize = '0.85rem';
            details.style.color = '#666';
            const firstPublish = doc.first_publish_year ? ` • ${doc.first_publish_year}` : '';
            details.textContent = `${doc.publisher ? doc.publisher[0] : ''}${firstPublish}`;

            // link to Open Library record
            const link = document.createElement('a');
            if (doc.key) {
                link.href = `https://openlibrary.org${doc.key}`;
                link.target = '_blank';
                link.rel = 'noopener noreferrer';
                link.textContent = 'Vezi pe Open Library';
                link.style.display = 'inline-block';
                link.style.marginTop = '8px';
                link.style.fontSize = '0.85rem';
            }

            info.appendChild(title);
            info.appendChild(author);
            info.appendChild(details);
            if (doc.key) info.appendChild(link);

            card.appendChild(img);
            card.appendChild(info);
            fragment.appendChild(card);
        });

        resultsEl.appendChild(fragment);
    }

    async function searchOpenLibrary(query, limit = 20, signal) {
        const url = `https://openlibrary.org/search.json?q=${encodeURIComponent(query)}&limit=${limit}`;
        const res = await fetch(url, { signal });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
    }

    // Submit handler
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const raw = input.value.trim();
        if (!raw) {
            setMessage('Introduceți titlu, autor sau cuvânt-cheie.', true);
            clearResults();
            return;
        }

        setMessage('Se caută…');
        clearResults();

        // Timeout with AbortController
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 10000);

        try {
            const data = await searchOpenLibrary(raw, 20, controller.signal);
            clearTimeout(timeout);
            if (!data || !data.docs || data.docs.length === 0) {
                renderBooks([]);
            } else {
                renderBooks(data.docs);
            }
        } catch (err) {
            clearTimeout(timeout);
            if (err.name === 'AbortError') {
                setMessage('Cerere expirată. Verificați conexiunea la internet.', true);
            } else {
                setMessage('Eroare la obținerea rezultatelor. Încearcă din nou.', true);
                console.error(err);
            }
            clearResults();
        }
    });
})();