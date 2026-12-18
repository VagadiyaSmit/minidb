class Table {
  constructor(name, columns) {
    this.name = name;
    this.columns = columns; // [{ name: 'id', type: 'INT' }, ...]
    this.rows = [];
    const pkCol = columns.find(c => c.primary);
    this.pk = pkCol ? pkCol.name : null;
    this.index = new Map();
  }

  rebuildIndex(){
    if(this.pk === null) return;
    this.index = new Map();
    for(const row of this.rows){
      const key = row[this.pk];
      if(this.index.has(key)) throw new Error(`Duplicate primary key in stored data : ${key}`);
      this.index.set(key,row);
    }
  }

  findByKey(key){
    return this.index.get(key);
  }

  _check(col, v) {
    if (col.type === 'INT' && !Number.isInteger(v)) throw new Error(`${col.name} must be INT`);
    if (col.type === 'TEXT' && typeof v !== 'string') throw new Error(`${col.name} must be TEXT`);
  }

  insert(values) {
    const row = {};
    for (const col of this.columns) {
      this._check(col, values[col.name]);
      row[col.name] = values[col.name];
    }
    if(this.pk !== null && this.index.has(row[this.pk])){
      throw new Error(`Duplicate primary key: ${row[this.pk]}`);
    }
    this.rows.push(row);
    if (this.pk !== null) this.index.set(row[this.pk],row);
  }

  select(where = () => true) {
    return this.rows.filter(where);
  }

  update(where, changes) {
    for (const key of Object.keys(changes)) {
      const col = this.columns.find(c => c.name === key);
      if (!col) throw new Error(`Unknown column: ${key}`);
      this._check(col, changes[key]);
    }
    const matched = this.rows.filter(where);
    if (this.pk !== null && Object.hasOwn(changes, this.pk) && matched.length > 0) {
      const newKey = changes[this.pk];
      if (matched.length > 1) throw new Error(`Duplicate primary key: ${newKey}`);
      if (newKey !== matched[0][this.pk] && this.index.has(newKey)) {
        throw new Error(`Duplicate primary key: ${newKey}`);
      }
    }
    for (const row of matched) Object.assign(row, changes);
    this.rebuildIndex();
    return matched.length;
  }

  delete(where) {
    const before = this.rows.length;
    this.rows = this.rows.filter(r => !where(r));
    this.rebuildIndex();
    return before - this.rows.length;
  }
}

module.exports = Table;