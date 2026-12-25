import { DatabaseSync } from "node:sqlite";
export function localViews(file) {
  const db = new DatabaseSync(file);
  return {
    prepare(sql) {
      const stmt = db.prepare(sql);
      let args = [];
      return {
        bind(...values) { args = values; return this; },
        run() { return stmt.run(...args); },
        rows() { return { results: stmt.all(...args) }; },
      };
    },
    batch(statements) {
      db.exec("BEGIN IMMEDIATE");
      try {
        const result = statements.map(s => s.rows());
        db.exec("COMMIT");
        return result;
      } catch (err) {
        db.exec("ROLLBACK");
        throw err;
      }
    }
  };
}
