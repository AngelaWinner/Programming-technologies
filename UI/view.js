// Конфигурируемый текущий пользователь: 'Ivan Ivanov' или null (если не авторизован)
var user = 'Ivan Ivanov';

class HeaderView {
  constructor({ userBadgeSelector, sellerFilterSelector } = {}) {
    this._userBadge = document.querySelector(userBadgeSelector);
    this._sellerFilter = document.querySelector(sellerFilterSelector);
  }

  renderUser(currentUser) {
    if (!this._userBadge) {
      return;
    }

    if (currentUser) {
      this._userBadge.textContent = `Пользователь: ${currentUser}`;
      this._userBadge.dataset.authenticated = 'true';
    } else {
      this._userBadge.textContent = 'Гость (вход не выполнен)';
      this._userBadge.dataset.authenticated = 'false';
    }
  }

  renderSellerOptions(items) {
    if (!this._sellerFilter) {
      return;
    }

    const authors = [...new Set(items.map((item) => item.author).filter(Boolean))];
    this._sellerFilter.innerHTML = '';

    const defaultOption = document.createElement('option');
    defaultOption.value = 'all';
    defaultOption.textContent = 'Все мастера';
    this._sellerFilter.appendChild(defaultOption);

    authors.forEach((authorName) => {
      const option = document.createElement('option');
      option.value = authorName;
      option.textContent = authorName;
      this._sellerFilter.appendChild(option);
    });
  }
}

class TapeView {
  constructor(containerSelector) {
    this._container = document.querySelector(containerSelector);
  }

  _createCardElement(item, currentUser) {
    const card = document.createElement('article');
    card.className = 'card';
    card.dataset.id = item.id;

    const topBlock = document.createElement('div');

    const imgBox = document.createElement('div');
    imgBox.className = 'product-img-placeholder';
    imgBox.textContent = item.photoLink
      ? `Фото: ${item.title || item.id}`
      : `[Без фото: ${item.title || item.id}]`;

    const titleEl = document.createElement('h2');
    titleEl.className = 'product-title';
    titleEl.textContent = item.title || `Изделие #${item.id}`;

    const sellerEl = document.createElement('p');
    sellerEl.className = 'product-seller';
    const ratingPart = typeof item.rating === 'number' ? ` (★ ${item.rating.toFixed(1)})` : '';
    sellerEl.textContent = `Мастер: ${item.author}${ratingPart}`;

    const descEl = document.createElement('p');
    descEl.className = 'product-desc';
    descEl.textContent = item.description;

    topBlock.append(imgBox, titleEl, sellerEl, descEl);

    const bottomBlock = document.createElement('div');

    const priceEl = document.createElement('div');
    priceEl.className = 'product-price';
    priceEl.textContent = typeof item.price === 'number'
      ? `${item.price.toFixed(2)} BYN`
      : 'Цена уточняется';

    const actions = document.createElement('div');
    actions.className = 'btn-group-col';

    const cartLink = document.createElement('a');
    cartLink.href = 'cart.html';
    cartLink.className = 'btn';
    cartLink.textContent = 'Добавить в корзину';

    const detailsLink = document.createElement('a');
    detailsLink.href = 'product.html';
    detailsLink.className = 'btn btn-outline btn-sm';
    detailsLink.textContent = 'Подробнее и отзывы';

    actions.append(cartLink, detailsLink);

    // Элементы, зависящие от наличия текущего пользователя
    if (currentUser) {
      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'btn btn-outline btn-sm';
      editBtn.textContent = 'Редактировать';
      editBtn.dataset.action = 'edit';
      editBtn.dataset.id = item.id;

      const deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.className = 'btn btn-danger btn-sm';
      deleteBtn.textContent = 'Удалить';
      deleteBtn.dataset.action = 'delete';
      deleteBtn.dataset.id = item.id;

      actions.append(editBtn, deleteBtn);
    }

    bottomBlock.append(priceEl, actions);
    card.append(topBlock, bottomBlock);

    return card;
  }

  renderList(items, currentUser) {
    if (!this._container) {
      return;
    }

    this._container.innerHTML = '';

    if (!Array.isArray(items) || items.length === 0) {
      const emptyMsg = document.createElement('p');
      emptyMsg.className = 'product-desc';
      emptyMsg.textContent = 'Товары не найдены.';
      this._container.appendChild(emptyMsg);
      return;
    }

    const fragment = document.createDocumentFragment();
    items.forEach((item) => {
      fragment.appendChild(this._createCardElement(item, currentUser));
    });
    this._container.appendChild(fragment);
  }

  addItem(item, allSortedItems, currentUser) {
    if (!this._container) {
      return;
    }

    const card = this._createCardElement(item, currentUser);
    const index = allSortedItems.findIndex((el) => el.id === item.id);
    const referenceNode = index >= 0 ? this._container.children[index] : null;

    if (referenceNode) {
      this._container.insertBefore(card, referenceNode);
    } else {
      this._container.appendChild(card);
    }
  }

  editItem(item, currentUser) {
    if (!this._container) {
      return;
    }

    const existing = this._container.querySelector(`[data-id="${CSS.escape(String(item.id))}"]`);
    if (!existing) {
      return;
    }

    const updatedCard = this._createCardElement(item, currentUser);
    this._container.replaceChild(updatedCard, existing);
  }

  removeItem(id) {
    if (!this._container) {
      return;
    }

    const existing = this._container.querySelector(`[data-id="${CSS.escape(String(id))}"]`);
    if (existing) {
      existing.remove();
    }
  }
}

// Модуль для демонстрации бизнес-логики из консоли
const DomDemoModule = (function () {
  const model = new CraftCollection(typeof ObjInf !== 'undefined' ? ObjInf : []);
  let currentFilter = null;

  const headerView = new HeaderView({
    userBadgeSelector: '.main-nav .role-badge',
    sellerFilterSelector: '#seller-filter'
  });

  const tapeView = new TapeView('#products-tape');

  function _getCurrentItems() {
    return model.getObjs(0, 100, currentFilter);
  }

  function init() {
    headerView.renderUser(user);
    headerView.renderSellerOptions(model.getObjs(0, 1000));
    tapeView.renderList(_getCurrentItems(), user);
  }

  function addObj(obj) {
    const added = model.addObj(obj);
    if (!added) {
      return false;
    }

    headerView.renderSellerOptions(model.getObjs(0, 1000));
    const visibleItems = _getCurrentItems();
    const isVisible = visibleItems.some((item) => item.id === obj.id);

    if (isVisible) {
      tapeView.addItem(model.getObj(obj.id), visibleItems, user);
    }
    return true;
  }

  function editObj(id, patch) {
    const edited = model.editObj(id, patch);
    if (!edited) {
      return false;
    }

    const updated = model.getObj(id);
    const visibleItems = _getCurrentItems();
    const isVisible = visibleItems.some((item) => item.id === id);

    if (isVisible && updated) {
      tapeView.editItem(updated, user);
    } else {
      tapeView.removeItem(id);
    }
    return true;
  }

  function removeObj(id) {
    const removed = model.removeObj(id);
    if (!removed) {
      return false;
    }

    headerView.renderSellerOptions(model.getObjs(0, 1000));
    tapeView.removeItem(id);
    return true;
  }

  function applyFilter(filterConfig) {
    currentFilter = filterConfig || null;
    tapeView.renderList(_getCurrentItems(), user);
  }

  function setUser(nextUser) {
    user = nextUser;
    headerView.renderUser(user);
    tapeView.renderList(_getCurrentItems(), user);
  }

  return {
    init,
    addObj,
    editObj,
    removeObj,
    applyFilter,
    setUser,
    model
  };
})();

// Глобальные функции для вызова из консоли
function addObj(obj) {
  return DomDemoModule.addObj(obj);
}

function editObj(id, patch) {
  return DomDemoModule.editObj(id, patch);
}

function removeObj(id) {
  return DomDemoModule.removeObj(id);
}

function applyFilter(filterConfig) {
  return DomDemoModule.applyFilter(filterConfig);
}

function setUser(nextUser) {
  return DomDemoModule.setUser(nextUser);
}

document.addEventListener('DOMContentLoaded', () => {
  DomDemoModule.init();
});