class CraftCollection {
  constructor(objs = []) {
    this._objs = [];
    this._allowedEditFields = ['description', 'title', 'photoLink', 'price', 'stock', 'rating', 'city'];
    this._protectedEditFields = ['id', 'author', 'createdAt'];

    if (Array.isArray(objs)) {
      this.addAll(objs);
    }
  }

  _isNonEmptyString(value) {
    return typeof value === 'string' && value.trim().length > 0;
  }

  _isValidDate(value) {
    return value instanceof Date && !Number.isNaN(value.getTime());
  }

  _hasUniqueId(id, excludeId = null) {
    return !this._objs.some((item) => item.id === id && item.id !== excludeId);
  }

  _validatePartialFields(patch) {
    if (!patch || typeof patch !== 'object' || Array.isArray(patch)) {
      return false;
    }

    const keys = Object.keys(patch);
    if (keys.length === 0) {
      return false;
    }

    for (const key of keys) {
      if (this._protectedEditFields.includes(key)) {
        return false;
      }
    }

    if ('description' in patch) {
      if (typeof patch.description !== 'string' || patch.description.trim().length === 0 || patch.description.length >= 200) {
        return false;
      }
    }

    if ('title' in patch && patch.title !== undefined && !this._isNonEmptyString(patch.title)) {
      return false;
    }

    if ('photoLink' in patch && patch.photoLink !== undefined && typeof patch.photoLink !== 'string') {
      return false;
    }

    if ('price' in patch && (typeof patch.price !== 'number' || Number.isNaN(patch.price) || patch.price < 0)) {
      return false;
    }

    if ('stock' in patch && (typeof patch.stock !== 'number' || !Number.isInteger(patch.stock) || patch.stock < 0)) {
      return false;
    }

    if ('rating' in patch && (typeof patch.rating !== 'number' || Number.isNaN(patch.rating) || patch.rating < 0 || patch.rating > 5)) {
      return false;
    }

    if ('city' in patch && patch.city !== undefined && !this._isNonEmptyString(patch.city)) {
      return false;
    }

    return true;
  }

  _matchesFilter(item, filterConfig) {
    if (!filterConfig || typeof filterConfig !== 'object') {
      return true;
    }

    for (const [key, filterValue] of Object.entries(filterConfig)) {
      if (key === 'sortBy' || key === 'sortDir') {
        continue;
      }

      if (filterValue === undefined || filterValue === null || filterValue === '' || filterValue === 'all') {
        continue;
      }

      if (key === 'maxPrice') {
        if (typeof item.price !== 'number' || item.price > Number(filterValue)) {
          return false;
        }
        continue;
      }

      if (key === 'minPrice') {
        if (typeof item.price !== 'number' || item.price < Number(filterValue)) {
          return false;
        }
        continue;
      }

      if (key === 'dateFrom') {
        const fromDate = filterValue instanceof Date ? filterValue : new Date(filterValue);
        if (Number.isNaN(fromDate.getTime()) || item.createdAt < fromDate) {
          return false;
        }
        continue;
      }

      if (key === 'dateTo') {
        const toDate = filterValue instanceof Date ? filterValue : new Date(filterValue);
        if (Number.isNaN(toDate.getTime()) || item.createdAt > toDate) {
          return false;
        }
        continue;
      }

      const itemValue = item[key];
      if (itemValue === undefined) {
        return false;
      }

      if (typeof filterValue === 'string') {
        if (String(itemValue).toLowerCase().indexOf(filterValue.toLowerCase()) === -1) {
          return false;
        }
      } else if (itemValue !== filterValue) {
        return false;
      }
    }

    return true;
  }

  _sortItems(items, filterConfig) {
    const copy = [...items];
    const sortBy = filterConfig && typeof filterConfig.sortBy === 'string'
      ? filterConfig.sortBy
      : (filterConfig ? 'createdAt' : 'id');

    const sortDir = filterConfig && filterConfig.sortDir === 'desc' ? -1 : 1;

    copy.sort((a, b) => {
      let valA = a[sortBy];
      let valB = b[sortBy];

      if (valA instanceof Date && valB instanceof Date) {
        return (valA.getTime() - valB.getTime()) * sortDir;
      }

      if (typeof valA === 'number' && typeof valB === 'number') {
        return (valA - valB) * sortDir;
      }

      return String(valA ?? '').localeCompare(String(valB ?? ''), 'ru', { numeric: true }) * sortDir;
    });

    return copy;
  }

  validateObj(obj) {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
      return false;
    }

    if (!this._isNonEmptyString(obj.id)) {
      return false;
    }

    if (typeof obj.description !== 'string' || obj.description.trim().length === 0 || obj.description.length >= 200) {
      return false;
    }

    if (!this._isValidDate(obj.createdAt)) {
      return false;
    }

    if (!this._isNonEmptyString(obj.author)) {
      return false;
    }

    if ('photoLink' in obj && obj.photoLink !== undefined && typeof obj.photoLink !== 'string') {
      return false;
    }

    if ('price' in obj && obj.price !== undefined && (typeof obj.price !== 'number' || Number.isNaN(obj.price) || obj.price < 0)) {
      return false;
    }

    if ('stock' in obj && obj.stock !== undefined && (typeof obj.stock !== 'number' || !Number.isInteger(obj.stock) || obj.stock < 0)) {
      return false;
    }

    if ('rating' in obj && obj.rating !== undefined && (typeof obj.rating !== 'number' || Number.isNaN(obj.rating) || obj.rating < 0 || obj.rating > 5)) {
      return false;
    }

    return true;
  }

  getObjs(skip = 0, top = 10, filterConfig) {
    const safeSkip = typeof skip === 'number' && !Number.isNaN(skip) && skip >= 0 ? Math.floor(skip) : 0;
    const safeTop = typeof top === 'number' && !Number.isNaN(top) && top >= 0 ? Math.floor(top) : 10;

    const filtered = this._objs.filter((item) => this._matchesFilter(item, filterConfig));
    const sorted = this._sortItems(filtered, filterConfig);

    return sorted.slice(safeSkip, safeSkip + safeTop);
  }

  getObj(id) {
    if (!this._isNonEmptyString(id)) {
      return null;
    }
    return this._objs.find((item) => item.id === id) || null;
  }

  addObj(obj) {
    if (!this.validateObj(obj)) {
      return false;
    }

    if (!this._hasUniqueId(obj.id)) {
      return false;
    }

    this._objs.push({ ...obj });
    return true;
  }

  editObj(id, patch) {
    if (!this._isNonEmptyString(id)) {
      return false;
    }

    const index = this._objs.findIndex((item) => item.id === id);
    if (index === -1) {
      return false;
    }

    if (!this._validatePartialFields(patch)) {
      return false;
    }

    const updated = { ...this._objs[index] };
    for (const key of this._allowedEditFields) {
      if (key in patch && patch[key] !== undefined) {
        updated[key] = patch[key];
      }
    }

    if (!this.validateObj(updated)) {
      return false;
    }

    this._objs[index] = updated;
    return true;
  }

  removeObj(id) {
    if (!this._isNonEmptyString(id)) {
      return false;
    }

    const index = this._objs.findIndex((item) => item.id === id);
    if (index === -1) {
      return false;
    }

    this._objs.splice(index, 1);
    return true;
  }

  addAll(objs) {
    if (!Array.isArray(objs)) {
      return [];
    }

    const failed = [];
    for (const item of objs) {
      const added = this.addObj(item);
      if (!added) {
        failed.push(item);
      }
    }

    return failed;
  }

  clear() {
    this._objs = [];
  }
}